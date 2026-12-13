'use client'

import { useEffect } from 'react'
import { Capacitor } from '@capacitor/core'

export default function ServiceWorkerRegistrar() {
  useEffect(() => {
    if (Capacitor.isNativePlatform()) {
      // Routing only, never identity or entitlement. Keep normal web landing pages.
      try {
        if (!document.cookie.split('; ').some(value => value.startsWith('hairmap-app-launch='))) {
          document.cookie = 'hairmap-app-launch=1; Path=/; Max-Age=31536000; SameSite=Lax; Secure'
        }
      } catch { /* Normal authenticated routing still works if cookies are blocked. */ }
    }
    if ('serviceWorker' in navigator) {
      navigator.serviceWorker.register('/sw.js').catch(() => {
        // SW registration is best-effort; silently ignore errors
      })
    }
  }, [])
  return null
}
