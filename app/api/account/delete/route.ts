import { createAdminClient } from '@/lib/supabase/admin'
import { createClient } from '@/lib/supabase/server'
import { NextResponse, type NextRequest } from 'next/server'
import { AUTH_STORAGE_KEY } from '@/lib/supabase/config'
import { readJsonObject } from '@/lib/request-json'

export const dynamic = 'force-dynamic'

const PHOTO_BUCKET = 'progress-photos'
type StorageEntry = { name: string; id?: string | null; metadata?: Record<string, unknown> | null }

async function collectFiles(
  admin: ReturnType<typeof createAdminClient>,
  folder: string,
  depth = 0,
): Promise<string[]> {
  if (depth > 8) throw new Error('Unexpected photo folder structure')

  const files: string[] = []
  for (let offset = 0; ; offset += 1000) {
    const { data, error } = await admin.storage.from(PHOTO_BUCKET).list(folder, {
      limit: 1000,
      offset,
      sortBy: { column: 'name', order: 'asc' },
    })
    if (error) throw new Error('Could not list stored photos')

    for (const entry of (data ?? []) as StorageEntry[]) {
      const path = `${folder}/${entry.name}`
      if (entry.id == null) files.push(...await collectFiles(admin, path, depth + 1))
      else files.push(path)
    }

    if (!data || data.length < 1000) break
  }
  return files
}

export async function POST(request: NextRequest) {
  const origin = request.headers.get('origin')
  if (!origin || origin !== new URL(request.url).origin) {
    return NextResponse.json({ error: 'Request origin could not be verified' }, { status: 403 })
  }

  const supabase = await createClient()
  const { data: { user }, error: authError } = await supabase.auth.getUser()
  if (authError || !user?.email) {
    return NextResponse.json({ error: 'Sign in again before deleting your account' }, { status: 401 })
  }

  let confirmation: { email?: unknown; phrase?: unknown }
  try {
    confirmation = await readJsonObject(request, 4096)
  } catch {
    return NextResponse.json({ error: 'Invalid request body' }, { status: 400 })
  }
  if (
    confirmation.phrase !== 'DELETE' ||
    typeof confirmation.email !== 'string' ||
    confirmation.email.trim().toLowerCase() !== user.email.toLowerCase()
  ) {
    return NextResponse.json({ error: 'Enter your account email and DELETE to confirm' }, { status: 400 })
  }

  let admin: ReturnType<typeof createAdminClient>
  try {
    admin = createAdminClient()
  } catch {
    return NextResponse.json({ error: 'Account deletion is temporarily unavailable' }, { status: 503 })
  }

  try {
    const files = await collectFiles(admin, user.id)
    for (let offset = 0; offset < files.length; offset += 100) {
      const { error } = await admin.storage.from(PHOTO_BUCKET).remove(files.slice(offset, offset + 100))
      if (error) throw new Error('Could not remove stored photos')
    }
  } catch {
    return NextResponse.json({ error: 'We could not remove all stored photos. Please contact support to finish deletion.' }, { status: 500 })
  }

  const { error: deletionError } = await admin.auth.admin.deleteUser(user.id)
  if (deletionError) {
    return NextResponse.json({ error: 'Photos were removed, but the account could not be deleted. Please contact support.' }, { status: 500 })
  }

  const response = NextResponse.json({ ok: true })
  for (const cookie of request.cookies.getAll()) {
    if (cookie.name.startsWith('sb-') || cookie.name === AUTH_STORAGE_KEY || cookie.name.startsWith(`${AUTH_STORAGE_KEY}.`) || cookie.name.startsWith(`${AUTH_STORAGE_KEY}-`)) {
      response.cookies.set(cookie.name, '', {
        httpOnly: true,
        secure: true,
        sameSite: 'lax',
        path: '/',
        maxAge: 0,
      })
    }
  }
  return response
}
