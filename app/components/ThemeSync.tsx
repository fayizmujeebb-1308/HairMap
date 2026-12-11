'use client'

import { useEffect } from 'react'
import { createClient } from '@/lib/supabase/client'
import { normalizeTheme } from '@/lib/themes'

export default function ThemeSync() {
  useEffect(() => {
    let cancelled = false
    let changed = false
    const markChanged = () => { changed = true }
    const apply = (value: unknown) => {
      document.documentElement.setAttribute('data-theme', normalizeTheme(value))
      window.dispatchEvent(new Event('hairmap-theme-change'))
    }
    const onStorage = (event: StorageEvent) => {
      if (event.key === 'hairmap-theme') apply(event.newValue)
    }
    window.addEventListener('hairmap-theme-change', markChanged)
    window.addEventListener('storage', onStorage)
    const hasDeviceTheme = () => {
      try { return Boolean(localStorage.getItem('hairmap-theme')) } catch { return false }
    }
    const supabase = createClient()
    const restoreAccountTheme = async (userId: string) => {
      // The device choice already wins below; do not fetch a profile we cannot use.
      if (cancelled || changed || hasDeviceTheme()) return
      const { data: profile } = await supabase.from('profiles').select('theme').eq('user_id', userId).single()
      if (cancelled || changed || !profile?.theme) return
      try { if (localStorage.getItem('hairmap-theme')) return } catch { /* Device storage is optional. */ }
      apply(profile.theme)
      try { localStorage.setItem('hairmap-theme', normalizeTheme(profile.theme)) } catch { /* Device storage is optional. */ }
    }
    if (!hasDeviceTheme()) {
      void supabase.auth.getUser().then(({ data }) => {
        if (data.user) return restoreAccountTheme(data.user.id)
      }).catch(() => { /* Keep the device theme when offline. */ })
    }
    // Login can happen after this root component mounts. Defer database calls
    // until the auth callback has released the auth client's lock.
    let loginTimer: ReturnType<typeof setTimeout> | undefined
    const { data: listener } = supabase.auth.onAuthStateChange((event, session) => {
      if (event !== 'SIGNED_IN' || !session?.user) return
      clearTimeout(loginTimer)
      loginTimer = setTimeout(() => {
        if (!cancelled) void restoreAccountTheme(session.user.id).catch(() => {})
      }, 0)
    })
    return () => {
      cancelled = true
      clearTimeout(loginTimer)
      listener.subscription.unsubscribe()
      window.removeEventListener('hairmap-theme-change', markChanged)
      window.removeEventListener('storage', onStorage)
    }
  }, [])
  return null
}
