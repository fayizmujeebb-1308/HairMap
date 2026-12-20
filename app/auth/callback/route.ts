import { createClient } from '@/lib/supabase/server'
import { NextResponse } from 'next/server'

export async function GET(request: Request) {
  const { searchParams, origin } = new URL(request.url)
  const code = searchParams.get('code')
  const requestedNext = searchParams.get('next') ?? '/dashboard'
  // Only allow an ordinary path on this app. Concatenating an untrusted
  // value such as @example.com to the origin can redirect to another host.
  let destination = new URL('/dashboard', origin)
  if (requestedNext.startsWith('/') && !requestedNext.startsWith('//') && !requestedNext.includes('\\')) {
    const candidate = new URL(requestedNext, origin)
    // URL parsing removes tabs/newlines, so check the parsed origin too.
    if (candidate.origin === origin && !candidate.pathname.startsWith('//')) destination = candidate
  }
  const next = `${destination.pathname}${destination.search}${destination.hash}`

  if (code) {
    const supabase = await createClient()
    const { error } = await supabase.auth.exchangeCodeForSession(code)
    if (!error) {
      // Check if user has completed onboarding
      const { data: { user } } = await supabase.auth.getUser()
      // Recovery must reach the password form even before onboarding is complete.
      if (user && next === '/reset-password') return NextResponse.redirect(new URL('/reset-password', origin))
      if (user) {
        const { data: profile } = await supabase
          .from('profiles')
          .select('onboarding_completed')
          .eq('user_id', user.id)
          .single()
        if (!profile?.onboarding_completed) {
          const created=Date.parse(user.created_at||'')
          const fresh=Number.isFinite(created)&&Date.now()-created<60000
          return NextResponse.redirect(`${origin}/onboarding?intro=${fresh?'2':'1'}`)
        }
      }
      if (user) {
        destination.searchParams.set('intro','1')
        return NextResponse.redirect(destination)
      }
    }
  }

  const login = new URL('/login', origin)
  login.searchParams.set('error', 'auth_error')
  if (next !== '/dashboard') login.searchParams.set('next', next)
  return NextResponse.redirect(login)
}
