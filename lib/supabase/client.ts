import { createBrowserClient } from '@supabase/ssr'
import { AUTH_STORAGE_KEY } from '@/lib/supabase/config'

export function createClient() {
  return createBrowserClient(
    process.env.NEXT_PUBLIC_SUPABASE_URL!,
    process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY!,
    {
      auth: {
        persistSession: true,        // share the SSR session through cookies
        autoRefreshToken: true,      // silently refresh before expiry
        detectSessionInUrl: true,    // pick up OAuth callbacks
        storageKey: AUTH_STORAGE_KEY,
      },
    }
  )
}
