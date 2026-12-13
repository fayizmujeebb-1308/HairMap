'use client'

import { useEffect } from 'react'
import { Capacitor } from '@capacitor/core'

export default function NativeLaunchHint({ isPro }: { isPro: boolean }) {
  useEffect(() => {
    if (!Capacitor.isNativePlatform()) return
    // A non-secret shortcut only. Both destinations verify the current account.
    try {
      document.cookie = `hairmap-app-launch=${isPro ? '1' : 'paywall'}; Path=/; Max-Age=31536000; SameSite=Lax; Secure`
    } catch { /* Use the normal entry flow if device storage is unavailable. */ }
  }, [isPro])
  return null
}
