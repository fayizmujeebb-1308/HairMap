import {photoCheckin} from '@/lib/photo-checkin'
import { readActivityOverview } from '@/lib/activity-overview'
import { withTrackingAccess } from '@/lib/billing/tracking-page'
import HealthIcon from '@/app/components/HealthIcon'
import { getPlanAccess } from '@/lib/billing/plan-access'
import ProFeatureGate from '@/app/components/ProFeatureGate'
import { createClient, getRequestUser, getRequestProfile } from '@/lib/supabase/server'
import { redirect } from 'next/navigation'
import Link from 'next/link'
import Image from 'next/image'
import { Suspense } from 'react'
import PhotoAnalysisPanel from '@/app/components/PhotoAnalysisPanel'
import UpgradeGate from '@/app/components/UpgradeGate'
import PhotoComparisonSlider from '@/app/components/PhotoComparisonSlider'
import { signedPhotoUrls } from '@/lib/photos'
import { recentDays, shiftDay } from '@/lib/calendar'
import { readPhotoOverview } from '@/lib/photo-overview'
import { getTrackingTimezone } from '@/lib/tracking-timezone'


type Milestone = { icon: 'streak' | 'treatment' | 'photo'; label: string; done: boolean; progress?: number; total?: number }

function milestones(daysTracked: number, streak: number, logCount: number, photoCount: number): Milestone[] {
  return [
    { icon: 'streak', label: 'First day logged',      done: logCount > 0 },
    { icon: 'streak' as const, label: '7-day streak',           done: streak >= 7,  progress: streak,     total: 7  },
    { icon: 'treatment' as const, label: '30 doses logged',        done: logCount >= 30, progress: logCount, total: 30 },
    { icon: 'photo' as const, label: 'All 6 angles captured',  done: photoCount >= 6, progress: photoCount, total: 6 },
    { icon: 'streak' as const, label: '30-day streak',          done: streak >= 30, progress: streak,     total: 30 },
  ]
}


const glassCard = {
  background: 'var(--bg-card)',  border: '1px solid var(--bg-card-border)',
  boxShadow: 'none',
  borderRadius: 12,
} as const

async function ProgressPage() {
  const access = await getPlanAccess()
  if (!access.isPro) return <ProFeatureGate feature="See your progress over time" description="Compare your saved photos side by side and explore your tracking history with HairMap Pro." />
  const timezone = await getTrackingTimezone()
  const supabase = await createClient()
  const { data: { user } } = await getRequestUser()
  if (!user) redirect('/login')

  const [{ data: profile, error: profileError }, photos, activity] = await Promise.all([
    getRequestProfile(),
    readPhotoOverview(supabase),
    readActivityOverview(supabase, timezone),
  ])
  if (profileError || !profile) throw new Error('Your progress settings could not be loaded.')

  const ranges = Object.fromEntries(photos.map(photo => [photo.angle, photo]))
  const photoUrls = await signedPhotoUrls(supabase, user.id, Object.values(ranges).flatMap(range => [range.first.storage_path, range.latest.storage_path]))
  const photosByAngle: Record<string, { first: string; latest: string; count: number }> = {}
  for (const [angle, range] of Object.entries(ranges)) {
    const first = photoUrls.get(range.first.storage_path)
    const latest = photoUrls.get(range.latest.storage_path)
    if (first && latest) photosByAngle[angle] = { first, latest, count: range.count }
  }
  const totalPhotoCount = photos.reduce((total, angle) => total + angle.count, 0)
  const readyAngles = new Set<string>(photoCheckin(photos, null, activity.today, timezone).comparable.map(item => item.angle))
  const comparisonAngles = Object.entries(photosByAngle).filter(([angle]) => readyAngles.has(angle))

  const todayStr = activity.today
  const logDates = activity.recentDays
  const streak = activity.currentStreak
  const photoCount  = new Set(photos.filter(p => ['front', 'top', 'crown', 'hairline', 'left', 'right'].includes(p.angle)).map(p => p.angle)).size
  const logCount = activity.totalEntries
  const daysTracked = Math.max(1, Math.floor((Date.now() - new Date(profile?.created_at ?? Date.now()).getTime()) / 86400000))
  const adherence   = Math.min(100, Math.round((activity.totalDays / daysTracked) * 100))
  const days28      = recentDays(todayStr, 28)
  const weeks8      = Array.from({ length: 8 }, (_, index) => {
    const end = shiftDay(todayStr, -(7 - index) * 7)
    return { end, start: shiftDay(end, -6), label: new Date(`${end}T12:00:00Z`).toLocaleDateString('en-US', { month: 'short', day: 'numeric', timeZone: 'UTC' }) }
  })

  const weeklyData = weeks8.map(w => {
    const loggedDays = Array.from(logDates).filter(d => d >= w.start && d <= w.end).length
    const pct = Math.round((loggedDays / 7) * 100)
    return { ...w, pct, loggedDays }
  })

  const latestPhotos: Record<string, string> = {}
  for (const range of photos) {
    const p = { ...range.latest, angle: range.angle }
    const url = photoUrls.get(p.storage_path)
    if (!latestPhotos[p.angle] && url) latestPhotos[p.angle] = url
  }

  const isPro = profile?.subscription_status === 'pro' || profile?.subscription_status === 'trialing'
  const ms = milestones(daysTracked, streak, logCount, photoCount)

  const adherenceMessage =
    adherence >= 90 ? 'Outstanding — top tier consistency.' :
    adherence >= 75 ? 'Great consistency. Keep it up.' :
    adherence >= 50 ? 'Your record is growing. Log when your routine is due.' :
    'Record scheduled or optional entries when performed.'

  const photoAngles = ['front', 'top', 'crown', 'hairline', 'left', 'right']

  return (
    <div className="space-y-4 pb-2">

      {/* ── Header ── */}
      <div className="pt-2 ">
        <p className="text-[10px] text-gray-400 uppercase tracking-widest font-semibold">Your journey</p>
        <h1 className="font-serif text-[26px] text-gray-900 mt-0.5">Progress</h1>
      </div>

      {/* ── Hero adherence card ── */}
      <div className="px-5 py-5 " style={glassCard}>
        <div className="flex items-center gap-5">
          <div className="pr-5 border-r" style={{borderColor:'var(--bg-card-border)'}}><p className="text-3xl font-semibold text-gray-900">{adherence}%</p><p className="text-xs text-gray-500 mt-1">Days with entries</p></div>

          {/* Stats */}
          <div className="flex-1 space-y-2.5">
            {[
              { icon: 'streak' as const, label: 'Current streak',  value: `${streak} days` },
              { icon: 'streak' as const, label: 'Days tracked',    value: `${daysTracked} days` },
              { icon: 'treatment' as const, label: 'Doses logged',    value: logCount },
              { icon: 'photo' as const, label: 'Angles captured', value: `${photoCount}/6` },
            ].map(s => (
              <div key={s.label} className="flex items-center justify-between">
                <div className="flex items-center gap-2">
                  <HealthIcon name={s.icon} />
                  <span className="text-xs text-gray-500">{s.label}</span>
                </div>
                <span className="text-xs font-semibold text-gray-900">{s.value}</span>
              </div>
            ))}
          </div>
        </div>
        <p className="text-[10px] text-gray-400 mt-4 pt-3"
          style={{ borderTop: '0.5px solid rgba(0,0,0,0.06)' }}>{adherenceMessage}</p>
      </div>

      {/* ── 28-day heatmap ── */}
      <div className="px-5 py-4 " style={glassCard}>
        <p className="text-xs font-semibold text-gray-700 mb-3">Last 28 days</p>
        <div className="grid grid-cols-7 gap-1.5">
          {days28.map(date => {
            const logged  = logDates.has(date)
            const isToday = date === todayStr
            const future  = date > todayStr
            return (
              <div key={date}
                className={`aspect-square rounded-lg transition-all duration-200 ${
                  isToday && logged  ? 'ring-2 ring-primary/40'
                  : isToday         ? 'ring-2 ring-primary/30'
                  : ''
                }`}
                style={{
                  background: logged
                    ? (isToday ? 'var(--color-primary)' : 'rgb(var(--color-primary-rgb) / 0.65)')
                    : future ? 'rgba(249,250,251,0.5)' : 'rgba(229,231,235,0.8)',
                }}
                title={date}
              />
            )
          })}
        </div>
        <div className="flex items-center gap-3 mt-3">
          {[
            { color: 'rgba(229,231,235,0.8)', label: 'Missed' },
            { color: 'rgb(var(--color-primary-rgb) / 0.65)', label: 'Logged' },
            { color: 'var(--color-primary)',               label: 'Today' },
          ].map(({ color, label }) => (
            <div key={label} className="flex items-center gap-1.5">
              <div className="w-3 h-3 rounded" style={{ background: color }} />
              <span className="text-[10px] text-gray-400">{label}</span>
            </div>
          ))}
        </div>
      </div>

      {/* ── 8-week bar chart ── */}
      <div className="px-5 py-4 " style={glassCard}>
        <p className="text-xs font-semibold text-gray-700 mb-4">Weekly logging</p>
        <div className="flex items-end gap-1.5 pt-5">
          {weeklyData.map((w, i) => {
            const isLast = i === weeklyData.length - 1
            const height = Math.max(4, (w.pct / 100) * 96)
            return (
              <div key={i} className="flex-1 flex flex-col items-center gap-1">
                <div className="w-full relative flex items-end" style={{ height: 96 }}>
                  <div
                    className="w-full rounded-t-lg motion-safe:transition-all motion-safe:duration-700"
                    style={{
                      height,
                      background: isLast
                        ? 'var(--brand-gradient)'
                        : 'rgb(var(--color-primary-rgb) / 0.22)',
                      boxShadow: 'none',
                    }}
                  />
                  {w.pct > 0 && (
                    <span className="absolute -top-4 left-0 right-0 text-center text-[9px] font-semibold text-gray-500">
                      {w.pct}%
                    </span>
                  )}
                </div>
                <span className={`text-[9px] font-medium ${isLast ? 'text-primary' : 'text-gray-400'}`}>
                  {w.label}
                </span>
              </div>
            )
          })}
        </div>
      </div>

      {/* ── AI Analysis ── */}
      {totalPhotoCount < 2 ? (
        <section className="p-5 space-y-3" style={glassCard}>
          <h2 className="text-sm font-semibold text-gray-900">Photo record summary</h2>
          <p className="text-sm text-gray-600 leading-relaxed">Add progress photos to start a visual record. Pro includes an optional summary of your photo record every 30 days.</p>
          <Link href="/photos" className="inline-flex min-h-[44px] items-center text-sm font-semibold text-primary">Add progress photos →</Link>
        </section>
      ) : (
        <div className="">
          <Suspense fallback={<p className="text-xs text-gray-500" role="status">Loading your saved summary…</p>}><PhotoAnalysisPanel isPro={isPro} compact={false} /></Suspense>
        </div>
      )}

      {/* ── Milestones ── */}
      <div className="px-5 py-4 " style={glassCard}>
        <p className="text-xs font-semibold text-gray-700 mb-4">Milestones</p>
        <div className="space-y-3.5">
          {ms.map((m, i) => (
            <div key={i} className="flex items-center gap-3">
              <div className={`w-9 h-9 rounded-xl flex items-center justify-center text-base shrink-0 transition-all ${
                m.done
                  ? 'bg-primary/10'
                  : 'bg-gray-50'
              }`}>
                <HealthIcon name={m.icon} />
              </div>
              <div className="flex-1 min-w-0">
                <p className={`text-xs font-semibold ${m.done ? 'text-gray-900' : 'text-gray-400'}`}>{m.label}</p>
                {!m.done && m.progress != null && (
                  <div className="mt-1.5 h-1.5 bg-gray-100 rounded-full overflow-hidden">
                    <div
                      className="h-full rounded-full transition-all duration-700"
                      style={{
                        width: `${Math.min(100, Math.round((m.progress / (m.total ?? 1)) * 100))}%`,
                        background: 'var(--brand-gradient)',
                      }}
                    />
                  </div>
                )}
              </div>
              {m.done
                ? (
                  <div className="w-6 h-6 rounded-full bg-primary flex items-center justify-center shrink-0">
                    <svg className="w-3.5 h-3.5 text-white" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={3}>
                      <path strokeLinecap="round" strokeLinejoin="round" d="M5 13l4 4L19 7" />
                    </svg>
                  </div>
                )
                : (
                  <span className="text-[10px] text-gray-300 shrink-0 tabular-nums">
                    {m.progress != null ? `${m.progress}/${m.total}` : ''}
                  </span>
                )
              }
            </div>
          ))}
        </div>
      </div>

      {/* ── Latest photos grid ── */}
      {photoCount > 0 && (
        <div className="px-5 py-4 " style={glassCard}>
          <div className="flex items-center justify-between mb-3">
            <p className="text-xs font-semibold text-gray-700">Latest photos</p>
            <Link href="/photos" className="text-[10px] text-primary font-semibold">View all →</Link>
          </div>
          <div className="grid grid-cols-3 gap-2">
            {photoAngles.filter(a => latestPhotos[a]).slice(0, 6).map(angle => (
              <div key={angle} className="aspect-square rounded-xl overflow-hidden bg-gray-50 relative">
                <Image src={latestPhotos[angle]} alt={angle} fill className="object-cover" sizes="30vw" unoptimized />
                <div className="absolute inset-0 bg-gradient-to-t from-black/40 via-transparent to-transparent" />
                <p className="absolute bottom-1.5 left-1.5 text-[9px] text-white font-semibold capitalize">{angle}</p>
              </div>
            ))}
          </div>
        </div>
      )}

      {/* ── Before vs Now ── */}
      {comparisonAngles.length > 0 && (
        isPro ? (
          <div className="px-5 py-4 " style={glassCard}>
            <p className="text-xs font-semibold text-gray-700 mb-0.5">Before vs Now</p>
            <p className="text-[10px] text-gray-400 mb-4">First and latest records from different dates. Lighting, styling and framing can change appearance.</p>
            <Link href="/photos/history" className="text-sm text-primary font-semibold min-h-[44px] inline-flex items-center mb-3">Choose my own comparison pair →</Link>
            <div className="space-y-5">
              {comparisonAngles.map(([angle, data]) => (
                <PhotoComparisonSlider
                  key={angle}
                  angle={angle}
                  beforeSrc={data.first}
                  afterSrc={data.latest}
                  beforeLabel="First"
                  afterLabel="Latest"
                />
              ))}
            </div>
          </div>
        ) : (
          <div className="">
            <UpgradeGate
              feature="Before vs Now comparison"
              description="See your first photo side-by-side with your latest to review your visual record."
            />
          </div>
        )
      )}

      {/* ── Empty photo CTA ── */}
      {photoCount === 0 && (
        <div className="px-5 py-6 text-center " style={glassCard}>
          <div className="flex justify-center text-primary mb-3"><HealthIcon name="photo" className="w-7 h-7" /></div>
          <p className="text-sm font-semibold text-gray-900 mb-1">Add progress photos</p>
          <p className="text-xs text-gray-400 mb-4 leading-relaxed">
            Photos are the most powerful way to see real change over time.
          </p>
          <Link href="/photos"
            className="inline-flex items-center gap-2 text-white text-xs font-semibold px-5 py-2.5 rounded-xl  transition-transform"
            style={{ background: 'var(--brand-gradient)' }}>
            Take photos now
            <svg className="w-3.5 h-3.5" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2.5}>
              <path strokeLinecap="round" strokeLinejoin="round" d="M9 5l7 7-7 7" />
            </svg>
          </Link>
        </div>
      )}

    </div>
  )
}

export default withTrackingAccess("/progress", ProgressPage)
