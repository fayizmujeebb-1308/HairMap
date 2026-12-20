import { createServerClient } from '@supabase/ssr'
import { cookies } from 'next/headers'
import { NextResponse, type NextRequest } from 'next/server'
import { AUTH_STORAGE_KEY } from '@/lib/supabase/config'
import { readJsonObject } from '@/lib/request-json'

export async function POST(request: NextRequest) {
  if (request.headers.get('origin') !== new URL(request.url).origin) {
    return NextResponse.json({ error: 'Invalid request origin' }, { status: 403 })
  }
  try {
    const { access_token, refresh_token } = await readJsonObject(request, 16384)
    if (typeof access_token !== 'string' || typeof refresh_token !== 'string' || !access_token || !refresh_token || access_token.length > 12000 || refresh_token.length > 4096) {
      return NextResponse.json({ error: 'Missing tokens' }, { status: 400 })
    }
    const cookieStore = await cookies()
    const supabase = createServerClient(
      process.env.NEXT_PUBLIC_SUPABASE_URL!,
      process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY!,
      {
        auth: { storageKey: AUTH_STORAGE_KEY },
        cookies: {
          getAll() { return cookieStore.getAll() },
          setAll(cookiesToSet) {
            cookiesToSet.forEach(({ name, value, options }) =>
              cookieStore.set(name, value, {
                ...options,
                // Supabase's browser client must read/refresh the shared cookie.
                httpOnly: false,
                secure: true,
                sameSite: 'lax',
                maxAge: options?.maxAge === 0 || value === '' ? 0 : 60 * 60 * 24 * 30,
                path: '/',
              })
            )
          },
        },
      }
    )
    const { error } = await supabase.auth.setSession({ access_token, refresh_token })
    if (error) return NextResponse.json({ error: 'Could not establish your session. Please sign in again.' }, { status: 401 })
    return NextResponse.json({ ok: true }, { headers: { 'Cache-Control': 'private, no-store' } })
  } catch {
    return NextResponse.json({ error: 'Invalid request' }, { status: 400 })
  }
}
