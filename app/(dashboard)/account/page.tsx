import { Suspense } from 'react'
import VisitorJournal from '@/app/components/VisitorJournal'
import { createClient, getRequestUser, getRequestProfile } from '@/lib/supabase/server'
import { redirect } from 'next/navigation'
import Link from 'next/link'
import ThemePicker from '@/app/components/ThemePicker'
import HealthIcon from '@/app/components/HealthIcon'
import AccountDeletion from '@/app/components/AccountDeletion'

const glassCard = {
  background: 'var(--bg-card)',
  border: '1px solid var(--bg-card-border)',
  boxShadow: 'none',
  borderRadius: 12,
} as const

async function AccountTrackingDetails({ supabase, userId, stage, daysTracked }: {
  supabase: Awaited<ReturnType<typeof createClient>>
  userId: string
  stage: string | number | null
  daysTracked: number
}) {
  const results = await Promise.all([
    supabase.from('treatment_stack').select('id', {count:'exact',head:true}).eq('user_id',userId).eq('is_active',true),
    supabase.from('treatment_logs').select('id', {count:'exact',head:true}).eq('user_id',userId).eq('skipped',false).eq('entry_kind','completed'),
    supabase.from('progress_photos').select('id', {count:'exact',head:true}).eq('user_id',userId)
  ])
  if (results.some(result => result.error || result.count == null)) {
    return <p role="status" className="text-sm py-4">Your tracking summary is temporarily unavailable.</p>
  }
  const [routineCount, logCount, photoCount] = results.map(result => result.count!)
  return <>
      <div className="grid grid-cols-3 gap-3 ">
        {[
          { href: '/account/plan', label: 'My Plan', icon: 'profile' as const, iconBg: 'var(--bg-surface)' },
          { label: 'Treatments', value: routineCount, sub: 'active',   icon: 'treatment' as const },
          { label: 'Doses',      value: logCount,  sub: 'logged',   icon: 'chart' as const },
          { label: 'Photos',     value: photoCount, sub: 'uploaded', icon: 'photo' as const },
        ].map(s => {
          const content = <>
            <div className="flex justify-center mb-2 text-primary"><HealthIcon name={s.icon} /></div>
            <p className="font-serif text-xl text-gray-900 leading-none">{s.value}</p>
            <p className="text-[9px] text-primary font-semibold mt-0.5 uppercase tracking-wider">{s.sub}</p>
            <p className="text-[9px] text-gray-400 mt-0.5">{s.label}</p>
          </>
          return s.href
            ? <Link key={s.label} href={s.href} className="rounded-2xl px-3 py-3.5 text-center" style={glassCard}>{content}</Link>
            : <div key={s.label} className="rounded-2xl px-3 py-3.5 text-center" style={glassCard}>{content}</div>
        })}
      </div>

      {/* ── Hair profile ── */}
      <div className="overflow-hidden " style={{ ...glassCard, padding: 0 }}>
        <div className="px-5 py-3.5" style={{ borderBottom: '1px solid var(--bg-card-border)' }}>
          <p className="text-xs font-bold text-gray-500 uppercase tracking-widest">Hair Profile</p>
        </div>
        {[
          { label: 'Norwood Stage',     value: stage ? `NW${stage}` : null },
          { label: 'Member for', value: `${daysTracked} days` },
          { label: 'Active treatments', value: routineCount ? `${routineCount} treatment${routineCount !== 1 ? 's' : ''}` : null },
        ].map((row, i, arr) => (
          <div key={row.label}
            className="flex items-center justify-between px-5 py-3.5"
            style={{
              borderBottom: i < arr.length - 1 ? '1px solid var(--bg-card-border)' : undefined,
              background: 'var(--bg-card)',
            }}>
            <p className="text-sm text-gray-400">{row.label}</p>
            <p className="text-sm font-semibold text-gray-900">
              {row.value ?? <span className="text-gray-200 font-normal">—</span>}
            </p>
          </div>
        ))}
      </div>
  </>
}

export default async function AccountPage() {
  const supabase = await createClient()
  const { data: { user } } = await getRequestUser()
  if (!user) redirect('/login')

  const { data: p, error } = await getRequestProfile()
  if (error || !p) throw new Error('Your profile could not be loaded.')
  const memberSince = p?.created_at
    ? new Date(p.created_at).toLocaleDateString('en-US', { month: 'long', year: 'numeric' })
    : '—'

  const daysTracked = p?.created_at
    ? Math.max(1, Math.floor((Date.now() - new Date(p.created_at).getTime()) / 86400000))
    : 0

  const initials = [p?.first_name?.[0], p?.last_name?.[0]].filter(Boolean).join('').toUpperCase() || '?'
  const isPro = p?.subscription_status === 'pro' || p?.subscription_status === 'trialing'

  return (
    <div className="space-y-4 pb-2">

      {/* ── Header ── */}
      <div className="pt-2 ">
        <p className="text-[10px] text-gray-400 uppercase tracking-widest font-semibold">Account</p>
        <h1 className="font-serif text-[26px] text-gray-900 mt-0.5">Your Profile</h1>
      </div>

      <VisitorJournal key={user.id} userId={user.id}/>
      {/* ── Avatar card ── */}
      <div className="overflow-hidden " style={{ ...glassCard, padding: 0 }}>
        <div className="p-5" style={{ background: 'var(--bg-card)' }}>
          <div className="flex items-center justify-between mb-4">
            <div className="w-12 h-12 rounded-full flex items-center justify-center shrink-0" style={{ background: 'var(--color-primary-dim)', color: 'var(--color-primary)' }}>
              <span className="text-lg font-semibold">{initials}</span>
            </div>
            <Link href="/account/edit"
              className="flex items-center gap-1.5 text-xs font-semibold text-primary px-3 py-2 rounded-xl  transition-transform mb-1"
              style={{ background: 'rgb(var(--color-primary-rgb) / 0.08)', border: '1px solid rgb(var(--color-primary-rgb) / 0.15)' }}>
              <svg className="w-3 h-3" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}>
                <path strokeLinecap="round" strokeLinejoin="round" d="M15.232 5.232l3.536 3.536m-2.036-5.036a2.5 2.5 0 113.536 3.536L6.5 21.036H3v-3.572L16.732 3.732z" />
              </svg>
              Edit
            </Link>
          </div>

          <p className="font-serif text-lg text-gray-900">
            {[p?.first_name, p?.last_name].filter(Boolean).join(' ') || 'Your name'}
          </p>
          <p className="text-sm text-gray-400 mt-0.5">{user.email}</p>

          <div className="flex items-center gap-2 mt-3">
            <span className="text-[10px] px-2.5 py-1 rounded-full font-bold"
              style={{
                background: isPro ? 'var(--brand-gradient)' : 'var(--bg-surface)',
                color: isPro ? '#fff' : 'var(--text-secondary)',
              }}>
              {isPro ? 'Pro' : 'No active plan'}
            </span>
            <span className="text-[10px] text-gray-300">·</span>
            <span className="text-[10px] text-gray-400">Since {memberSince}</span>
          </div>
        </div>
      </div>

      {/* ── Stats strip ── */}
      <Suspense fallback={<p role="status" className="text-sm py-4">Loading your tracking summary…</p>}>
        <AccountTrackingDetails supabase={supabase} userId={user.id} stage={p.norwood_stage} daysTracked={daysTracked} />
      </Suspense>
      {/* ── Quick links ── */}
      <div className="overflow-hidden " style={{ ...glassCard, padding: 0 }}>
        {[
          { href: '/log/setup', label: 'Manage treatment stack', icon: 'treatment' as const, iconBg: 'var(--bg-surface)' },
          { href: '/photos',    label: 'Progress photos',        icon: 'photo' as const, iconBg: 'var(--bg-surface)' },
          { href: '/progress',  label: 'AI analysis & charts',   icon: 'chart' as const, iconBg: 'var(--bg-surface)' },
          { href: '/learn',     label: 'Education library',      icon: 'book' as const, iconBg: 'var(--bg-surface)' },
          { href: '/onboarding', label: 'Welcome questions', icon: 'profile' as const, iconBg: 'var(--bg-surface)' },
          { href: '/account/preferences', label: 'My tracking preferences', icon: 'profile' as const, iconBg: 'var(--bg-surface)' },
        ].map((item, i, arr) => (
          <Link key={item.href} href={item.href}
            className="flex items-center justify-between px-5 py-4 active:bg-white/50 transition-colors"
            style={{ borderBottom: i < arr.length - 1 ? '1px solid var(--bg-card-border)' : undefined }}>
            <div className="flex items-center gap-3">
              <div className="w-9 h-9 rounded-xl flex items-center justify-center text-lg"
                style={{ background: item.iconBg }}>
                <HealthIcon name={item.icon} />
              </div>
              <span className="text-sm font-medium text-gray-700">{item.label}</span>
            </div>
            <svg className="w-4 h-4 text-gray-300" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}>
              <path strokeLinecap="round" strokeLinejoin="round" d="M9 5l7 7-7 7" />
            </svg>
          </Link>
        ))}
      </div>

      {!isPro && <Link href="/upgrade" className="flex items-center justify-between border-y py-4" style={{borderColor:'var(--bg-card-border)'}}><div><p className="text-sm font-semibold text-gray-900">HairMap Pro</p><p className="text-xs text-gray-500 mt-1">View features, prices and billing terms</p></div><span className="text-sm text-primary">View plans →</span></Link>}

      {/* ── Appearance ── */}
      <div className="overflow-hidden " style={{ ...glassCard, padding: 0 }}>
        <div className="px-5 py-3.5" style={{ borderBottom: '1px solid var(--bg-card-border)' }}>
          <p className="text-xs font-bold uppercase tracking-widest" style={{ color: 'var(--text-secondary)' }}>Appearance</p>
        </div>
        <div className="px-5 py-4">
          <ThemePicker />
        </div>
      </div>

      {/* ── Sign out ── */}
      <div className="overflow-hidden " style={{ ...glassCard, padding: 0 }}>
        <form action="/auth/signout" method="post">
          <button type="submit"
            className="w-full text-sm text-red-400 font-semibold py-4 px-5 active:bg-red-50 transition-colors text-center">
            Sign out
          </button>
        </form>
      </div>

      <div className="">
        <AccountDeletion accountEmail={user.email ?? ''} />
      </div>

    </div>
  )
}
