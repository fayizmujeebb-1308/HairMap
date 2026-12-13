'use client'

import { FormEvent, useState } from 'react'
import {deletePreparedResult} from '@/lib/prepared-result'

export default function AccountDeletion({ accountEmail }: { accountEmail: string }) {
  const [email, setEmail] = useState('')
  const [phrase, setPhrase] = useState('')
  const [pending, setPending] = useState(false)
  const [error, setError] = useState('')

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()
    setError('')
    setPending(true)
    try {
      const { createClient } = await import('@/lib/supabase/client')
      const {data:{user}}=await createClient().auth.getUser()
      const response = await fetch('/api/account/delete', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ email, phrase }),
      })
      const result = await response.json()
      if (!response.ok) {
        setError(result.error ?? 'Account deletion failed. Please contact support.')
        setPending(false)
        return
      }

      if(user)await deletePreparedResult(user.id).catch(()=>{})
      await createClient().auth.signOut({ scope: 'local' })
      window.location.assign('/?account-deleted=1')
    } catch {
      setError('We could not complete the request. Please try again or contact support.')
      setPending(false)
    }
  }

  return (
    <section className="rounded-2xl border p-4" style={{ background: 'var(--bg-card)', borderColor: 'var(--color-danger)' }} aria-labelledby="delete-account-heading">
      <h2 id="delete-account-heading" className="text-sm font-semibold" style={{ color: 'var(--color-danger)' }}>Delete your account</h2>
      <p className="mt-1 text-xs leading-relaxed" style={{ color: 'var(--text-secondary)' }}>
        This permanently removes your HairMap account, profile, treatment logs, analysis history, and stored progress photos.
      </p>
      <p className="mt-2 text-xs leading-relaxed" style={{ color: 'var(--text-secondary)' }}>
        Paid subscriptions are separate from your HairMap account. Cancel Paddle subscriptions on the web or Google Play subscriptions in Play Store before deleting your account; this action does not cancel billing.
      </p>

      <form method="post" onSubmit={handleSubmit} className="mt-4 space-y-3">
        <label className="block text-xs font-medium text-gray-700">
          Account email
          <input
            required
            type="email"
            autoComplete="email"
            value={email}
            onChange={event => setEmail(event.target.value)}
            placeholder={accountEmail}
            className="mt-1 w-full rounded-xl border border-red-200 bg-white px-3 py-2.5 text-sm outline-none focus:border-red-500"
          />
        </label>
        <label className="block text-xs font-medium text-gray-700">
          Type DELETE to confirm
          <input
            required
            value={phrase}
            onChange={event => setPhrase(event.target.value)}
            autoComplete="off"
            className="mt-1 w-full rounded-xl border border-red-200 bg-white px-3 py-2.5 text-sm outline-none focus:border-red-500"
          />
        </label>
        {error && <p role="alert" className="text-xs font-medium text-red-700">{error}</p>}
        <button
          type="submit"
          disabled={pending || phrase !== 'DELETE' || email.trim().toLowerCase() !== accountEmail.toLowerCase()}
          className="w-full rounded-xl bg-red-700 px-4 py-3 text-sm font-semibold text-white transition-opacity disabled:cursor-not-allowed disabled:opacity-45"
        >
          {pending ? 'Deleting account…' : 'Permanently delete account'}
        </button>
      </form>
      <p className="mt-3 text-[11px] text-gray-600">
        Need help? <a className="underline" href="mailto:hairmap.support@gmail.com?subject=HairMap%20account%20deletion">Contact HairMap support</a>.
      </p>
    </section>
  )
}
