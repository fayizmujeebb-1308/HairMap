import { createServerClient } from '@supabase/ssr'
import { NextResponse, type NextRequest } from 'next/server'
import { AUTH_STORAGE_KEY } from '@/lib/supabase/config'
import { timedSupabaseFetch } from '@/lib/supabase/performance'

export async function middleware(request: NextRequest) {
  // A non-secret native routing hint skips the public landing-page round trip.
  // It grants no access: /dashboard still verifies identity and plan below.
  if (request.nextUrl.pathname === '/') {
    return request.cookies.get('hairmap-app-launch')?.value === '1'
      ? NextResponse.redirect(new URL('/dashboard', request.url))
      : NextResponse.next({ request })
  }
  let supabaseResponse = NextResponse.next({ request })

  const supabase = createServerClient(
    process.env.NEXT_PUBLIC_SUPABASE_URL!,
    process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY!,
    {
      global: { fetch: timedSupabaseFetch('middleware') },
      auth: { storageKey: AUTH_STORAGE_KEY },
      cookies: {
        getAll() {
          return request.cookies.getAll()
        },
        setAll(cookiesToSet) {
          cookiesToSet.forEach(({ name, value }) => request.cookies.set(name, value))
          supabaseResponse = NextResponse.next({ request })
          cookiesToSet.forEach(({ name, value, options }) =>
            supabaseResponse.cookies.set(name, value, {
              ...options,
              maxAge: options?.maxAge === 0 || value === '' ? 0 : 60 * 60 * 24 * 30,
              sameSite: 'lax',
              secure: true,
            })
          )
        },
      },
    }
  )

  // Verify the signed JWT using Supabase's cached public keys. Unlike getSession,
  // getClaims validates the signature/expiry and refreshes expired sessions.
  // Server pages and APIs still use getUser for a fresh account check.
  const { data: verified, error: claimsError } = await supabase.auth.getClaims()
  const subject = !claimsError && verified?.claims?.sub
  const user = typeof subject === 'string' && subject ? { id: subject } : null

  const isProtected =
    request.nextUrl.pathname.startsWith('/dashboard') ||
    request.nextUrl.pathname.startsWith('/photos') ||
    request.nextUrl.pathname.startsWith('/log') ||
    request.nextUrl.pathname.startsWith('/progress') ||
    request.nextUrl.pathname.startsWith('/account') ||
    request.nextUrl.pathname.startsWith('/onboarding') ||
    request.nextUrl.pathname.startsWith('/coach') ||
    request.nextUrl.pathname.startsWith('/learn') ||
    request.nextUrl.pathname.startsWith('/streak')

  if (isProtected && !user) {
    const url = request.nextUrl.clone()
    url.pathname = '/login'
    const redirect = NextResponse.redirect(url)
    supabaseResponse.cookies.getAll().forEach(cookie => redirect.cookies.set(cookie))
    return redirect
  }

  const path = request.nextUrl.pathname
  const accountRoute = path === '/account' || path.startsWith('/account/')
  const onboardingRoute = path === '/onboarding' || path.startsWith('/onboarding/')
  if (user && !accountRoute && !onboardingRoute) {
    const { data: profile, error } = await supabase.from('profiles')
      .select('subscription_status, onboarding_completed').eq('user_id', user.id).single()
    if (error || !profile) {
      const unavailable = NextResponse.redirect(new URL('/plan-unavailable', request.url))
      supabaseResponse.cookies.getAll().forEach(cookie => unavailable.cookies.set(cookie))
      return unavailable
    }
    const target = !profile.onboarding_completed ? '/onboarding'
      : !['pro', 'trialing'].includes(profile.subscription_status) ? '/upgrade' : null
    if (target) {
      const destination = new URL(target, request.url)
      const intro=request.nextUrl.searchParams.get('intro')
      if (intro==='1'||intro==='2') destination.searchParams.set('intro',intro)
      if (target === '/upgrade') destination.searchParams.set('from', path)
      const paywall = NextResponse.redirect(destination)
      supabaseResponse.cookies.getAll().forEach(cookie => paywall.cookies.set(cookie))
      return paywall
    }
  }

  return supabaseResponse
}

export const config = {
  matcher: [
    '/',
    '/dashboard/:path*',
    '/photos/:path*',
    '/log/:path*',
    '/progress/:path*',
    '/account/:path*',
    '/onboarding/:path*',
    '/coach/:path*',
    '/learn/:path*',
    '/streak/:path*',
  ],
}
