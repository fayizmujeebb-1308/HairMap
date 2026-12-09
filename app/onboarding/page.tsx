'use client'

import { useState } from 'react'
import { useRouter } from 'next/navigation'
import { finishOnboarding } from '@/app/actions/onboarding'
import HealthIcon from '@/app/components/HealthIcon'

export default function OnboardingPage() {
  const router = useRouter()
  const [routine, setRoutine] = useState('')
  const [saving, setSaving] = useState(false)
  const [error, setError] = useState('')
  async function finish(event: React.FormEvent) {
    event.preventDefault()
    if (saving) return
    setSaving(true)
    setError('')
    try {
      const result = await finishOnboarding(routine)
      if (result.error) { setError(result.error); return }
      router.replace('/dashboard')
      router.refresh()
    } catch { setError('We could not connect. Check your connection and try again.') }
    finally { setSaving(false) }
  }
  return (
    <main className="health-app min-h-screen px-5 py-10" style={{ background: 'var(--bg-page)' }}>
      <div className="max-w-md mx-auto">
        <p className="text-sm font-semibold text-primary">HairMap</p>
        <div className="mt-10 mb-6 text-primary" aria-hidden="true"><HealthIcon name="treatment" /></div>
        <h1 className="text-3xl font-semibold" style={{ color: 'var(--text-primary)' }}>Make room for your routine</h1>
        <p className="mt-4 text-sm leading-relaxed" style={{ color: 'var(--text-secondary)' }}>
          Keep your hair-care notes and progress photos together. Start with a routine you already follow, or add one later.
        </p>
        <form method="post" onSubmit={finish} className="mt-8 rounded-2xl border p-6 space-y-5" style={{ background: 'var(--bg-card)', borderColor: 'var(--bg-card-border)' }}>
          <div>
            <label htmlFor="routine-name" className="block text-sm font-semibold">Routine name <span className="font-normal text-gray-500">(optional)</span></label>
            <input id="routine-name" value={routine} onChange={event => setRoutine(event.target.value)} maxLength={120} disabled={saving}
              placeholder="For example, evening hair care" autoComplete="off"
              className="mt-2 w-full rounded-xl border px-3 py-3 text-base focus-visible:outline focus-visible:outline-2 focus-visible:outline-primary"
              style={{ background: 'var(--bg-input)', color: 'var(--text-primary)', borderColor: 'var(--bg-input-border)' }} />
            <p className="mt-2 text-xs leading-relaxed text-gray-500">This is your personal record. HairMap does not choose products or treatments for you.</p>
          </div>
          <button type="submit" disabled={saving} className="w-full rounded-xl bg-primary text-white px-4 py-3 text-sm font-semibold disabled:opacity-60">
            {saving ? 'Saving your setup…' : routine.trim() ? 'Save and continue' : 'Continue without a routine'}
          </button>
          {error && <p role="alert" className="text-sm" style={{ color: 'var(--color-danger)' }}>{error}</p>}
        </form>
        <p className="mt-5 text-xs leading-relaxed text-gray-500">You can add photos and manage reminders after setup. For health or treatment questions, speak with a healthcare professional.</p>
      </div>
    </main>
  )
}
