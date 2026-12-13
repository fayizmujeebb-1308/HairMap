import { createClient } from '@/lib/supabase/server'
import { NextResponse } from 'next/server'

export async function POST(request: Request) {
  if (request.headers.get('origin') !== new URL(request.url).origin) {
    return NextResponse.json({ error: 'Invalid request origin' }, { status: 403 })
  }
  const supabase = await createClient()
  const { error } = await supabase.auth.signOut()
  if (error) return NextResponse.json({ error: 'Sign-out could not complete. Please try again.' }, { status: 503 })
  // A form POST must become GET, rather than being replayed at the landing page.
  const response = NextResponse.redirect(new URL('/', request.url), 303)
  response.headers.set('Cache-Control', 'private, no-store')
  return response
}
