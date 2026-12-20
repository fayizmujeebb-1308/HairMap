'use client'

import { useState, useEffect, useRef, Suspense } from 'react'
import { useSearchParams } from 'next/navigation'
import { createClient } from '@/lib/supabase/client'

function VerifyEmailContent() {
  const searchParams = useSearchParams()
  const [email, setEmail] = useState(searchParams.get('email') || '')
  useEffect(() => {
    if (searchParams.has('email')) return
    try { setEmail(window.sessionStorage.getItem('hairmap-verification-email') || '') } catch { /* The address can be entered manually. */ }
  }, [searchParams])
  const [cooldown, setCooldown] = useState(0)
  const [sent, setSent] = useState(false)
  const [error, setError] = useState('')
  const [sending, setSending] = useState(false)
  const busy = useRef(false)

  useEffect(() => {
    if (cooldown > 0) {
      const t = setTimeout(() => setCooldown(c => c - 1), 1000)
      return () => clearTimeout(t)
    }
  }, [cooldown])

  async function resend() {
    if (cooldown > 0 || busy.current) return
    const address = email.trim()
    if (!address || address.length > 320 || !/^[^\s@]+@[^\s@]+$/.test(address)) { setError('Enter the email address you used to sign up.'); return }
    busy.current = true; setSending(true); setError(''); setSent(false)
    try {
      const supabase = createClient()
      const { error } = await supabase.auth.resend({ type: 'signup', email: address })
      if (error) { setError('The email could not be resent. Please try again later.'); return }
      setSent(true); setCooldown(60)
    } catch { setError('Check your connection and try again.') }
    finally { busy.current = false; setSending(false) }
  }

  return (
    <div className="w-full max-w-md text-center">
      <div className="bg-white rounded-card border border-gray-200 p-8 " style={{ borderWidth: '0.5px' }}>
        <div className="w-16 h-16 bg-primary-light rounded-full flex items-center justify-center mx-auto mb-6">
          <svg className="w-8 h-8 text-primary" fill="none" viewBox="0 0 24 24" stroke="currentColor">
            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={1.5} d="M3 8l7.89 5.26a2 2 0 002.22 0L21 8M5 19h14a2 2 0 002-2V7a2 2 0 00-2-2H5a2 2 0 00-2 2v10a2 2 0 002 2z" />
          </svg>
        </div>

        <h1 className="font-serif text-2xl text-gray-900 mb-2">Check your email</h1>
        <label className="block text-gray-500 text-sm mb-6">Email used to sign up
          <input type="email" autoComplete="email" maxLength={320} value={email}
            onChange={event => setEmail(event.target.value)}
            className="block w-full mt-2 rounded-lg border bg-transparent px-3 py-2 text-gray-900" />
        </label>

        <p className="text-gray-500 text-sm mb-6">
          Click the link in the email to verify your account and continue to HairMap.
        </p>

        {sent && (
          <p className="text-primary text-sm mb-4">Email resent successfully!</p>
        )}

        {error && <p role="alert" className="text-sm mb-4 text-red-600">{error}</p>}
        <button
          onClick={resend}
          disabled={cooldown > 0 || sending}
          className="text-sm text-primary hover:text-primary-dark disabled:text-gray-400 disabled:cursor-not-allowed transition-colors font-medium"
        >
          {sending ? 'Sending…' : cooldown > 0 ? `Resend in ${cooldown}s` : 'Resend email'}
        </button>
      </div>
    </div>
  )
}

export default function VerifyEmailPage() {
  return (
    <Suspense>
      <VerifyEmailContent />
    </Suspense>
  )
}
