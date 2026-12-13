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

  // Paid-page authorization runs in each regional Server Component, sharing
  // its fresh profile read with the layout. Middleware only refreshes/verifies
  // identity; do not add another cross-region profile lookup here.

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
