import { withTrackingAccess } from '@/lib/billing/tracking-page'
import HealthIcon from '@/app/components/HealthIcon'
import { createClient, getRequestUser } from '@/lib/supabase/server'
import { redirect } from 'next/navigation'
import Link from 'next/link'
import LogDoseButton from '@/app/components/LogDoseButton'
import SideEffectLogger from '@/app/components/SideEffectLogger'
import ReminderSetup from '@/app/components/ReminderSetup'
import { calendarDay, currentStreak, recentDays } from '@/lib/calendar'
import { getTrackingTimezone } from '@/lib/tracking-timezone'
import { readAllRows } from '@/lib/history'
import { routineComplete, routineDueOnDay, routineSlots } from '@/lib/routine-completion'

const FREQ_LABEL: Record<string, string> = {
  once_daily:         'Once daily',
  twice_daily:        'Twice daily',
  three_times_daily:  '3× daily',
  weekly:             'Weekly',
  as_needed:          'As needed',
}


const glassCard = {
  background: 'var(--bg-card)',  border: '1px solid var(--bg-card-border)',
  boxShadow: 'none',
  borderRadius: 12,
} as const

async function LogPage() {
  const timezone = await getTrackingTimezone()
  const supabase = await createClient()
  const { data: { user } } = await getRequestUser()
  if (!user) redirect('/login')

  const todayStr = calendarDay(new Date(), timezone)
  const monthStart = todayStr.slice(0, 7) + '-01'

  const [{ data: stack, error: stackError }, todayLogRows, monthLogRows, { data: reminders, error: reminderError }] = await Promise.all([
    supabase.from('treatment_stack').select('*').eq('user_id', user.id).eq('is_active', true).order('created_at'),
    readAllRows<{ stack_item_id: string | null; notes: string | null; taken_at: string }>((from, to) => supabase.from('treatment_logs').select('stack_item_id, notes, taken_at').eq('user_id', user.id).eq('skipped', false).eq('entry_kind', 'completed').gte('taken_at', new Date(Date.now() - 48 * 3600000).toISOString()).order('id').range(from, to)),
    readAllRows<{ taken_at: string }>((from, to) => supabase.from('treatment_logs').select('taken_at').eq('user_id', user.id).eq('skipped', false).eq('entry_kind', 'completed').order('id').range(from, to)),
    supabase.from('reminder_settings').select('*').eq('user_id', user.id).eq('is_active', true),
  ])
  if (stackError || reminderError) throw new Error('Your routines and reminders could not be loaded.')

  const todayLogs = (todayLogRows ?? []).filter(log => calendarDay(log.taken_at, timezone) === todayStr)
  const monthLogs = (monthLogRows ?? []).filter(log => calendarDay(log.taken_at, timezone) >= monthStart && calendarDay(log.taken_at, timezone) <= todayStr)
  const loggedDays  = new Set(monthLogs.map(l => calendarDay(l.taken_at, timezone)))
  const streak      = currentStreak(new Set((monthLogRows ?? []).map(log => calendarDay(log.taken_at, timezone))), todayStr)
  const daysInMonth = Number(todayStr.slice(-2))
  const adherence   = daysInMonth > 0 ? Math.round((loggedDays.size / daysInMonth) * 100) : 0
  const week        = recentDays(todayStr, 7).map(date => ({ date, label: ['S','M','T','W','T','F','S'][new Date(`${date}T12:00:00Z`).getUTCDay()] }))

  const loggedSet = new Set(
    (todayLogs ?? []).map(l => `${l.stack_item_id}:${l.notes ?? 'once'}`)
  )

  const remindersByItem: Record<string, { id: string; reminder_time: string; email_enabled: boolean; push_enabled: boolean }[]> = {}
  for (const r of reminders ?? []) {
    if (!remindersByItem[r.stack_item_id]) remindersByItem[r.stack_item_id] = []
    remindersByItem[r.stack_item_id].push(r)
  }

  const scheduled = (stack ?? []).filter(item => routineDueOnDay(item, todayStr))
  const optional = (stack ?? []).filter(item => item.frequency === 'as_needed')
  const morning = scheduled.filter(item => routineSlots(item).includes('morning'))
  const midday = scheduled.filter(item => routineSlots(item).includes('midday'))
  const evening = scheduled.filter(item => routineSlots(item).includes('evening'))
  const once = scheduled.filter(item => routineSlots(item).includes('once'))

  const hasStack = (stack?.length ?? 0) > 0
  const dateLabel = new Date().toLocaleDateString('en-US', { weekday: 'long', month: 'long', day: 'numeric', timeZone: timezone })

  const allLoggedToday = scheduled.length > 0 && scheduled.every(item => routineComplete(item, loggedSet))

  const loggedCount = scheduled.filter(item => routineComplete(item, loggedSet)).length

  return (
    <div className="space-y-4 pb-2">

      {/* ── Header ── */}
      <div className="flex items-start justify-between pt-2 ">
        <div>
          <p className="text-[10px] text-gray-400 uppercase tracking-widest font-semibold">{dateLabel}</p>
          <h1 className="font-serif text-[26px] text-gray-900 mt-0.5">Routine log</h1>
        </div>
        <Link href="/log/setup"
          className="flex items-center gap-1.5 text-xs font-semibold text-primary px-3 py-2 rounded-xl  transition-transform"
          style={{
            background: 'rgb(var(--color-primary-rgb) / 0.08)',
            border: '1px solid rgb(var(--color-primary-rgb) / 0.15)',
          }}>
          <svg className="w-3.5 h-3.5" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}>
            <path strokeLinecap="round" strokeLinejoin="round" d="M10.325 4.317c.426-1.756 2.924-1.756 3.35 0a1.724 1.724 0 002.573 1.066c1.543-.94 3.31.826 2.37 2.37a1.724 1.724 0 001.065 2.572c1.756.426 1.756 2.924 0 3.35a1.724 1.724 0 00-1.066 2.573c.94 1.543-.826 3.31-2.37 2.37a1.724 1.724 0 00-2.572 1.065c-.426 1.756-2.924 1.756-3.35 0a1.724 1.724 0 00-2.573-1.066c-1.543.94-3.31-.826-2.37-2.37a1.724 1.724 0 00-1.065-2.572c-1.756-.426-1.756-2.924 0-3.35a1.724 1.724 0 001.066-2.573c-.94-1.543.826-3.31 2.37-2.37.996.608 2.296.07 2.572-1.065z" />
            <path strokeLinecap="round" strokeLinejoin="round" d="M15 12a3 3 0 11-6 0 3 3 0 016 0z" />
          </svg>
          My routines
        </Link>
      </div>

      {/* ── Stats row ── */}
      <div className="grid grid-cols-3 gap-3 ">
        {[
          { label: 'Streak',     value: streak,              unit: 'days',   icon: 'streak' as const },
          { label: 'Days logged',  value: adherence,           unit: '%',      icon: 'chart' as const },
          { label: 'Treatments', value: stack?.length ?? 0,  unit: 'active', icon: 'treatment' as const },
        ].map(s => (
          <div key={s.label} className="rounded-2xl px-3 py-3 text-center" style={glassCard}>
            <div className="flex justify-center text-primary mb-2"><HealthIcon name={s.icon} /></div>
            <p className="font-serif text-xl text-gray-900 leading-none">
              {s.value}<span className="text-xs text-gray-400 font-sans ml-0.5">{s.unit}</span>
            </p>
            <p className="text-[10px] text-gray-400 mt-0.5">{s.label}</p>
          </div>
        ))}
      </div>

      {/* ── This week ── */}
      <div className="px-5 py-4 " style={glassCard}>
        <div className="flex items-center justify-between mb-3">
          <p className="text-xs font-semibold text-gray-600">This week</p>
          {hasStack && (
            <p className="text-[10px] text-gray-400 font-medium">
              {loggedCount}/{scheduled.length} scheduled today
            </p>
          )}
        </div>
        <div className="flex justify-between">
          {week.map(({ label, date }) => {
            const isToday = date === todayStr
            const logged  = loggedDays.has(date)
            const future  = date > todayStr
            return (
              <div key={date} className="flex flex-col items-center gap-1.5">
                <span className={`text-[10px] font-semibold ${isToday ? 'text-primary' : 'text-gray-400'}`}>{label}</span>
                <div
                  className="w-7 h-7 rounded-full flex items-center justify-center transition-all duration-300"
                  style={{
                    background: logged
                      ? (isToday ? 'var(--color-primary)' : 'rgb(var(--color-primary-rgb) / 0.2)')
                      : isToday ? 'transparent' : future ? 'rgba(249,250,251,0.8)' : 'rgba(229,231,235,0.8)',
                    border: isToday ? '2px solid var(--color-primary)' : 'none',
                    boxShadow: 'none',
                  }}>
                  {logged && (
                    <svg className={`w-3 h-3 ${isToday ? 'text-white' : 'text-primary'}`} fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={3}>
                      <path strokeLinecap="round" strokeLinejoin="round" d="M5 13l4 4L19 7" />
                    </svg>
                  )}
                </div>
              </div>
            )
          })}
        </div>
      </div>

      {allLoggedToday && <p role="status" className="border-l-2 pl-3 py-2 text-sm text-gray-700" style={{borderColor:'var(--color-primary)'}}>All scheduled routines are recorded for today.</p>}

      {/* ── Empty state ── */}
      {!hasStack && (
        <div className="px-5 py-8 text-center " style={glassCard}>
          <div className="flex justify-center text-primary mb-3"><HealthIcon name="treatment" className="w-7 h-7" /></div>
          <p className="text-sm font-semibold text-gray-900 mb-1">No treatments yet</p>
          <p className="text-xs text-gray-400 mb-5 leading-relaxed">
            Add your treatment stack to start logging daily doses and building your record.
          </p>
          <Link href="/log/setup"
            className="inline-flex items-center gap-2 text-white text-sm font-semibold px-6 py-2.5 rounded-xl  transition-transform"
            style={{ background: 'var(--brand-gradient)' }}>
            Set up my stack
          </Link>
        </div>
      )}

      {/* ── Morning doses ── */}
      {morning.length > 0 && (
        <div className="space-y-2.5 ">
          <div className="flex items-center gap-2 px-1">
            <span className="text-sm"></span>
            <p className="text-xs font-bold text-gray-500 uppercase tracking-widest">Morning</p>
          </div>
          {morning.map(item => (
            <TreatmentRow key={item.id} item={item}
              isLogged={loggedSet.has(`${item.id}:morning`)}
              timeOfDay="morning"
              existingReminders={remindersByItem[item.id] ?? []}
            />
          ))}
        </div>
      )}

      {midday.length > 0 && <section className="space-y-2.5"><h2 className="text-xs font-semibold text-gray-500">Midday</h2>{midday.map(item => <TreatmentRow key={item.id} item={item} isLogged={loggedSet.has(item.id+':midday')} timeOfDay="midday" existingReminders={remindersByItem[item.id] ?? []} />)}</section>}

      {/* ── Once daily ── */}
      {once.length > 0 && (
        <div className="space-y-2.5 ">
          {(morning.length > 0 || evening.length > 0) && (
            <div className="flex items-center gap-2 px-1">
              <span className="text-sm"></span>
              <p className="text-xs font-bold text-gray-500 uppercase tracking-widest">Daily</p>
            </div>
          )}
          {once.map(item => (
            <TreatmentRow key={item.id} item={item}
              isLogged={loggedSet.has(`${item.id}:once`)}
              timeOfDay="once"
              existingReminders={remindersByItem[item.id] ?? []}
            />
          ))}
        </div>
      )}

      {/* ── Evening doses ── */}
      {evening.length > 0 && (
        <div className="space-y-2.5 ">
          <div className="flex items-center gap-2 px-1">
            <span className="text-sm"></span>
            <p className="text-xs font-bold text-gray-500 uppercase tracking-widest">Evening</p>
          </div>
          {evening.map(item => (
            <TreatmentRow key={item.id} item={item}
              isLogged={loggedSet.has(`${item.id}:evening`)}
              timeOfDay="evening"
              existingReminders={remindersByItem[item.id] ?? []}
            />
          ))}
        </div>
      )}

      {/* ── Side effect logger ── */}
      {hasStack && (
        <div className="">
          {optional.length > 0 && <section className="space-y-2.5"><h2 className="text-xs font-semibold text-gray-500">As needed · optional</h2><p className="text-xs text-gray-500">Log only when performed. One entry per routine per day; these do not count as pending tasks.</p>{optional.map(item => <TreatmentRow key={item.id} item={item} isLogged={loggedSet.has(item.id+':once')} timeOfDay="once" existingReminders={[]} />)}</section>}
      {hasStack && scheduled.length === 0 && <p className="text-sm text-gray-500">No scheduled routines today.</p>}
      <SideEffectLogger stack={(stack ?? []).map(s => ({ id: s.id, treatment_name: s.treatment_name }))} />
        </div>
      )}

    </div>
  )
}

/* ── Treatment row card ── */
function TreatmentRow({ item, isLogged, timeOfDay, existingReminders }: {
  item: Record<string, string>
  isLogged: boolean
  timeOfDay: string
  existingReminders: { id: string; reminder_time: string; email_enabled: boolean; push_enabled: boolean }[]
}) {
  return (
    <div
      className="overflow-hidden px-4 py-3.5 transition-all duration-300"
      style={{
        background: 'var(--bg-card)',        border: '1px solid var(--bg-card-border)',
        boxShadow: 'none',
        borderRadius: 12,
      }}>
      <div className="flex items-center gap-4">
        {/* Icon */}
        <div className="w-10 h-10 rounded-xl flex items-center justify-center text-lg shrink-0"
          style={{ background: isLogged ? 'rgb(var(--color-primary-rgb) / 0.12)' : 'rgba(249,250,251,0.8)' }}>
          <HealthIcon name="treatment" />
        </div>

        {/* Info */}
        <div className="flex-1 min-w-0">
          <p className={`text-sm font-semibold truncate ${isLogged ? 'text-primary' : 'text-gray-900'}`}>
            {item.treatment_name}
          </p>
          <p className="text-[10px] text-gray-400 mt-0.5">
            {item.dose && `${item.dose} · `}{FREQ_LABEL[item.frequency] ?? item.frequency}
          </p>
        </div>

        {/* Log button */}
        <LogDoseButton
          stackItemId={item.id}
          treatmentName={item.treatment_name}
          timeOfDay={timeOfDay}
          isLogged={isLogged}
        />
      </div>

      {/* Reminder setup */}
      {item.frequency !== 'as_needed' && <ReminderSetup
        stackItemId={item.id}
        treatmentName={item.treatment_name}
        existingReminders={existingReminders}
      />}
    </div>
  )
}

export default withTrackingAccess("/log", LogPage)
