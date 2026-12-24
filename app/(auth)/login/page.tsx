'use client'

import { useEffect, useState, useRef } from 'react'
import Link from 'next/link'
import { useRouter } from 'next/navigation'
import { createClient } from '@/lib/supabase/client'
import { beginGoogleSignIn } from '@/lib/google-sign-in'
import { sessionCookieSnapshot } from '@/lib/session-cookie'

const glassCard = {
  background: 'var(--bg-card)',
  border: '1px solid var(--bg-card-border)',
  boxShadow: 'none',
  borderRadius: 12,
  padding: 32,
} as const

const inputBase: React.CSSProperties = {
  width: '100%',
  padding: '10px 12px',
  border: '1px solid var(--bg-input-border)',
  borderRadius: 12,
  fontSize: 14,
  outline: 'none',
  background: 'var(--bg-input)',
  color: 'var(--text-primary)',
  transition: 'border 0.15s, box-shadow 0.15s',
}

const inputFocus: React.CSSProperties = {
  border: '1px solid rgba(16,185,129,0.45)',
  boxShadow: 'none',
}

export default function LoginPage() {
  const router = useRouter()
  const [email, setEmail] = useState('')
  const [password, setPassword] = useState('')
  const [showPw, setShowPw] = useState(false)
  const [loading, setLoading] = useState(false)
  const [error, setError] = useState('')
  const busy = useRef(false)
  const [focusedField, setFocusedField] = useState<string | null>(null)

  useEffect(() => {
    if (new URLSearchParams(window.location.search).get('error') === 'auth_error') {
      setError('Google sign-in could not finish. Try again or sign in with your email and password.')
    }
  }, [])

  async function handleLogin(e: React.FormEvent) {
    e.preventDefault()
    if (busy.current) return
    busy.current = true
    setLoading(true)
    setError('')

    try {
      const supabase = createClient()
      const previousCookie = sessionCookieSnapshot()
      const { data, error } = await supabase.auth.signInWithPassword({ email: email.trim(), password })

      if (error) {
        setError(error.code === 'invalid_credentials'
          ? 'Email or password is incorrect. Use your HairMap password, or choose Continue with Google for Google sign-in.'
          : 'Sign-in could not finish. Please check your connection and try again.')
        setLoading(false)
        return
      }
      if (!data.session) {
        setError('Sign-in did not create a session. Please try again.')
        return
      }

      // Repair the native cookie handoff only when the SDK did not update it.
      const currentCookie = sessionCookieSnapshot()
      if (data.session && (!currentCookie || currentCookie === previousCookie)) {
        try {
          const response = await fetch('/api/set-session', {
            method: 'POST',
            signal: AbortSignal.timeout(5000),
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({
              access_token: data.session.access_token,
              refresh_token: data.session.refresh_token,
            }),
          })
          if (!response.ok) throw new Error('Session handoff failed')
        } catch {
          setError('Your session could not be saved. Please try signing in again.')
          return
        }
      }

      router.push('/dashboard?intro=1')
      router.refresh()
    } catch { setError('Sign-in could not finish. Please check your connection and try again.') }
    finally { busy.current = false; setLoading(false) }
  }

  async function handleGoogle() {
    if (busy.current) return
    busy.current = true
    setLoading(true)
    setError('')
    try {
      const supabase = createClient()
      await beginGoogleSignIn(supabase)
      setLoading(false)
    } catch (failure) {
      setError(failure instanceof Error ? failure.message : 'Google sign-in is unavailable. Please try again.')
      setLoading(false)
    } finally { busy.current = false }
  }

  return (
    <div className="w-full max-w-md">
      <div style={glassCard}>
        <h1 className="font-serif text-2xl text-gray-900 mb-1">Welcome back</h1>
        <p className="text-gray-500 text-sm mb-8">Sign in to your HairMap account</p>

        {error && (
          <div role="alert" className="bg-red-50 border border-red-200 text-red-700 text-sm px-4 py-3 rounded-xl mb-6" style={{ borderWidth: '0.5px' }}>
            {error}
          </div>
        )}

        <form method="post" onSubmit={handleLogin} className="space-y-4">
          <div>
            <label htmlFor="login-email" className="block text-sm font-medium text-gray-700 mb-1.5">Email</label>
            <input
              type="email" id="login-email" name="email" autoComplete="email"
              value={email}
              onChange={e => setEmail(e.target.value)}
              required
              style={{ ...inputBase, ...(focusedField === 'email' ? inputFocus : {}) }}
              onFocus={() => setFocusedField('email')}
              onBlur={() => setFocusedField(null)}
              placeholder="you@example.com"
            />
          </div>

          <div>
            <div className="flex items-center justify-between mb-1.5">
              <label htmlFor="login-password" className="block text-sm font-medium text-gray-700">Password</label>
              <Link href="/forgot-password" className="text-xs" style={{ color: '#059669' }}>
                Forgot password?
              </Link>
            </div>
            <div className="relative">
              <input
                type={showPw ? 'text' : 'password'} id="login-password" name="password" autoComplete="current-password"
                value={password}
                onChange={e => setPassword(e.target.value)}
                required
                style={{ ...inputBase, paddingRight: 40, ...(focusedField === 'password' ? inputFocus : {}) }}
                onFocus={() => setFocusedField('password')}
                onBlur={() => setFocusedField(null)}
                placeholder="••••••••"
              />
              <button type="button" aria-label={showPw ? 'Hide password' : 'Show password'} aria-pressed={showPw} onClick={() => setShowPw(v => !v)}
                className="absolute right-3 top-1/2 -translate-y-1/2 text-gray-400 active:text-gray-600">
                {showPw
                  ? <svg className="w-4 h-4" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}><path strokeLinecap="round" strokeLinejoin="round" d="M13.875 18.825A10.05 10.05 0 0112 19c-4.478 0-8.268-2.943-9.543-7a9.97 9.97 0 011.563-3.029m5.858.908a3 3 0 114.243 4.243M9.878 9.878l4.242 4.242M9.88 9.88l-3.29-3.29m7.532 7.532l3.29 3.29M3 3l3.59 3.59m0 0A9.953 9.953 0 0112 5c4.478 0 8.268 2.943 9.543 7a10.025 10.025 0 01-4.132 5.411m0 0L21 21" /></svg>
                  : <svg className="w-4 h-4" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}><path strokeLinecap="round" strokeLinejoin="round" d="M15 12a3 3 0 11-6 0 3 3 0 016 0z" /><path strokeLinecap="round" strokeLinejoin="round" d="M2.458 12C3.732 7.943 7.523 5 12 5c4.478 0 8.268 2.943 9.542 7-1.274 4.057-5.064 7-9.542 7-4.477 0-8.268-2.943-9.542-7z" /></svg>
                }
              </button>
            </div>
          </div>

          <button
            type="submit"
            disabled={loading}
            className="w-full disabled:opacity-50 text-white font-semibold py-2.5 text-sm transition-opacity"
            style={{
              background: 'var(--brand-gradient)',
              boxShadow: 'none',
              borderRadius: 14,
            }}
          >
            {loading ? 'Signing in…' : 'Sign In'}
          </button>
        </form>

        <div className="relative my-6">
          <div className="absolute inset-0 flex items-center">
            <div className="w-full border-t border-gray-100" style={{ borderWidth: '0.5px' }}></div>
          </div>
          <div className="relative flex justify-center text-xs text-gray-400 px-2 w-fit mx-auto"
            style={{ background: 'var(--bg-card)' }}>or</div>
        </div>

        <button
          type="button"
          onClick={handleGoogle}
          disabled={loading}
          className="w-full flex items-center justify-center gap-3 rounded-xl py-2.5 text-sm font-medium text-gray-700 hover:bg-white/60 transition-colors"
          style={{ border: '1px solid rgba(209,213,219,0.6)' }}
        >
          <svg width="18" height="18" viewBox="0 0 18 18">
            <path fill="#4285F4" d="M17.64 9.2c0-.637-.057-1.251-.164-1.84H9v3.481h4.844c-.209 1.125-.843 2.078-1.796 2.717v2.258h2.908c1.702-1.567 2.684-3.875 2.684-6.615z"/>
            <path fill="#34A853" d="M9 18c2.43 0 4.467-.806 5.956-2.184l-2.908-2.258c-.806.54-1.837.86-3.048.86-2.344 0-4.328-1.584-5.036-3.711H.957v2.332C2.438 15.983 5.482 18 9 18z"/>
            <path fill="#FBBC05" d="M3.964 10.707c-.18-.54-.282-1.117-.282-1.707s.102-1.167.282-1.707V4.961H.957C.347 6.175 0 7.55 0 9s.348 2.825.957 4.039l3.007-2.332z"/>
            <path fill="#EA4335" d="M9 3.58c1.321 0 2.508.454 3.44 1.345l2.582-2.58C13.463.891 11.426 0 9 0 5.482 0 2.438 2.017.957 4.958L3.964 7.29C4.672 5.163 6.656 3.58 9 3.58z"/>
          </svg>
          Continue with Google
        </button>

        <p className="text-center text-sm text-gray-500 mt-6">
          Don&apos;t have an account?{' '}
          <Link href="/signup" className="font-medium" style={{ color: '#059669' }}>
            Create one
          </Link>
        </p>
      </div>
    </div>
  )
}
