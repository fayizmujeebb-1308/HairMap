'use client'
import Link from 'next/link'
import { usePathname } from 'next/navigation'
import { usePlan } from './PlanContext'

export default function ProBanner() {
  const { isPro } = usePlan()
  const path = usePathname()
  if (isPro || ['/coach', '/progress', '/streak', '/learn'].some(route => path === route || path.startsWith(`${route}/`))) return null
  const message = path.startsWith('/photos') ? 'More photos. Better comparisons.' : path.startsWith('/log') ? 'Build a routine that fits your day.' : 'Make more of your tracking.'
  return <Link href="/upgrade" className="pro-banner" aria-label={`${message} Explore HairMap Pro`}>
    <span className="pro-banner-mark" aria-hidden="true">PRO</span><span><strong>{message}</strong><small>Unlock HairMap Pro</small></span><span aria-hidden="true">↗</span>
  </Link>
}
