'use client'
import { useState, useRef } from 'react'
import { useRouter } from 'next/navigation'
import { updateProfile } from '@/app/actions/profile'

export default function ProfileForm({ children }: { children: React.ReactNode }) {
  const router = useRouter()
  const [pending, setPending] = useState(false)
  const [error, setError] = useState('')
  const busy = useRef(false)
  async function save(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault()
    if (busy.current) return
    const form = new FormData(event.currentTarget)
    busy.current = true
    setPending(true)
    setError('')
    try {
      const result = await updateProfile(form)
      if (result.error) { setError(result.error); return }
      router.push('/account')
      router.refresh()
    } catch { setError('Your profile could not be saved. Check your connection and try again.') }
    finally { setPending(false); busy.current = false }
  }
  return <form method="post" onSubmit={save} aria-busy={pending}>
    <fieldset disabled={pending} className="space-y-4">{children}</fieldset>
    {pending && <p role="status" className="mt-3 text-sm text-gray-500">Saving your profile…</p>}
    {error && <p role="alert" className="mt-3 text-sm" style={{ color: 'var(--color-danger)' }}>{error}</p>}
  </form>
}
