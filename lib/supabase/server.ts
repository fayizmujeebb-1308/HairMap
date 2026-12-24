import { createServerClient } from '@supabase/ssr'
import { cookies } from 'next/headers'
import { AUTH_STORAGE_KEY } from '@/lib/supabase/config'
import { cache } from 'react'
import { timedSupabaseFetch } from '@/lib/supabase/performance'

// React cache is scoped to a server render/request, never shared between users.
export const createClient = cache(async () => {
  const cookieStore = await cookies()

  return createServerClient(
    process.env.NEXT_PUBLIC_SUPABASE_URL!,
    process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY!,
    {
      global: { fetch: timedSupabaseFetch('render') },
      auth: { storageKey: AUTH_STORAGE_KEY },
      cookies: {
        getAll() {
          return cookieStore.getAll()
        },
        setAll(cookiesToSet) {
          try {
            cookiesToSet.forEach(({ name, value, options }) =>
              cookieStore.set(name, value, options)
            )
          } catch {}
        },
      },
    }
  )
})

export const getRequestUser = cache(async () => {
  const client = await createClient()
  return client.auth.getUser()
})

// Share only the profile fields used by the main screens and plan layout.
// Purchase tokens and provider/customer identifiers are deliberately excluded.
export const getRequestProfile = cache(async () => {
  const client = await createClient()
  const { data: { session }, error: sessionError } = await client.auth.getSession()
  if (sessionError || !session?.user) return { data: null, error: sessionError }

  // The session ID selects the RLS-protected row while identity verification
  // runs in parallel. Only return the row after getUser verifies that ID.
  const profileQuery = client.from('profiles')
    .select('user_id, subscription_status, onboarding_completed, onboarding_answers, first_name, last_name, created_at, norwood_stage')
    .eq('user_id', session.user.id).single()
  const [identity, profile] = await Promise.all([getRequestUser(), profileQuery])
  if (identity.error || !identity.data.user) return { data: null, error: identity.error }
  if (identity.data.user.id !== session.user.id || (profile.data && profile.data.user_id !== identity.data.user.id)) {
    return { data: null, error: new Error('Your account changed. Please sign in again.') }
  }
  return profile
})
