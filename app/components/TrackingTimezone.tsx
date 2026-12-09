'use client'
import { useEffect } from 'react'
import { useRouter } from 'next/navigation'
export default function TrackingTimezone() {
  const router = useRouter()
  useEffect(() => {
    try {
      const zone = Intl.DateTimeFormat().resolvedOptions().timeZone
      const current = document.cookie.split('; ').find(value => value.startsWith('hairmap-timezone='))?.slice('hairmap-timezone='.length)
      if (current === zone) return
      document.cookie = `hairmap-timezone=${zone}; Path=/; Max-Age=31536000; SameSite=Lax${location.protocol === 'https:' ? '; Secure' : ''}`
      router.refresh()
    } catch { /* Retain UTC if this device cannot persist its timezone. */ }
  }, [router])
  return null
}
