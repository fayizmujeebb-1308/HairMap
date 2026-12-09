'use client'

import { useState, useRef, useEffect } from 'react'
import { saveReminder, deleteReminder } from '@/app/actions/reminders'

type Reminder = {
  id: string
  reminder_time: string
  email_enabled: boolean
  push_enabled: boolean
}

type Props = {
  stackItemId: string
  treatmentName: string
  existingReminders: Reminder[]
}

export default function ReminderSetup({ stackItemId, treatmentName, existingReminders }: Props) {
  const [open, setOpen] = useState(false)
  const [time, setTime] = useState('08:00')
  const [emailOn, setEmailOn] = useState(true)
  const [pushOn, setPushOn] = useState(false)
  const [error, setError] = useState('')
  const [subscribing, setSubscribing] = useState(false)
  const [isPending, setPending] = useState(false)
  const [status, setStatus] = useState('')
  const busy = useRef(false)
  const pushBusy = useRef(false)
  const [pushSupported, setPushSupported] = useState(false)
  useEffect(() => { setPushSupported('Notification' in window && 'serviceWorker' in navigator && 'PushManager' in window) }, [])

  async function requestPushAndEnable() {
    if (!pushSupported || pushBusy.current || busy.current) return
    pushBusy.current = true
    setError('')
    setSubscribing(true)
    try {
    if (!process.env.NEXT_PUBLIC_VAPID_PUBLIC_KEY) throw new Error('Push reminders are not configured yet. Please use another channel.')
    const perm = await Notification.requestPermission()
    if (perm !== 'granted') throw new Error('Allow notifications in your browser settings to enable push reminders.')

    const reg = await navigator.serviceWorker.getRegistration('/')
    if (!reg?.active) throw new Error('Notifications are not ready yet. Reload HairMap and try again, or use email.')
    const sub = await reg.pushManager.getSubscription() ?? await reg.pushManager.subscribe({
      userVisibleOnly: true,
      applicationServerKey: process.env.NEXT_PUBLIC_VAPID_PUBLIC_KEY,
    })

    const response = await fetch('/api/push/subscribe', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(sub),
      signal: AbortSignal.timeout(15000),
    })

    if (!response.ok) throw new Error('Push reminders could not be saved. Please try again later.')
    setPushOn(true)
    } catch (cause) {
      setError(cause instanceof Error ? cause.message : 'Notifications could not be enabled.')
      setPushOn(false)
    } finally { pushBusy.current = false; setSubscribing(false) }
  }

  function handlePushToggle() {
    if (!pushOn) requestPushAndEnable()
    else setPushOn(false)
  }

  async function handleAdd() {
    if (busy.current || pushBusy.current || (!emailOn && !pushOn) || !time) return
    busy.current = true
    setPending(true)
    setStatus('')
    const fd = new FormData()
    fd.set('stack_item_id', stackItemId)
    fd.set('treatment_name', treatmentName)
    fd.set('reminder_time', time)
    fd.set('timezone', Intl.DateTimeFormat().resolvedOptions().timeZone)
    fd.set('email_enabled', String(emailOn))
    fd.set('push_enabled', String(pushOn))
    setError('')
    try { await saveReminder(fd); setStatus('Reminder saved.') }
    catch { setError('Reminder could not be saved. Please try again.') }
    finally { busy.current = false; setPending(false) }
  }

  async function handleDelete(id: string) {
    if (busy.current || pushBusy.current) return
    busy.current = true
    setPending(true)
    setStatus('')
    setError('')
    try { await deleteReminder(id); setStatus('Reminder removed.') }
    catch { setError('Reminder could not be removed. Please try again.') }
    finally { busy.current = false; setPending(false) }
  }

  return (
    <div className="mt-2">
      <button
        type="button"
        aria-expanded={open}
        onClick={() => setOpen(v => !v)}
        className="flex items-center gap-1.5 text-[11px] text-gray-400 hover:text-primary transition-colors"
      >
        <svg className="w-3 h-3" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}>
          <path strokeLinecap="round" strokeLinejoin="round" d="M15 17h5l-1.405-1.405A2.032 2.032 0 0118 14.158V11a6.002 6.002 0 00-4-5.659V5a2 2 0 10-4 0v.341C7.67 6.165 6 8.388 6 11v3.159c0 .538-.214 1.055-.595 1.436L4 17h5m6 0v1a3 3 0 11-6 0v-1m6 0H9" />
        </svg>
        {existingReminders.length > 0 ? `${existingReminders.length} reminder${existingReminders.length > 1 ? 's' : ''}` : 'Set reminder'}
      </button>

      {open && (
        <div aria-busy={isPending || subscribing} className="mt-3 bg-gray-50 rounded-xl p-3 space-y-3 border border-gray-100" style={{ borderWidth: '0.5px' }}>

          {/* Existing reminders */}
          {existingReminders.map(r => (
            <div key={r.id} className="flex items-center justify-between">
              <div className="flex items-center gap-2">
                <span className="text-xs font-semibold text-gray-700">{r.reminder_time.slice(0, 5)}</span>
                <span className="text-[10px] text-gray-400">
                  {[r.email_enabled && 'email', r.push_enabled && 'push'].filter(Boolean).join(' + ')}
                </span>
              </div>
              <button
                type="button"
                onClick={() => handleDelete(r.id)}
                disabled={isPending || subscribing}
                className="text-[10px] text-red-400 hover:text-red-600"
              >
                Remove
              </button>
            </div>
          ))}

          {/* Add new reminder */}
          <div className="space-y-2">
            <p className="text-[10px] text-gray-400 font-medium uppercase tracking-wide">Add reminder</p>
            <input
              aria-label="Reminder time"
              type="time"
              disabled={isPending || subscribing}
              value={time}
              onChange={e => setTime(e.target.value)}
              className="w-full px-3 py-2 border border-gray-200 rounded-lg text-sm bg-white focus:outline-none focus:ring-2 focus:ring-primary/20"
              style={{ borderWidth: '0.5px' }}
            />

            {/* Channels */}
            <div className="flex gap-2">
              <button
                type="button"
                onClick={() => setEmailOn(v => !v)}
                aria-pressed={emailOn}
                disabled={isPending || subscribing}
                className={`flex-1 flex items-center justify-center gap-1.5 py-2 rounded-lg text-xs font-medium border transition-colors ${
                  emailOn ? 'bg-primary/10 border-primary/20 text-primary' : 'bg-white border-gray-100 text-gray-400'
                }`}
                style={{ borderWidth: '0.5px' }}
              >
                ✉️ Email
              </button>
              <button
                type="button"
                onClick={handlePushToggle}
                aria-pressed={pushOn}
                className={`flex-1 flex items-center justify-center gap-1.5 py-2 rounded-lg text-xs font-medium border transition-colors ${
                  pushOn ? 'bg-primary/10 border-primary/20 text-primary' : 'bg-white border-gray-100 text-gray-400'
                } ${!pushSupported ? 'opacity-40 cursor-not-allowed' : ''}`}
                style={{ borderWidth: '0.5px' }}
                disabled={!pushSupported || subscribing || isPending}
                title={!pushSupported ? 'Push notifications not supported on this device' : ''}
              >
                🔔 Push
              </button>
            </div>
            {!pushSupported && (
              <p className="text-xs text-gray-500">Push notifications are unavailable in this browser. Email delivery requires a configured sender.</p>
            )}

            <button
              type="button"
              onClick={handleAdd}
              disabled={isPending || subscribing || !time || (!emailOn && !pushOn)}
              className="w-full bg-primary text-white text-xs font-semibold py-2 rounded-lg disabled:opacity-40 transition-opacity"
            >
              {isPending ? 'Saving…' : 'Save reminder'}
            </button>
          </div>
          {error && <p role="alert" className="text-xs text-red-600">{error}</p>}
          {status && <p role="status" className="text-xs" style={{ color: 'var(--text-secondary)' }}>{status}</p>}
        </div>
      )}
    </div>
  )
}
