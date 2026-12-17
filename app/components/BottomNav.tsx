'use client'

import Link, { useLinkStatus } from 'next/link'
import { usePathname, useSearchParams } from 'next/navigation'
import HealthIcon from '@/app/components/HealthIcon'
import { usePlan } from './PlanContext'

const NAV = [
  {
    href: '/dashboard',
    label: 'Home',
    icon: (active: boolean) => (
      <svg viewBox="0 0 24 24" fill={active ? 'currentColor' : 'none'} stroke="currentColor"
        strokeWidth={active ? 0 : 1.6} className="w-5 h-5">
        <path strokeLinecap="round" strokeLinejoin="round"
          d="M3 12l2-2m0 0l7-7 7 7M5 10v10a1 1 0 001 1h3m10-11l2 2m-2-2v10a1 1 0 01-1 1h-3m-6 0a1 1 0 001-1v-4a1 1 0 011-1h2a1 1 0 011 1v4a1 1 0 001 1m-6 0h6" />
      </svg>
    ),
  },
  {
    href: '/photos',
    label: 'Photos',
    icon: (active: boolean) => (
      <svg viewBox="0 0 24 24" fill={active ? 'currentColor' : 'none'} stroke="currentColor"
        strokeWidth={active ? 0 : 1.6} className="w-5 h-5">
        <path strokeLinecap="round" strokeLinejoin="round"
          d="M4 16l4.586-4.586a2 2 0 012.828 0L16 16m-2-2l1.586-1.586a2 2 0 012.828 0L20 14m-6-6h.01M6 20h12a2 2 0 002-2V6a2 2 0 00-2-2H6a2 2 0 00-2 2v12a2 2 0 002 2z" />
      </svg>
    ),
  },
  {
    href: '/log',
    label: 'Log',
    icon: () => (
      <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={1.8} className="w-5 h-5" aria-hidden="true">
        <path strokeLinecap="round" strokeLinejoin="round" d="M9 5H6a2 2 0 00-2 2v13h16V7a2 2 0 00-2-2h-3M9 3h6v4H9V3zm-1 9h8m-8 4h5" />
      </svg>
    ),
  },
  {
    href: '/coach', label: 'Assistant',
    icon: () => <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={1.7} className="w-5 h-5"><path strokeLinecap="round" strokeLinejoin="round" d="M4 4h16v13h-7l-5 4v-4H4V4zm4 5h8m-8 4h5" /></svg>,
  },
  {
    href: '/account', label: 'You',
    icon: () => <HealthIcon name="profile" />,
  },
]

function PendingTab() {
  const { pending } = useLinkStatus()
  if (!pending) return null
  return <span role="status" className="absolute top-1 right-2 flex items-center" style={{ color: 'var(--color-primary)' }}>
    <span aria-hidden="true" className="h-2 w-2 rounded-full bg-current motion-safe:animate-pulse" />
    <span className="sr-only">Opening tab…</span>
  </span>
}

export default function BottomNav({activePath}: {activePath?:string} = {}) {
  const currentPath = usePathname()
  const searchParams = useSearchParams()
  const paywallTab = currentPath === '/upgrade' ? searchParams.get('from') : null
  const path = paywallTab && /^\/(dashboard|photos|log|coach|progress|learn|streak)(\/|$)/.test(paywallTab) ? paywallTab : activePath || currentPath
  const { isPro } = usePlan()
  return (
    <nav aria-label="Main navigation" className="fixed bottom-0 inset-x-0 z-50" style={{ background: 'var(--bg-nav)', borderTop: '1px solid var(--bg-nav-border)', paddingBottom: 'env(safe-area-inset-bottom, 0px)' }}>
      <div className="max-w-lg mx-auto grid grid-cols-5 h-16 px-2">
        {NAV.map(({ href, label, icon }) => {
          const active = path === href || path.startsWith(href + '/')
          return (
            <Link key={href} href={!isPro && href !== '/account' ? `/upgrade?from=${encodeURIComponent(href)}` : href} aria-current={active ? 'page' : undefined}
              prefetch={isPro && href === '/dashboard' && currentPath === '/account' ? true : !isPro && href !== '/account' ? false : undefined}
              onNavigate={event => {
                if (!isPro && currentPath === '/upgrade' && href !== '/account') {
                  event.preventDefault()
                  // Only the selected locked tab changes; the paywall is already loaded.
                  // Next observes native history updates without another server render.
                  if (path !== href) window.history.pushState(null, '', `/upgrade?from=${encodeURIComponent(href)}`)
                }
              }}
              className={`app-tab relative flex flex-col items-center justify-center gap-1 min-h-[48px] rounded-lg focus-visible:outline focus-visible:outline-2 focus-visible:outline-primary ${active ? 'is-selected' : ''}`}
              style={{ color: active ? 'var(--color-primary)' : 'var(--text-secondary)' }}>
              <span key={active ? 'selected' : 'rest'} aria-hidden="true" className="tab-icon flex items-center justify-center w-12 h-8">{icon(active)}</span>
              <span className={active ? 'text-[11px] font-semibold' : 'text-[11px] font-medium'}>{label}{!isPro && href !== '/account' && <span className="tab-pro-badge" aria-label="Subscription required">PRO</span>}</span>
              <PendingTab />
            </Link>
          )
        })}
      </div>
    </nav>
  )
}
