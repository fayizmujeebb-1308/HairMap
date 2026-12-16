'use client'

import { useState, useEffect } from 'react'
import Link from 'next/link'
import Image from 'next/image'
import BottomNav from '@/app/components/BottomNav'
import VisitorJournal from '@/app/components/VisitorJournal'
import PreparedResultCallout from '@/app/components/PreparedResultCallout'
import {readPreparedResult} from '@/lib/prepared-result'
import { isNativeApp, playBilling, type PlayProduct, type PlayPurchaseEvent } from '@/lib/billing/native'

declare global {
  interface Window {
    Paddle?: {
      Initialize: (opts: { token: string }) => void
      Checkout: { open: (opts: object) => void }
    }
  }
}

const PRO_FEATURES = [
  'Unlimited progress photos',
  'Optional AI summaries of your tracking records',
  'Full article library',
  'Advanced streak & adherence analytics',
  'Multiple routines and tracking reminders',
  'Side-by-side photo comparisons',
]

type Props = {
  userEmail: string
  userId: string
  priceIdMonthly: string
  priceIdWeekly?: string
  showNavigation?: boolean
  activePath?: string
  revealPreparedResult?: boolean
  priceIdYearly: string
  paddleAccount: { hairmap_user_id: string; hairmap_account_signature: string } | null
}

export default function UpgradeClient({ userEmail, userId, priceIdMonthly, priceIdYearly, priceIdWeekly = '', showNavigation = false, activePath, revealPreparedResult = false, paddleAccount }: Props) {
  const [period, setPeriod] = useState<'weekly'|'monthly'|'yearly'>('monthly')
  const annual = period === 'yearly'
  const weekly = period === 'weekly'
  const productId = `hairmap_pro_${period}`
  const selectedWebPriceId = weekly ? priceIdWeekly : annual ? priceIdYearly : priceIdMonthly
  const [paddleLoaded, setPaddleLoaded] = useState(false)
  const [loading, setLoading] = useState(false)
  const [native, setNative] = useState(false)
  const [playProducts, setPlayProducts] = useState<PlayProduct[]>([])
  const [notice, setNotice] = useState('')
  const [platformReady, setPlatformReady] = useState(false)
  const [morePlans, setMorePlans] = useState(false)

  useEffect(() => {
    const inNativeApp = isNativeApp()
    setNative(inNativeApp)
    setPlatformReady(true)
    if (inNativeApp) {
      try {
        document.cookie = 'hairmap-app-launch=paywall; Path=/; Max-Age=31536000; SameSite=Lax; Secure'
      } catch { /* The ordinary verified launch flow remains available. */ }
      let alive = true
      let purchaseListener: { remove: () => Promise<void> } | undefined
      let errorListener: { remove: () => Promise<void> } | undefined
      const verifyPurchase = async (purchase: PlayPurchaseEvent) => {
        if (!alive) return
        if (purchase.purchaseState !== 1) {
          setNotice('Your purchase is pending Google Play approval.')
          return
        }
        const productId = purchase.productIds.find(id => ['hairmap_pro_weekly','hairmap_pro_monthly','hairmap_pro_yearly'].includes(id))
        if (!productId) return
        setLoading(true)
        try {
          const response = await fetch('/api/billing/google-play', {
            method: 'POST',
            credentials: 'same-origin',
            headers: { 'content-type': 'application/json' },
            body: JSON.stringify({ purchaseToken: purchase.purchaseToken, productId }),
          })
          const result = await response.json()
          if (!alive) return
          if (response.ok && result.active) {
            setNotice('Purchase verified. HairMap Pro is now active.')
            const draft=await readPreparedResult(userId).catch(()=>null)
            if(alive)window.location.assign(revealPreparedResult || draft ? '/result' : '/dashboard')
          } else setNotice(result.error || 'Purchase verification is still pending. Choose Restore purchases in a moment.')
        } catch {
          setNotice('Purchase completed but verification could not connect. Choose Restore purchases when you are back online.')
        } finally { setLoading(false) }
      }
      void (async () => {
        try {
          const purchaseSub = await playBilling.addListener('purchaseUpdated', purchase => { void verifyPurchase(purchase) })
          if (!alive) { void purchaseSub.remove(); return }
          purchaseListener = purchaseSub
          const errorSub = await playBilling.addListener('purchaseError', error => setNotice(error.message || 'Google Play could not complete the purchase.'))
          if (!alive) { void errorSub.remove(); return }
          errorListener = errorSub
          const productResult = await playBilling.queryProducts()
          if (alive) setPlayProducts(productResult.products)
        } catch {
          if (alive) setNotice('Subscriptions are temporarily unavailable. Your account and My Plan remain available.')
        }
      })()
      return () => { alive = false; void purchaseListener?.remove(); void errorListener?.remove() }
    }
    const token = process.env.NEXT_PUBLIC_PADDLE_CLIENT_TOKEN
    if (!token) return

    if (window.Paddle) {
      setPaddleLoaded(true)
      return
    }

    const script = document.createElement('script')
    script.src = 'https://cdn.paddle.com/paddle/v2/paddle.js'
    script.async = true
    script.onload = () => {
      window.Paddle?.Initialize({ token })
      setPaddleLoaded(true)
    }
    document.head.appendChild(script)
    return () => {
      // cleanup not strictly needed for one-time loads
    }
  }, [revealPreparedResult,userId])

  function handleCheckout() {
    // Recheck the platform at the payment boundary: Android must never fall
    // through to a web checkout, even before state initialization finishes.
    if (!platformReady) return
    if (isNativeApp()) {
      if (!playProducts.some(product => product.productId === productId && product.price.trim())) {
        setNotice('This plan is unavailable right now. Choose another plan or restore an existing purchase.')
        return
      }
      setLoading(true)
      setNotice('Opening secure Google Play checkout…')
      void crypto.subtle.digest('SHA-256', new TextEncoder().encode(userId)).then(hash => {
        const obfuscatedAccountId = Array.from(new Uint8Array(hash), byte => byte.toString(16).padStart(2, '0')).join('')
        return playBilling.purchase({ productId, obfuscatedAccountId })
      }).catch(error => {
        setNotice(error instanceof Error ? error.message : 'Google Play checkout could not open.')
      }).finally(() => setLoading(false))
      return
    }
    if (!paddleLoaded || !window.Paddle) return
    const priceId = selectedWebPriceId
    if (!priceId || !paddleAccount) {
      setNotice('This plan is unavailable right now. Your account and My Plan remain available.')
      return
    }
    setLoading(true)
    window.Paddle.Checkout.open({
      items: [{ priceId, quantity: 1 }],
      customer: userEmail ? { email: userEmail } : undefined,
      customData: paddleAccount,
      settings: {
        successUrl: `${window.location.origin}/purchase-complete${revealPreparedResult ? '?result=1' : ''}`,
        theme: document.documentElement.getAttribute('data-theme') === 'midnight' ? 'dark' : 'light',
      },
    })
    setLoading(false)
  }

  async function restorePurchases() {
    setLoading(true)
    setNotice('Checking purchases with Google Play…')
    try {
      const result = await playBilling.restorePurchases()
      if (!result.count) setNotice('Google Play did not find a HairMap Pro purchase for this account.')
      else setNotice('Purchase found. Verifying it with HairMap…')
    } catch (error) {
      setNotice(error instanceof Error ? error.message : 'Could not restore purchases.')
    } finally { setLoading(false) }
  }

  const selectedPlayPrice = playProducts.find(product => product.productId === productId)?.price.trim()
  const checkoutReady = platformReady && (native ? Boolean(selectedPlayPrice) : paddleLoaded && Boolean(paddleAccount) && Boolean(selectedWebPriceId))

  const webPrice = weekly ? '4.99' : annual ? '99' : '12'
  const savings = Math.round(100 - (99 / (12 * 12)) * 100)
  const displayedPrice = !platformReady ? 'Checking plans…' : native ? (selectedPlayPrice || 'Unavailable') : !selectedWebPriceId ? 'Unavailable' : `$${webPrice}`

  return (
    <div
      className={`health-app pro-upgrade-page min-h-screen flex flex-col items-center px-5 py-8 ${showNavigation ? 'has-tabs' : ''}`}
      style={{ background: 'var(--bg-page)' }}
    >
      {/* Back nav */}
      <div className="w-full max-w-md mb-6 flex justify-between items-center">
        <Link
          href="/account"
          className="inline-flex items-center gap-1.5 text-xs font-semibold transition-colors"
          style={{ color: 'var(--color-primary)' }}
        >
          <svg className="w-3.5 h-3.5" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2.5}>
            <path strokeLinecap="round" strokeLinejoin="round" d="M15 19l-7-7 7-7" />
          </svg>
          Your account
        </Link>
        <span className="pro-label">HAIRMAP PRO</span>
      </div>

      <div className="w-full max-w-md">
        {/* Header */}
        <div className="text-center mb-6">
          <div
            className="w-14 h-14 flex items-center justify-center mx-auto mb-4"
          >
            <Image src="/icons/icon-192x192.png" width={56} height={56} alt="" priority />
          </div>
          <h1 className="text-3xl font-semibold text-gray-900 mb-3 tracking-tight">{revealPreparedResult ? 'Your photo journal is ready.' : 'Your routine. A clearer picture.'}</h1>
          <p className="text-sm text-gray-500 leading-relaxed">
            {revealPreparedResult ? 'Unlock your prepared collage and timeline, plus the tools to keep tracking.' : 'Unlock the tools to track consistently and see your records over time.'}
          </p>
          <p className="text-xs mt-3 text-gray-500">A subscription is required for tracking features. Account settings and subscription recovery remain available.</p>
        </div>
        <VisitorJournal key={userId} userId={userId}/>
        {revealPreparedResult ? <PreparedResultCallout key={userId} userId={userId}/> : <section className="result-card mb-5">
          <p className="pro-label">TRY IT BEFORE YOU DECIDE</p>
          <h2 className="font-semibold mt-2">See your photos as one clear timeline.</h2>
          <p className="text-sm mt-2 leading-relaxed" style={{color:'var(--text-secondary)'}}>Choose your photos and dates. We’ll prepare your actual collage and show a partial preview, without payment. Pro reveals the full journal, timeline and saving.</p>
          <Link href="/prepare" className="plan-action-button text-center mt-4">Try the photo journal first</Link>
          <p className="text-xs mt-3" style={{color:'var(--text-secondary)'}}>No card needed to prepare. Nothing is charged unless you confirm a subscription.</p>
        </section>}

        {/* Card */}
        <div
          className="rounded-2xl overflow-hidden"
          style={{
            background: 'var(--bg-card)',
            border: '1.5px solid var(--bg-card-border)',
            boxShadow: 'none',
          }}
        >
          {/* Billing toggle */}
          <div className="px-6 pt-6 pb-5" style={{ borderBottom: '1px solid var(--bg-card-border)' }}>
            <div
              className="flex rounded-2xl p-1 gap-1"
              style={{ background: 'var(--bg-surface)' }}
            >
              {[
                { key: 'monthly' as const, label: !platformReady ? 'Monthly' : native
                  ? `Monthly · ${playProducts.find(product => product.productId === 'hairmap_pro_monthly')?.price ?? 'Google Play price'}`
                  : 'Monthly · $12/mo' },
                { key: 'yearly' as const, label: !platformReady ? 'Annual' : native
                  ? `Annual · ${playProducts.find(product => product.productId === 'hairmap_pro_yearly')?.price ?? 'Google Play price'}`
                  : `Annual · $${(99/12).toFixed(2)}/mo` },
              ].map(({ key, label }) => (
                <button
                  key={String(key)}
                  type="button"
                  aria-pressed={period === key}
                  onClick={() => setPeriod(key)}
                  className="flex-1 py-2.5 rounded-xl text-xs font-semibold transition-all duration-200"
                  style={period === key ? {
                    background: 'rgb(var(--color-primary-rgb) / 0.10)',
                    color: 'var(--color-primary)',
                    boxShadow: 'none',
                  } : {
                    color: 'var(--text-secondary)',
                  }}
                >
                  {label}
                </button>
              ))}
            </div>
            <button type="button" aria-expanded={morePlans} aria-controls="weekly-plan-option" onClick={()=>setMorePlans(!morePlans)} className="pro-secondary-link mx-auto">{morePlans ? 'Hide additional plans' : 'More plans'}</button>
            {morePlans && <div id="weekly-plan-option" className="mt-4">
              <button type="button" aria-pressed={weekly} onClick={()=>setPeriod('weekly')} className="plan-action-button" style={weekly?{borderColor:'var(--color-primary)',color:'var(--color-primary)'}:undefined}>{!platformReady ? 'Weekly' : native ? `Weekly · ${playProducts.find(product=>product.productId==='hairmap_pro_weekly')?.price || 'Unavailable'}` : priceIdWeekly ? 'Weekly · $4.99/week' : 'Weekly · Unavailable'}</button>
              <p className="text-xs mt-2 leading-relaxed" style={{color:'var(--text-secondary)'}}>A separate weekly subscription, renewing every week until cancelled. It is not a monthly plan paid in instalments.</p>
            </div>}
            {weekly && !morePlans && <p role="status" className="text-xs mt-3 text-center text-primary">Weekly is selected. Open More plans to review it, or choose Monthly or Annual above.</p>}
            {platformReady && annual && !native && (
              <p className="text-center text-[10px] font-bold mt-2.5" style={{ color: 'var(--color-primary)' }}>
                Save {savings}% — billed as $99/year
              </p>
            )}
          </div>

          {/* Price display */}
          <div className="px-6 py-5 text-center" style={{ borderBottom: '1px solid var(--bg-card-border)' }}>
            <div className="flex items-end justify-center gap-1 mb-1">
              <span className="font-semibold text-4xl tracking-tight text-gray-900">{displayedPrice}</span>
              {platformReady && (native ? selectedPlayPrice : selectedWebPriceId) && <span className="text-gray-400 text-sm mb-1.5">/{weekly ? 'week' : annual ? 'year' : 'month'}</span>}
            </div>
            <p className="text-xs text-gray-400">
            {!platformReady ? 'Loading available plans for your device.' : native ? (selectedPlayPrice ? `Charged ${weekly ? 'weekly' : annual ? 'yearly' : 'monthly'} by Google Play` : 'Subscription pricing is temporarily unavailable.') : !selectedWebPriceId ? 'This plan is not available yet.' : weekly ? 'Billed as $4.99 every week until cancelled' : annual ? 'Billed as $99 once per year' : 'Billed monthly · cancel anytime'}
            </p>
          </div>

          {/* Features */}
          <div className="px-6 py-5" style={{ borderBottom: '1px solid var(--bg-card-border)' }}>
            <ul className="space-y-3">
              {PRO_FEATURES.map(f => (
                <li key={f} className="flex items-start gap-2.5">
                  <div
                    className="w-4 h-4 rounded-full flex items-center justify-center shrink-0 mt-0.5"
                    style={{ background: 'var(--brand-gradient)' }}
                  >
                    <svg width="8" height="8" viewBox="0 0 8 8" fill="none">
                      <path d="M1.5 4l1.5 1.5L6.5 2" stroke="white" strokeWidth="1.2" strokeLinecap="round" strokeLinejoin="round" />
                    </svg>
                  </div>
                  <span className="text-sm text-gray-700 leading-snug">{f}</span>
                </li>
              ))}
            </ul>
          </div>

          {/* CTA */}
          <div className="px-6 py-5">
            <button
              type="button"
              onClick={handleCheckout}
              disabled={loading || !checkoutReady}
              className="w-full py-4 rounded-2xl text-sm font-semibold text-white transition-opacity active:opacity-80 disabled:opacity-60"
              style={{
                background: 'var(--brand-gradient)',
                boxShadow: 'none',
              }}
            >
              {loading ? 'Opening checkout…' : !checkoutReady ? 'Subscriptions unavailable' : native
                ? `Subscribe · ${selectedPlayPrice}`
                : `Subscribe · ${ weekly ? '$4.99/week' : annual ? '$99/year' : '$12/month' }`}
            </button>

            <div className="flex items-center gap-4 mt-4">
              <div className="flex-1 h-px bg-gray-100" />
              <p className="text-[10px] text-gray-400 shrink-0">{native ? 'Secure checkout via Google Play' : 'Secure checkout via Paddle'}</p>
              <div className="flex-1 h-px bg-gray-100" />
            </div>

            <p className="text-center text-[10px] text-gray-400 mt-3 leading-relaxed">
              {native ? 'Automatically renews until cancelled. Manage or cancel in Google Play before renewal.' : 'Automatically renews until cancelled. Manage or cancel through Paddle before renewal.'}
            </p>
          </div>
        </div>

        {!checkoutReady && <div className="text-center mt-4">
          <p className="text-xs text-gray-500">Choose an available plan or restore a purchase. You can always access your account.</p>
          <Link href="/account" className="inline-block mt-3 text-sm font-semibold text-primary underline">Go to your account</Link>
        </div>}
        {checkoutReady && <Link href="/account" className="pro-secondary-link block text-center mt-5">Not now · Go to your account</Link>}
        {notice && <p role="status" className="text-center text-xs text-gray-500 mt-4">{notice}</p>}
        {native && <button type="button" onClick={() => void restorePurchases()} disabled={loading} className="block mx-auto mt-3 text-xs font-semibold underline" style={{ color: 'var(--color-primary)' }}>Restore purchases</button>}

        {/* Trust footer */}
        <p className="text-center text-[10px] text-gray-400 mt-6 leading-relaxed">
          By subscribing you agree to our{' '}
          <Link href="/terms" className="underline" style={{ color: 'var(--color-primary)' }}>Terms</Link>
          {' '}and{' '}
          <Link href="/privacy" className="underline" style={{ color: 'var(--color-primary)' }}>Privacy Policy</Link>.
        </p>
      </div>
      {showNavigation && <BottomNav activePath={activePath} />}
    </div>
  )
}
