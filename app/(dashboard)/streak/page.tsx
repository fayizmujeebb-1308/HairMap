import HealthIcon from '@/app/components/HealthIcon'
import { readActivityOverview } from '@/lib/activity-overview'
import { withTrackingAccess } from '@/lib/billing/tracking-page'
import { createClient, getRequestUser } from '@/lib/supabase/server'
import { redirect } from 'next/navigation'
import Link from 'next/link'
import { getPlanAccess } from '@/lib/billing/plan-access'
import ProFeatureGate from '@/app/components/ProFeatureGate'
import { recentDays, shiftDay } from '@/lib/calendar'
import { getTrackingTimezone } from '@/lib/tracking-timezone'


function dayLabel(day: string) {
  return new Date(day + 'T12:00:00Z').toLocaleDateString('en-US', { month: 'short', day: 'numeric', timeZone: 'UTC' })
}

const MILESTONES = [3, 7, 14, 21, 30, 60, 90, 180, 365]

const glassCard = {
  background: 'var(--bg-card)',  border: '1px solid var(--bg-card-border)',
  boxShadow: 'none',
  borderRadius: 12,
} as const

async function StreakPage() {
  const access = await getPlanAccess()
  if (!access.isPro) return <ProFeatureGate feature="Understand your consistency" description="Explore detailed streaks, your routine calendar and tracking milestones with HairMap Pro. Today's basic streak remains available on Home." />
  const timezone = await getTrackingTimezone()
  const supabase = await createClient()
  const { data: { user } } = await getRequestUser()
  if (!user) redirect('/login')

  const activity = await readActivityOverview(supabase, timezone)
  const logDays = activity.recentDays
  const streak = activity.currentStreak
  const longest = activity.longestStreak
  const totalDays = activity.totalDays
  const last28 = recentDays(activity.today, 28).map(day => logDays.has(day))
  const adherence28 = Math.round((last28.filter(Boolean).length / 28) * 100)

  const allMilestonesReached = streak >= MILESTONES[MILESTONES.length - 1]
  const nextMilestone = MILESTONES.find(m => m > streak) ?? 365
  const prevMilestone = [...MILESTONES].reverse().find(m => m <= streak) ?? 0
  const milestoneProgress = nextMilestone === prevMilestone
    ? 100
    : Math.round(((streak - prevMilestone) / (nextMilestone - prevMilestone)) * 100)

  const dayWord = streak === 1 ? 'day' : 'days'
  const motivational =
    streak === 0 ? 'Record a routine entry to start your tracking history.' :
    streak < 3   ? 'A small start, saved in your personal record.' :
    streak < 7   ? 'Your recent routine entries are building a clear record.' :
    streak < 14  ? 'A week of entries, ready to look back on.' :
    streak < 30  ? 'Your tracking record is growing.' :
    streak < 60  ? 'A month of entries, all in one place.' :
    streak < 90  ? 'Keep recording the routine that works for your schedule.' :
                   `${streak} days recorded in your routine history.`

  return (
    <div className="space-y-4 pb-2">

      {/* Header */}
      <div className="flex items-center gap-3 pt-2 ">
        <Link href="/dashboard"
          className="w-8 h-8 rounded-xl flex items-center justify-center  transition-transform"
          style={{ background: 'rgba(255,255,255,0.8)', border: '1px solid rgba(229,231,235,0.6)' }}>
          <svg width="16" height="16" viewBox="0 0 16 16" fill="none">
            <path d="M10 12L6 8l4-4" stroke="#6b7280" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round"/>
          </svg>
        </Link>
        <div>
          <p className="text-[10px] text-gray-400 uppercase tracking-widest font-semibold">Consistency</p>
          <h1 className="font-serif text-[22px] text-gray-900 leading-tight">Your Streak</h1>
        </div>
      </div>

      {/* Hero streak card */}
      <div className="relative overflow-hidden "
        style={{ ...glassCard, padding: 0 }}>

        <div className="px-6 pt-6 pb-5">
          <div className="flex items-center justify-between mb-4">
            <div>
              <p className="text-[10px] text-gray-400 uppercase tracking-widest font-semibold mb-1">Current streak</p>
              <div className="flex items-end gap-2">
                <span className="font-serif text-6xl text-gray-900 leading-none">{streak}</span>
                <span className="text-lg text-gray-400 font-medium mb-1">{dayWord}</span>
              </div>
            </div>
            <div className="flex h-16 w-16 items-center justify-center rounded-2xl text-primary" style={{ background: 'var(--bg-surface)' }}>
              <HealthIcon name="streak" className="h-9 w-9" />
            </div>
          </div>

          <p className="text-sm text-gray-500 leading-relaxed mb-5">{motivational}</p>

          {/* Progress to next milestone */}
          <div className="space-y-2">
            <div className="flex justify-between items-center">
              <p className="text-[11px] text-gray-400">{allMilestonesReached ? 'Milestone reached' : 'Next milestone'}: {nextMilestone} days</p>
              <p className="text-[11px] font-semibold text-primary">{milestoneProgress}%</p>
            </div>
            <div className="h-2 rounded-full overflow-hidden" style={{ background: 'rgb(var(--color-primary-rgb) / 0.10)' }}>
              <div
                className="h-full rounded-full transition-all duration-700"
                style={{
                  width: `${milestoneProgress}%`,
                  background: 'var(--brand-gradient)',
                }}
              />
            </div>
            <p className="text-[10px] text-gray-300">{allMilestonesReached ? 'Your record keeps growing.' : `${nextMilestone - streak} more ${nextMilestone - streak === 1 ? 'day' : 'days'} to go`}</p>
          </div>
        </div>
      </div>

      {/* Stats row */}
      <div className="grid grid-cols-3 gap-3 ">
        {[
          { label: 'Best streak', value: longest, unit: 'd', icon: 'streak' as const },
          { label: 'Total days', value: totalDays, unit: 'd', icon: 'chart' as const },
          { label: '28-day rate', value: adherence28, unit: '%', icon: 'chart' as const },
        ].map(s => (
          <div key={s.label} className="rounded-2xl px-3 py-3.5 text-center" style={glassCard}>
            <div className="flex justify-center text-primary mb-1.5"><HealthIcon name={s.icon} className="h-4 w-4" /></div>
            <div className="flex items-end justify-center gap-0.5">
              <span className="font-serif text-xl text-gray-900 leading-none">{s.value}</span>
              <span className="text-xs text-gray-400 mb-0.5">{s.unit}</span>
            </div>
            <p className="text-[9px] text-gray-400 mt-1 uppercase tracking-wider">{s.label}</p>
          </div>
        ))}
      </div>

      {/* 28-day heatmap */}
      <div className="" style={{ ...glassCard, padding: '16px 20px' }}>
        <div className="flex items-center justify-between mb-3">
          <p className="text-xs font-bold text-gray-500 uppercase tracking-widest">Last 28 days</p>
          <p className="text-[10px] text-gray-300">{dayLabel(shiftDay(activity.today, -27))} — today</p>
        </div>

        <div className="grid grid-cols-7 gap-1.5">
          {['M','T','W','T','F','S','S'].map((d, i) => (
            <p key={i} className="text-[9px] text-center text-gray-300 font-medium">{d}</p>
          ))}
          {/* Offset for week alignment — find day of week 28 days ago */}
          {(() => {
            const startDay = new Date(shiftDay(activity.today, -27) + 'T12:00:00Z')
            const offset = (startDay.getUTCDay() + 6) % 7
            return Array.from({ length: offset }, (_, i) => (
              <div key={`off-${i}`} />
            ))
          })()}
          {last28.map((logged, i) => (
            <div
              key={i}
              title={dayLabel(shiftDay(activity.today, i - 27))}
              className="aspect-square rounded-lg transition-all"
              style={{
                background: logged
                  ? i === 27
                    ? 'var(--brand-gradient)'
                    : 'rgb(var(--color-primary-rgb) / 0.70)'
                  : 'rgb(var(--color-primary-rgb) / 0.06)',
                border: logged ? 'none' : '1px solid rgb(var(--color-primary-rgb) / 0.10)',
              }}
            />
          ))}
        </div>

        <div className="flex items-center gap-3 mt-3">
          <div className="flex items-center gap-1.5">
            <div className="w-3 h-3 rounded" style={{ background: 'rgb(var(--color-primary-rgb) / 0.70)' }} />
            <p className="text-[10px] text-gray-400">Logged</p>
          </div>
          <div className="flex items-center gap-1.5">
            <div className="w-3 h-3 rounded" style={{ background: 'rgb(var(--color-primary-rgb) / 0.06)', border: '1px solid rgb(var(--color-primary-rgb) / 0.12)' }} />
            <p className="text-[10px] text-gray-400">No entry</p>
          </div>
        </div>
      </div>

      {/* Milestones */}
      <div className="" style={{ ...glassCard, padding: 0 }}>
        <div className="px-5 py-3.5" style={{ borderBottom: '1px solid rgba(229,231,235,0.5)' }}>
          <p className="text-xs font-bold text-gray-500 uppercase tracking-widest">Milestones</p>
        </div>
        {MILESTONES.map((m, i) => {
          const achieved = streak >= m
          const isCurrent = !achieved && (i === 0 || streak >= MILESTONES[i - 1])
          return (
            <div
              key={m}
              className="flex items-center gap-4 px-5 py-3.5"
              style={{ borderBottom: i < MILESTONES.length - 1 ? '1px solid rgba(229,231,235,0.3)' : undefined }}
            >
              <div
                className="w-9 h-9 rounded-2xl flex items-center justify-center shrink-0 text-base"
                style={{
                  background: achieved
                    ? 'var(--brand-gradient)'
                    : isCurrent
                    ? 'rgb(var(--color-primary-rgb) / 0.10)'
                    : 'rgba(229,231,235,0.4)',
                  border: isCurrent ? '1.5px solid rgb(var(--color-primary-rgb) / 0.30)' : 'none',
                }}
              >
                {achieved ? '✓' : isCurrent ? '→' : '·'}
              </div>
              <div className="flex-1">
                <p className={`text-sm font-semibold ${achieved ? 'text-gray-900' : isCurrent ? 'text-gray-700' : 'text-gray-300'}`}>
                  {m} {m === 1 ? 'day' : 'days'}
                </p>
                <p className="text-[10px] text-gray-400 mt-0.5">
                  {m === 3 ? 'First habit loop' :
                   m === 7 ? 'One week strong' :
                   m === 14 ? 'Two weeks in' :
                   m === 21 ? 'Three weeks recorded' :
                   m === 30 ? 'One month' :
                   m === 60 ? 'Two months' :
                   m === 90 ? 'Three months recorded' :
                   m === 180 ? 'Six months' :
                   'One year recorded'}
                </p>
              </div>
              {achieved && (
                <span className="text-[10px] font-bold text-primary shrink-0">✦ Done</span>
              )}
            </div>
          )
        })}
      </div>

      {/* CTA */}
      {streak === 0 && (
        <Link href="/dashboard"
          className="block rounded-2xl px-5 py-4 text-center "
          style={{
            background: 'var(--bg-card)', border: '1px solid var(--bg-card-border)',
            boxShadow: 'none',
          }}>
          <p className="text-sm font-semibold text-gray-900">Log today&apos;s treatment →</p>
          <p className="text-[11px] text-gray-500 mt-0.5">Start your streak right now</p>
        </Link>
      )}

    </div>
  )
}

export default withTrackingAccess("/streak", StreakPage)
