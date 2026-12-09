'use client'

import { useState, useEffect, useRef } from 'react'
import { logDose } from '@/app/actions/treatment'

interface Props {
  stackItemId: string
  treatmentName: string
  timeOfDay: string       // 'morning' | 'evening' | 'once'
  isLogged: boolean
  label?: string
}

export default function LogDoseButton({ stackItemId, treatmentName, timeOfDay, isLogged, label }: Props) {
  const [pending, setPending] = useState(false)
  const [done, setDone] = useState(isLogged)
  const [error, setError] = useState('')
  const saving = useRef(false)
  useEffect(() => { setDone(isLogged) }, [isLogged])

  const handle = async () => {
    if (done || saving.current) return
    saving.current = true
    setPending(true)
    setError('')
      try {
        const res = await logDose(stackItemId, treatmentName, timeOfDay)
        if (res.error) setError(res.error)
        else setDone(true)
      } catch { setError('Your entry could not be saved. Check your connection and try again.') }
      finally { saving.current = false; setPending(false) }
  }

  if (done) {
    return (
      <div role="status" className="flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-primary/8 text-primary">
        <svg className="w-3.5 h-3.5" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2.5}>
          <path strokeLinecap="round" strokeLinejoin="round" d="M5 13l4 4L19 7" />
        </svg>
        <span className="text-xs font-semibold">Done</span>
      </div>
    )
  }

  return (
    <div className="flex flex-col items-end gap-1">
    <button
      type="button"
      onClick={handle}
      disabled={pending}
      className="flex items-center gap-1.5 px-3 py-1.5 rounded-xl border border-gray-200 text-gray-500
        hover:border-primary hover:text-primary
        transition-all duration-100 disabled:opacity-50"
      style={{ borderWidth: '0.5px' }}
    >
      {pending ? (
        <svg className="w-3.5 h-3.5 animate-spin" fill="none" viewBox="0 0 24 24">
          <circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4" />
          <path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8v8z" />
        </svg>
      ) : (
        <svg className="w-3.5 h-3.5" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}>
          <path strokeLinecap="round" strokeLinejoin="round" d="M12 4v16m8-8H4" />
        </svg>
      )}
      <span className="text-xs font-semibold">{pending ? 'Saving…' : label ?? 'Log'}</span>
    </button>
    {error && <p role="alert" className="max-w-[180px] text-xs" style={{ color: 'var(--color-danger)' }}>{error}</p>}
    </div>
  )
}
