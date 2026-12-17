import { createServerClient } from '@supabase/ssr'
import { NextResponse, type NextRequest } from 'next/server'
import { AUTH_STORAGE_KEY } from '@/lib/supabase/config'
import { timedSupabaseFetch } from '@/lib/supabase/performance'

export async function middleware(request: NextRequest) {
  // A non-secret native routing hint skips the public landing-page round trip.
  // It grants no access: /dashboard still verifies identity and plan below.
  if (request.nextUrl.pathname === '/') {
    const hint = request.cookies.get('hairmap-app-launch')?.value
    if (hint === 'paywall') return NextResponse.redirect(new URL('/upgrade?from=%2Fdashboard&launch=1', request.url))
    // Route an existing session toward the app without verifying it twice.
    // The dashboard still verifies identity and access before returning data.
    const hasSessionCookie = request.cookies.get(AUTH_STORAGE_KEY)?.value ||
      request.cookies.get(`${AUTH_STORAGE_KEY}.0`)?.value
    if (hint === '1' || hasSessionCookie) {
      return NextResponse.redirect(new URL('/dashboard', request.url))
    }
    return NextResponse.next({ request })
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

  // Refresh cookies here, but NEVER authorize from this unverified session.
  // Every matched page has a regional getUser gate before rendering private
  // content. This avoids fetching signing keys and then verifying again there.
  const { data, error: sessionError } = await supabase.auth.getSession()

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

  if (isProtected && (sessionError || !data?.session)) {
    const url = request.nextUrl.clone()
    url.pathname = '/login'
    const redirect = NextResponse.redirect(url)
    supabaseResponse.cookies.getAll().forEach(cookie => redirect.cookies.set(cookie))
    return redirect
  }

  // Paid-page authorization runs in each regional Server Component, sharing
  // its fresh profile read with the layout. Middleware only refreshes cookies
  // and redirects obvious guests; it is not an authorization boundary.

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
