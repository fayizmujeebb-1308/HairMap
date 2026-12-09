import { createClient } from '@/lib/supabase/server'
import { redirect } from 'next/navigation'
import Link from 'next/link'
import Image from 'next/image'
import HealthIcon from '@/app/components/HealthIcon'
import { signedPhotoUrls } from '@/lib/photos'
import { calendarDay, currentStreak } from '@/lib/calendar'
import { getTrackingTimezone } from '@/lib/tracking-timezone'
import { readAllRows, photoHistoryRanges, type PhotoHistoryRow } from '@/lib/history'
import { routineComplete, routineDueOnDay } from '@/lib/routine-completion'

function greeting(timezone: string) {
  const h = Number(new Intl.DateTimeFormat('en-US', { timeZone: timezone, hour: 'numeric', hourCycle: 'h23' }).format(new Date()))
  if (h < 12) return 'Good morning'
  if (h < 17) return 'Good afternoon'
  return 'Good evening'
}

function formatDate(timezone: string) {
  return new Date().toLocaleDateString('en-US', { weekday: 'long', month: 'long', day: 'numeric', timeZone: timezone })
}


export default async function DashboardPage() {
  const timezone = await getTrackingTimezone()
  const supabase = await createClient()
  const { data: { user } } = await supabase.auth.getUser()
  if (!user) redirect('/login')

  const { data: profile, error: profileError } = await supabase
    .from('profiles')
    .select('*')
    .eq('user_id', user.id)
    .single()

  if (profileError) throw new Error('Your profile could not be loaded.')
  if (!profile?.onboarding_completed) redirect('/onboarding')

  const today = calendarDay(new Date(), timezone)

  const [photos, allLogs, todayLogs, { data: stack, error: stackError }] = await Promise.all([
    readAllRows<PhotoHistoryRow>((from, to) => supabase.from('progress_photos').select('id, taken_at, angle, storage_path').eq('user_id', user.id).order('taken_at', { ascending: false }).order('id').range(from, to)),
    readAllRows<{ taken_at: string }>((from, to) => supabase.from('treatment_logs').select('taken_at').eq('user_id', user.id).eq('skipped', false).eq('entry_kind', 'completed').order('id').range(from, to)),
    readAllRows<{ taken_at: string; stack_item_id: string | null; notes: string | null }>((from, to) => supabase.from('treatment_logs').select('taken_at, stack_item_id, notes').eq('user_id', user.id).eq('skipped', false).eq('entry_kind', 'completed').gte('taken_at', new Date(Date.now() - 48 * 3600000).toISOString()).order('id').range(from, to)),
    supabase.from('treatment_stack').select('id, treatment_name, treatment_type, times_of_day, frequency, weekly_day, started_at, created_at').eq('user_id', user.id).eq('is_active', true),
  ])
  if (stackError) throw new Error('Your routines could not be loaded.')

  const logDates       = new Set((allLogs ?? []).map(l => calendarDay(l.taken_at, timezone)))
  const streak         = currentStreak(logDates, today)
  const scheduled = (stack ?? []).filter(item => routineDueOnDay(item, today))
  const treatmentCount = scheduled.length
  const todayEntries = new Set(todayLogs.filter(log => calendarDay(log.taken_at, timezone) === today).map(log => `${log.stack_item_id}:${log.notes ?? 'once'}`))
  const loggedToday = new Set(scheduled.filter(item => routineComplete(item, todayEntries)).map(item => item.id))
  const pendingCount   = scheduled.filter(s => !loggedToday.has(s.id)).length
  const allDoneToday   = treatmentCount > 0 && pendingCount === 0

  const photoUrls = await signedPhotoUrls(supabase, user.id, Object.values(photoHistoryRanges(photos)).map(range => range.latest.storage_path))
  const latestPhotos: Record<string, string> = {}
  for (const p of photos ?? []) {
    const url = photoUrls.get(p.storage_path)
    if (!latestPhotos[p.angle] && url) {
      latestPhotos[p.angle] = url
    }
  }
  const photoAngles = Object.keys(latestPhotos).slice(0, 4)
  const hasPhotos   = photoAngles.length > 0


  return (
    <div className="space-y-4 pb-2">

      {/* ── Header ── */}
      <div className="flex items-start justify-between pt-2 ">
        <div>
          <p className="text-[10px] text-gray-400 font-medium tracking-widest uppercase">{formatDate(timezone)}</p>
          <h1 className="font-serif text-[26px] leading-tight text-gray-900 mt-0.5">
            {greeting(timezone)},&nbsp;{profile.first_name || 'there'}
          </h1>
          <p className="text-xs text-gray-400 mt-1">
            {treatmentCount === 0
              ? (stack?.length ? 'No scheduled routines today.' : 'Add a routine to start tracking.')
              : allDoneToday
              ? '✓ All treatments logged today.'
              : pendingCount === 1
              ? '1 treatment remaining today.'
              : `${pendingCount} treatments remaining today.`}
          </p>
        </div>
        {/* Streak badge */}
        <div className="flex flex-col items-end gap-2 shrink-0">
        <div className="flex items-center gap-1.5 "
          style={{
            background: 'var(--bg-surface)',
            border: '1px solid var(--bg-card-border)',
            borderRadius: 12,
            padding: '8px 14px',
          }}>
          <HealthIcon name="streak" />
          <div className="text-right">
            <p className="text-base font-bold text-primary leading-none">{streak}</p>
            <p className="text-[10px] text-gray-400 leading-none mt-0.5">streak</p>
          </div>
        </div>
        </div>
      </div>

      {!stack?.length && (
        <Link href="/log/setup"
          className="flex items-center gap-3 rounded-2xl px-4 py-3.5 transition-transform "
          style={{
            background: 'rgb(var(--color-primary-rgb) / 0.07)',
            border: '1px solid rgb(var(--color-primary-rgb) / 0.18)',
            borderRadius: 12,
          }}>
          <div className="w-8 h-8 rounded-xl bg-primary/10 flex items-center justify-center shrink-0">
            <HealthIcon name="treatment" />
          </div>
          <p className="text-xs text-gray-700 flex-1 font-medium">Add your first treatment to start tracking progress.</p>
          <svg className="w-4 h-4 text-primary shrink-0" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}>
            <path strokeLinecap="round" strokeLinejoin="round" d="M9 5l7 7-7 7" />
          </svg>
        </Link>
      )}

      {/* ── Today's treatment status ── */}
      {allDoneToday ? (
        <div className="rounded-2xl px-5 py-4 "
          style={{
            background: 'var(--bg-card)', border: '1px solid var(--bg-card-border)',
            boxShadow: 'none',
          }}>
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 rounded-2xl bg-gray-50 flex items-center justify-center shrink-0">
              <svg className="w-5 h-5 text-gray-900" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2.5}>
                <path strokeLinecap="round" strokeLinejoin="round" d="M5 13l4 4L19 7" />
              </svg>
            </div>
            <div>
              <p className="text-sm font-semibold text-gray-900">All treatments logged</p>
              <p className="text-xs text-gray-500 mt-0.5">
                {streak >= 2 ? `${streak}-day streak — keep it going!` : 'Come back tomorrow to keep your streak.'}
              </p>
            </div>
          </div>
        </div>
      ) : (
        <Link href="/log"
          className="block rounded-2xl overflow-hidden transition-transform "
          style={{
            background: 'var(--bg-card)',
            border: '1px solid var(--bg-card-border)',
            boxShadow: 'none',
          }}>
          <div className="px-5 py-4">
            <div className="flex items-center justify-between mb-3">
              <div>
                <p className="text-[10px] text-gray-400 uppercase tracking-widest font-semibold">Today</p>
                <p className="text-sm font-semibold text-gray-900 mt-0.5">
                  {treatmentCount === 0 ? 'No scheduled routines today' : `${pendingCount} of ${treatmentCount} remaining`}
                </p>
              </div>
              {treatmentCount > 0 && (
                <div className="flex gap-1 items-center">
                  {scheduled.map(s => (
                    <div key={s.id}
                      className={`w-2 h-7 rounded-full transition-all duration-500 ${loggedToday.has(s.id) ? 'bg-primary' : 'bg-gray-100'}`} />
                  ))}
                </div>
              )}
            </div>

            {treatmentCount > 0 ? (
              <div className="space-y-2.5">
                {scheduled.slice(0, 3).map(s => {
                  const done = loggedToday.has(s.id)
                  return (
                    <div key={s.id} className="flex items-center gap-3">
                      <div className={`w-5 h-5 rounded-full border-2 flex items-center justify-center shrink-0 transition-all ${
                        done ? 'border-primary bg-primary' : 'border-gray-200'
                      }`}>
                        {done && (
                          <svg className="w-3 h-3 text-white" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={3}>
                            <path strokeLinecap="round" strokeLinejoin="round" d="M5 13l4 4L19 7" />
                          </svg>
                        )}
                      </div>
                      <span className={`text-sm transition-colors ${done ? 'text-gray-300 line-through' : 'text-gray-700 font-medium'}`}>
                        {s.treatment_name}
                      </span>
                    </div>
                  )
                })}
                {scheduled.length > 3 && (
                  <p className="text-[10px] text-gray-400 pl-8">+{scheduled.length - 3} more</p>
                )}
              </div>
            ) : (
              <p className="text-xs text-gray-400">View your routines or record an optional entry</p>
            )}
          </div>
          <div className="flex items-center justify-between px-5 py-3"
            style={{
              background: 'rgb(var(--color-primary-rgb) / 0.04)',
              borderTop: '0.5px solid rgb(var(--color-primary-rgb) / 0.10)',
            }}>
            <span className="text-sm font-semibold text-primary">
              {treatmentCount === 0 ? (stack?.length ? 'View routines' : 'Set up routines') : 'Log routines'}
            </span>
            <svg className="w-4 h-4 text-primary" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2.5}>
              <path strokeLinecap="round" strokeLinejoin="round" d="M9 5l7 7-7 7" />
            </svg>
          </div>
        </Link>
      )}

      <section aria-label="Your tracking record" className="tracking-metrics grid grid-cols-3 py-2" style={{borderColor:'var(--bg-card-border)'}}>
        {[{label:'Days logged',value:logDates.size},{label:'Routine items',value:treatmentCount},{label:'Saved photos',value:photos.length}].map(metric => <div key={metric.label} className="px-3 first:pl-0" style={{borderColor:'var(--bg-card-border)'}}><p className="text-2xl font-semibold text-gray-900">{metric.value}</p><p className="text-xs text-gray-500 mt-1">{metric.label}</p></div>)}
      </section>

      {/* ── Progress photos ── */}
      <div className="rounded-2xl overflow-hidden "
        style={{
          background: 'var(--bg-card)',
          border: '1px solid var(--bg-card-border)',
          boxShadow: 'none',
        }}>
        <div className="px-5 py-4">
          <div className="flex items-center justify-between mb-3">
            <div>
              <p className="text-[10px] text-gray-400 uppercase tracking-widest font-semibold">Progress</p>
              <p className="text-sm font-semibold text-gray-900 mt-0.5">Photo log</p>
            </div>
            <span className="text-[10px] text-gray-400 font-medium px-2 py-1 bg-gray-50 rounded-lg">
              {Object.keys(latestPhotos).length}/6 angles
            </span>
          </div>

          {hasPhotos ? (
            <div className="flex gap-2 overflow-x-auto pb-1 -mx-1 px-1 scrollbar-none">
              {photoAngles.map(angle => (
                <div key={angle} className="w-20 h-20 rounded-xl flex-shrink-0 overflow-hidden relative bg-gray-100">
                  <Image src={latestPhotos[angle]} alt={angle} fill className="object-cover" sizes="80px" unoptimized />
                  <div className="absolute inset-0 bg-gradient-to-t from-black/50 via-transparent to-transparent" />
                  <p className="absolute bottom-1.5 left-1.5 text-[9px] text-white font-semibold capitalize">{angle}</p>
                </div>
              ))}
              {/* Progress rings for missing angles */}
              {photoAngles.length < 4 && Array.from({ length: Math.min(2, 4 - photoAngles.length) }).map((_, i) => (
                <div key={`empty-${i}`} className="w-20 h-20 rounded-xl flex-shrink-0 bg-gray-50 flex items-center justify-center border border-dashed border-gray-200">
                  <svg className="w-6 h-6 text-gray-300" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={1.5}>
                    <path strokeLinecap="round" strokeLinejoin="round" d="M12 4v16m8-8H4" />
                  </svg>
                </div>
              ))}
            </div>
          ) : (
            <div className="rounded-xl px-4 py-5 text-center" style={{ background: 'var(--bg-surface)' }}>
              <div className="flex justify-center text-primary mb-3"><HealthIcon name="photo" className="w-7 h-7" /></div>
              <p className="text-xs font-semibold text-gray-700 mb-0.5">No photos yet</p>
              <p className="text-[10px] text-gray-400 leading-relaxed">Keep photos taken under similar conditions.</p>
            </div>
          )}
        </div>
        <Link href="/photos"
          className="flex items-center justify-between px-5 py-3 transition-colors active:bg-primary/5"
          style={{ borderTop: '0.5px solid rgb(var(--color-primary-rgb) / 0.10)', background: 'rgb(var(--color-primary-rgb) / 0.03)' }}>
          <span className="text-sm font-semibold text-primary">{hasPhotos ? 'View all photos' : 'Upload first photos'}</span>
          <svg className="w-4 h-4 text-primary" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2.5}>
            <path strokeLinecap="round" strokeLinejoin="round" d="M9 5l7 7-7 7" />
          </svg>
        </Link>
      </div>

      {/* ── Quick links row ── */}
      <div className="grid grid-cols-2 gap-3 ">
        <Link href="/learn"
          className="flex flex-col gap-2 rounded-2xl px-4 py-4 transition-transform"
          style={{
            background: 'var(--bg-card)',
            border: '1px solid var(--bg-card-border)',
            boxShadow: 'none',
          }}>
          <div className="feature-icon-learn w-9 h-9 rounded-xl flex items-center justify-center">
            <svg className="w-4.5 h-4.5 text-primary" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}>
              <path strokeLinecap="round" strokeLinejoin="round" d="M12 6.253v13m0-13C10.832 5.477 9.246 5 7.5 5S4.168 5.477 3 6.253v13C4.168 18.477 5.754 18 7.5 18s3.332.477 4.5 1.253m0-13C13.168 5.477 14.754 5 16.5 5c1.747 0 3.332.477 4.5 1.253v13C19.832 18.477 18.247 18 16.5 18c-1.746 0-3.332.477-4.5 1.253" />
            </svg>
          </div>
          <div>
            <p className="text-sm font-semibold text-gray-900 leading-snug">Learn</p>
            <p className="text-[10px] text-gray-400 mt-0.5">Tracking guides</p>
          </div>
        </Link>

        <Link href="/progress"
          className="flex flex-col gap-2 rounded-2xl px-4 py-4 transition-transform"
          style={{
            background: 'var(--bg-card)',
            border: '1px solid var(--bg-card-border)',
            boxShadow: 'none',
          }}>
          <div className="feature-icon-chart w-9 h-9 rounded-xl flex items-center justify-center">
            <svg className="w-4.5 h-4.5 text-primary" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}>
              <path strokeLinecap="round" strokeLinejoin="round" d="M9 19v-6a2 2 0 00-2-2H5a2 2 0 00-2 2v6a2 2 0 002 2h2a2 2 0 002-2zm0 0V9a2 2 0 012-2h2a2 2 0 012 2v10m-6 0a2 2 0 002 2h2a2 2 0 002-2m0 0V5a2 2 0 012-2h2a2 2 0 012 2v14a2 2 0 01-2 2h-2a2 2 0 01-2-2z" />
            </svg>
          </div>
          <div>
            <p className="text-sm font-semibold text-gray-900 leading-snug">Progress</p>
            <p className="text-[10px] text-gray-400 mt-0.5">Charts & AI analysis</p>
          </div>
        </Link>
      </div>

      <Link href="/coach" className="flex items-center justify-between gap-4 border-t py-5" style={{borderColor:'var(--bg-card-border)'}}>
        <div><p className="text-sm font-semibold text-gray-900">Tracking assistant</p><p className="text-xs text-gray-500 mt-1">Help with HairMap, photo records and routine notes.</p></div>
        <span className="text-sm text-primary">Open →</span>
      </Link>

    </div>
  )
}
