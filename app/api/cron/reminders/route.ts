export const dynamic = 'force-dynamic'

import { createAdminClient } from '@/lib/supabase/admin'
import { sendReminderEmail, reminderSender, escapeEmailText } from '@/lib/resend'
import webpush from 'web-push'
import { NextResponse } from 'next/server'
import { Receiver } from '@upstash/qstash'
import { reminderClock, reminderIsDue } from '@/lib/reminders'
import { calendarDay, currentStreak, shiftDay } from '@/lib/calendar'
import { dispatchReminderOnce, reminderDispatchKey } from '@/lib/reminder-dispatch'
import { isSupportedPushEndpoint } from '@/lib/push-endpoint'
import { routineDueOnDay, type RoutineSchedule } from '@/lib/routine-completion'
import { readTextBody } from '@/lib/request-json'

type Reminder = { id: string; user_id: string; stack_item_id: string; treatment_name: string; reminder_time: string; timezone: string; email_enabled: boolean; push_enabled: boolean; routine: RoutineSchedule | null }

export async function POST(req: Request) {
  if (!process.env.QSTASH_CURRENT_SIGNING_KEY || !process.env.QSTASH_NEXT_SIGNING_KEY) {
    return NextResponse.json({ error: 'Reminder verification is not configured' }, { status: 503 })
  }
  const receiver = new Receiver({ currentSigningKey: process.env.QSTASH_CURRENT_SIGNING_KEY, nextSigningKey: process.env.QSTASH_NEXT_SIGNING_KEY })
  let body: string
  try { body = await readTextBody(req, 16384) }
  catch { return NextResponse.json({ error: 'Invalid reminder request body' }, { status: 400 }) }
  if (!await receiver.verify({ body, url: req.url, signature: req.headers.get('upstash-signature') ?? '' }).catch(() => false)) {
    return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })
  }
  let client: ReturnType<typeof createAdminClient>
  try { client = createAdminClient() } catch { return NextResponse.json({ error: 'Reminders are temporarily unavailable' }, { status: 503 }) }
  const emailReady = !!process.env.REMINDER_FROM_EMAIL && !!process.env.RESEND_API_KEY
  let pushReady = false
  try {
    if (process.env.VAPID_SUBJECT && process.env.NEXT_PUBLIC_VAPID_PUBLIC_KEY && process.env.VAPID_PRIVATE_KEY) {
      webpush.setVapidDetails(process.env.VAPID_SUBJECT, process.env.NEXT_PUBLIC_VAPID_PUBLIC_KEY, process.env.VAPID_PRIVATE_KEY)
      pushReady = true
    }
  } catch { /* A push configuration failure must not disable email. */ }

  const now = new Date()
  const due: Reminder[] = []
  const warningUsers = new Map<string, string>()
  const planAccess = new Map<string, boolean>()
  let cursor: string | null = null
  while (true) {
    let query = client.from('reminder_settings').select('*, routine:treatment_stack(frequency, weekly_day, started_at, created_at, is_active)').eq('is_active', true).order('id').limit(200)
    if (cursor) query = query.gt('id', cursor)
    const { data, error } = await query
    if (error) return NextResponse.json({ error: 'Could not load reminders' }, { status: 503 })
    for (const reminder of (data ?? []) as Reminder[]) {
      if (!planAccess.has(reminder.user_id)) {
        const {data:profile,error:planError}=await client.from('profiles').select('subscription_status').eq('user_id',reminder.user_id).single()
        if(planError)return NextResponse.json({error:'Could not check reminder plan access'},{status:503})
        planAccess.set(reminder.user_id,['pro','trialing'].includes(profile?.subscription_status ?? ''))
      }
      if(!planAccess.get(reminder.user_id))continue
      const timezone = reminder.timezone || 'UTC'
      if (!reminder.routine || !routineDueOnDay(reminder.routine, calendarDay(now, timezone))) continue
      const clock = reminderClock(now, timezone)
      if (reminderIsDue(reminder.reminder_time, now, timezone)) due.push(reminder)
      if (clock && clock.minute >= 1200 && clock.minute < 1215) warningUsers.set(reminder.user_id, timezone)
    }
    if (!data || data.length < 200) break
    cursor = data[data.length - 1].id
  }

  const totals = { accepted: 0, skipped: 0, failed: 0 }
  async function dispatch(userId: string, key: string, send: () => Promise<unknown>) {
    try { totals[await dispatchReminderOnce(client, userId, key, send)]++ }
    catch { totals.failed++ }
  }
  async function notify(userId: string, occurrence: string, title: string, text: string, emailEnabled: boolean, pushEnabled: boolean, scheduled?: { firstName: string; treatmentName: string; streak: number }) {
    if (emailEnabled) {
      if (!emailReady) totals.failed++
      else {
        const { data: { user }, error } = await client.auth.admin.getUserById(userId)
        if (error || !user?.email) totals.failed++
        else {
          const email = user.email
          const key = reminderDispatchKey(occurrence, 'email', email)
          await dispatch(userId, key, async () => {
            if (scheduled) return sendReminderEmail({ to: email, ...scheduled })
            const { Resend } = await import('resend')
            const { error: sendError } = await new Resend(process.env.RESEND_API_KEY).emails.send({
              from: reminderSender(), to: email, subject: title,
              replyTo: 'hairmap.support@gmail.com',
              html: '<p>' + escapeEmailText(text) + '</p><p><a href="https://hair-map.vercel.app/log">Open your routine</a></p>',
            })
            if (sendError) throw new Error('Reminder email was not accepted')
          })
        }
      }
    }
    if (pushEnabled) {
      if (!pushReady) totals.failed++
      else {
        const { data: subs, error } = await client.from('push_subscriptions').select('subscription').eq('user_id', userId)
        if (error) { totals.failed++; return }
        for (const { subscription } of subs ?? []) {
          // Database rows are also validated: clients can write their own rows
          // directly, bypassing the HTTP registration route.
          if (!isSupportedPushEndpoint(subscription?.endpoint)) { totals.failed++; continue }
          const key = reminderDispatchKey(occurrence, 'push', subscription.endpoint)
          await dispatch(userId, key, () => webpush.sendNotification(subscription, JSON.stringify({ title, body: text, url: '/log' })))
        }
      }
    }
  }

  for (const reminder of due) {
    const timezone = reminder.timezone || 'UTC'
    const today = calendarDay(now, timezone)
    const { data: profile, error: profileError } = await client.from('profiles').select('first_name, notification_medication').eq('user_id', reminder.user_id).single()
    if (profileError) { totals.failed++; continue }
    if (profile?.notification_medication === false) continue
    const { data: alreadyLogged, error: logsError } = await client.from('treatment_logs').select('taken_at')
      .eq('user_id', reminder.user_id).eq('stack_item_id', reminder.stack_item_id).eq('skipped', false).eq('entry_kind', 'completed')
      .gte('taken_at', new Date(now.getTime() - 48 * 3600000).toISOString()).limit(100)
    if (logsError) { totals.failed++; continue }
    const [hour, minute] = reminder.reminder_time.split(':').map(Number)
    const scheduledMinute = hour * 60 + minute
    if (alreadyLogged?.some(log => {
      const clock = reminderClock(new Date(log.taken_at), timezone)
      return clock?.date === today && clock.minute >= Math.max(0, scheduledMinute - 30) && clock.minute < scheduledMinute + 15
    })) continue
    const { data: logs } = await client.from('treatment_logs').select('taken_at').eq('user_id', reminder.user_id)
      .eq('skipped', false).eq('entry_kind', 'completed').order('taken_at', { ascending: false }).limit(366)
    const streak = currentStreak(new Set((logs ?? []).map(log => calendarDay(log.taken_at, timezone))), today)
    const firstName = profile?.first_name || 'there'
    await notify(reminder.user_id, reminder.id + ':' + today + ':' + reminder.reminder_time,
      'Your HairMap routine reminder', 'Open HairMap to view your reminder and record your routine.',
      reminder.email_enabled, reminder.push_enabled, { firstName, treatmentName: reminder.treatment_name, streak })
  }

  // Only users currently in their local 20:00 window are considered.
  const scheduledUsers = new Set(due.map(reminder => reminder.user_id))
  for (const [userId, timezone] of warningUsers) {
    if (scheduledUsers.has(userId)) continue
    const { data: profile } = await client.from('profiles').select('first_name, notification_medication').eq('user_id', userId).single()
    if (!profile?.notification_medication) continue
    const { data: preferences } = await client.from('reminder_settings').select('email_enabled, push_enabled').eq('user_id', userId).eq('is_active', true)
    const emailEnabled = preferences?.some(item => item.email_enabled) ?? false
    const pushEnabled = preferences?.some(item => item.push_enabled) ?? false
    if (!emailEnabled && !pushEnabled) continue
    const today = calendarDay(now, timezone)
    const { data: logs, error } = await client.from('treatment_logs').select('taken_at').eq('user_id', userId).eq('skipped', false).eq('entry_kind', 'completed')
      .gte('taken_at', new Date(now.getTime() - 8 * 86400000).toISOString()).limit(1000)
    if (error) { totals.failed++; continue }
    const dates = new Set((logs ?? []).map(log => calendarDay(log.taken_at, timezone)))
    if (dates.has(today) || !dates.has(shiftDay(today, -1))) continue
    await notify(userId, 'evening-check-in:' + today, 'Your HairMap check-in',
      'If you followed your routine today, you can add a note to your record. Only log what you actually did.',
      emailEnabled, pushEnabled)
  }
  if (totals.failed) console.error('Reminder dispatch failures:', totals.failed)
  return NextResponse.json(totals, { status: totals.failed && !totals.accepted && !totals.skipped ? 503 : 200 })
}

export async function GET(req: Request) {
  if (!process.env.CRON_SECRET || req.headers.get('authorization') !== 'Bearer ' + process.env.CRON_SECRET) {
    return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })
  }
  return NextResponse.json({ ok: true, executed: false, scheduler: 'QStash signed POST' })
}
