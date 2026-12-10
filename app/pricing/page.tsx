'use client'
import Link from 'next/link'
import { useState } from 'react'
import { useEffect } from 'react'
import { isNativeApp, playBilling, type PlayProduct } from '@/lib/billing/native'

const glassCard = {
  background: 'var(--bg-card)',
  border: '1px solid var(--bg-card-border)',
  boxShadow: 'none',
  borderRadius: 12,
} as const

const FREE_FEATURES = [
  'Track up to 10 progress photos',
  'Basic treatment logging',
  'Today’s basic streak on Home',
  'One active routine and reminders',
  'Access to your saved records and account settings',
]

const PRO_FEATURES = [
  'Unlimited progress photos',
  'Optional AI summaries of your tracking records',
  'Full article library',
  'Advanced streak & adherence analytics',
  'Multiple routines and tracking reminders',
  'Side-by-side photo comparisons',
]

const FAQ = [
  {
    q: 'Can I cancel anytime?',
    a: 'Manage Android subscriptions in Google Play and web subscriptions through Paddle. Cancelling renewal keeps access until the end of the paid billing period.',
  },
  {
    q: 'Is there a free trial?',
    a: 'The Free plan lets you try HairMap with no credit card required. You can upgrade to Pro whenever you\'re ready.',
  },
  {
    q: 'What does the AI analysis do?',
    a: 'When you request an analysis, selected progress photos and tracking information are sent to OpenRouter for informational insights. Pro photo analysis is available once every 30 days; results are not a diagnosis.',
  },
  {
    q: 'Is my data private?',
    a: 'Your records are linked to your account. Requested AI features send selected photos, messages, and relevant tracking context to OpenRouter. You can delete your account in Settings or contact support about your data.',
  },
  {
    q: 'What payment methods do you accept?',
    a: 'Android subscriptions are securely processed by Google Play. Available payment options are shown at checkout.',
  },
  {
    q: 'Do you offer refunds?',
    a: 'Google Play purchases follow Google Play’s refund process. For web purchases, contact support about the web refund terms.',
  },
]

export default function PricingPage() {
  const [annual, setAnnual] = useState(false)
  const [openFaq, setOpenFaq] = useState<number | null>(null)
  const [native, setNative] = useState(false)
  const [playProducts, setPlayProducts] = useState<PlayProduct[]>([])

  useEffect(() => {
    if (!isNativeApp()) return
    setNative(true)
    void playBilling.queryProducts().then(result => setPlayProducts(result.products)).catch(() => {})
  }, [])

  const proMonthly = 12
  const proAnnual = 99
  const proAnnualPerMonth = (proAnnual / 12).toFixed(2)
  const savings = Math.round(100 - (proAnnual / (proMonthly * 12)) * 100)
  const playMonthly = playProducts.find(product => product.productId === 'hairmap_pro_monthly')?.price
  const playAnnual = playProducts.find(product => product.productId === 'hairmap_pro_yearly')?.price

  return (
    <div
      className="min-h-screen"
      style={{ background: 'var(--bg-page)' }}
    >
      {/* Nav */}
      <nav className="flex items-center justify-between px-6 py-4 max-w-5xl mx-auto">
        <Link href="/" className="flex items-center gap-2">
          <div
            className="w-8 h-8 rounded-xl flex items-center justify-center"
            style={{ background: 'var(--brand-gradient)' }}
          >
            <svg width="16" height="16" viewBox="0 0 16 16" fill="none">
              <circle cx="8" cy="8" r="3" fill="white" />
              <circle cx="8" cy="8" r="6" stroke="white" strokeWidth="1.2" fill="none" opacity="0.5" />
            </svg>
          </div>
          <span className="font-serif text-gray-900 font-semibold">HairMap</span>
        </Link>
        <Link
          href="/login"
          className="text-sm font-semibold px-4 py-2 rounded-xl transition-opacity active:opacity-70"
          style={{ color: 'var(--color-primary)' }}
        >
          Sign in
        </Link>
      </nav>

      <div className="px-4 pb-24 max-w-5xl mx-auto">

        {/* Hero */}
        <div className="text-center pt-10 pb-12">
          <p className="text-[10px] text-primary font-bold uppercase tracking-widest mb-3">Pricing</p>
          <h1 className="font-serif text-4xl text-gray-900 mb-4 leading-tight">
            Simple, honest pricing
          </h1>
          <p className="text-gray-500 text-base max-w-sm mx-auto leading-relaxed">
            Start free. Upgrade when you&apos;re ready to go deeper.
          </p>
        </div>

        {/* Annual toggle */}
        <div className="flex items-center justify-center gap-3 mb-10">
          <span className={`text-sm font-semibold ${!annual ? 'text-gray-900' : 'text-gray-400'}`}>Monthly</span>
          <button
            onClick={() => setAnnual(a => !a)}
            className="relative w-12 h-6 rounded-full transition-colors duration-200"
            style={{ background: annual ? 'var(--brand-gradient)' : 'rgba(229,231,235,0.8)' }}
          >
            <span
              className="absolute top-1 w-4 h-4 rounded-full bg-white shadow transition-transform duration-200"
              style={{ left: annual ? '28px' : '4px' }}
            />
          </button>
          <span className={`text-sm font-semibold ${annual ? 'text-gray-900' : 'text-gray-400'}`}>
            Annual
            {!native && <span
              className="ml-2 text-[10px] font-bold px-1.5 py-0.5 rounded-full"
              style={{ background: 'rgba(16,185,129,0.12)', color: 'var(--color-primary)' }}
            >
              Save {savings}%
            </span>}
          </span>
        </div>

        {/* Pricing cards */}
        <div className="grid md:grid-cols-2 gap-5 mb-16">

          {/* Free */}
          <div style={{ ...glassCard, padding: '28px 24px' }}>
            <p className="text-[10px] text-gray-400 uppercase tracking-widest font-bold mb-4">Free</p>
            <div className="flex items-end gap-1 mb-1">
              <span className="font-serif text-4xl text-gray-900">$0</span>
            </div>
            <p className="text-xs text-gray-400 mb-8">Forever free — no credit card</p>

            <Link
              href="/login"
              className="block w-full py-3.5 rounded-2xl text-sm font-semibold text-center mb-8 transition-opacity active:opacity-70"
              style={{ background: 'rgba(229,231,235,0.6)', color: '#4b5563' }}
            >
              Get started free
            </Link>

            <ul className="space-y-3">
              {FREE_FEATURES.map(f => (
                <li key={f} className="flex items-start gap-2.5">
                  <div
                    className="w-4 h-4 rounded-full flex items-center justify-center shrink-0 mt-0.5"
                    style={{ background: 'rgba(16,185,129,0.10)' }}
                  >
                    <svg width="8" height="8" viewBox="0 0 8 8" fill="none">
                      <path d="M1.5 4l1.5 1.5L6.5 2" stroke="#10b981" strokeWidth="1.2" strokeLinecap="round" strokeLinejoin="round" />
                    </svg>
                  </div>
                  <span className="text-sm text-gray-600 leading-snug">{f}</span>
                </li>
              ))}
            </ul>
          </div>

          {/* Pro */}
          <div
            className="relative"
            style={{
              ...glassCard,
              padding: '28px 24px',
              border: '1.5px solid rgba(16,185,129,0.30)',
              boxShadow: 'none',
            }}
          >
            {/* Popular badge */}
            <div
              className="absolute -top-3 left-1/2 -translate-x-1/2 px-3 py-1 rounded-full text-[10px] font-bold text-white"
              style={{ background: 'var(--brand-gradient)' }}
            >
              Most popular
            </div>

            <p className="text-[10px] text-primary font-bold uppercase tracking-widest mb-4">Pro</p>
            <div className="flex items-end gap-1 mb-1">
              <span className="font-serif text-4xl text-gray-900">
                {native ? (annual ? playAnnual ?? 'See price' : playMonthly ?? 'See price') : annual ? `$${proAnnualPerMonth}` : `$${proMonthly}`}
              </span>
              <span className="text-sm text-gray-400 mb-1">{native ? (annual ? '/year' : '/month') : '/mo'}</span>
            </div>
            <p className="text-xs text-gray-400 mb-8">
              {native ? 'Subscription price and renewal terms are confirmed by Google Play.' : annual ? `Billed annually ($${proAnnual}/yr)` : 'Billed monthly · or $99/yr'}
            </p>

            <Link
              href="/upgrade"
              className="block w-full py-3.5 rounded-2xl text-sm font-semibold text-center text-white mb-8 transition-opacity active:opacity-80"
              style={{
                background: 'var(--brand-gradient)',
                boxShadow: 'none',
              }}
            >
              Upgrade to Pro
            </Link>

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
                  <span className="text-sm text-gray-700 leading-snug font-medium">{f}</span>
                </li>
              ))}
            </ul>
          </div>


        </div>

        {/* Feature comparison table */}
        <div className="mb-16" style={{ ...glassCard, padding: 0, overflow: 'hidden' }}>
          <div className="px-6 py-4" style={{ borderBottom: '1px solid rgba(229,231,235,0.5)' }}>
            <p className="text-xs font-bold text-gray-500 uppercase tracking-widest">Full feature comparison</p>
          </div>
          <div className="overflow-x-auto">
            <table className="w-full">
              <thead>
                <tr style={{ borderBottom: '1px solid rgba(229,231,235,0.4)' }}>
                  <th className="text-left px-6 py-3 text-xs text-gray-400 font-semibold w-1/2">Feature</th>
                  <th className="text-center px-4 py-3 text-xs text-gray-400 font-semibold">Free</th>
                  <th className="text-center px-4 py-3 text-xs font-bold" style={{ color: 'var(--color-primary)' }}>Pro</th>
                </tr>
              </thead>
              <tbody>
                {[
                  ['Progress photos', '10', 'Unlimited', 'Unlimited'],
                  ['Treatment logging', '✓', '✓', '✓'],
                  ['Detailed streak statistics', '—', '✓'],
                  ['Optional AI record summaries', '—', '✓'],
                  ['Guide library', '—', '✓'],
                  ['Photo comparisons', '—', '✓'],
                ].map(([feature, free, pro], i) => (
                  <tr
                    key={feature}
                    style={{ borderBottom: i < 9 ? '1px solid rgba(229,231,235,0.3)' : undefined }}
                  >
                    <td className="px-6 py-3.5 text-sm text-gray-700">{feature}</td>
                    <td className="px-4 py-3.5 text-center text-sm text-gray-400">{free}</td>
                    <td className="px-4 py-3.5 text-center text-sm font-semibold" style={{ color: 'var(--color-primary)' }}>{pro}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>

        {/* FAQ */}
        <div className="mb-16">
          <p className="text-[10px] text-gray-400 uppercase tracking-widest font-bold text-center mb-6">
            Common questions
          </p>
          <div className="space-y-2">
            {FAQ.map((item, i) => (
              <div
                key={i}
                style={{ ...glassCard, padding: 0, borderRadius: 10 }}
                className="overflow-hidden"
              >
                <button
                  className="w-full text-left px-5 py-4 flex items-center justify-between gap-4"
                  onClick={() => setOpenFaq(openFaq === i ? null : i)}
                >
                  <span className="text-sm font-semibold text-gray-800">{item.q}</span>
                  <svg
                    width="16" height="16" viewBox="0 0 16 16" fill="none"
                    className="shrink-0 transition-transform duration-200"
                    style={{ transform: openFaq === i ? 'rotate(180deg)' : undefined }}
                  >
                    <path d="M4 6l4 4 4-4" stroke="#9ca3af" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round" />
                  </svg>
                </button>
                {openFaq === i && (
                  <div className="px-5 pb-4">
                    <p className="text-sm text-gray-500 leading-relaxed">{item.a}</p>
                  </div>
                )}
              </div>
            ))}
          </div>
        </div>

        {/* CTA */}
        <div
          className="rounded-3xl text-center px-8 py-12"
          style={{
            background: 'linear-gradient(135deg, rgba(5,150,105,0.06) 0%, rgba(16,185,129,0.10) 100%)',
            border: '1px solid rgba(16,185,129,0.15)',
          }}
        >
          <p className="font-serif text-2xl text-gray-900 mb-3">
            Start tracking today
          </p>
          <p className="text-sm text-gray-500 mb-8 max-w-xs mx-auto leading-relaxed">
            Keep your hair-care routine and photo history in one place.
          </p>
          <div className="flex flex-col sm:flex-row gap-3 justify-center">
            <Link
              href="/login"
              className="px-8 py-3.5 rounded-2xl text-sm font-semibold text-white"
              style={{
                background: 'var(--brand-gradient)',
                boxShadow: 'none',
              }}
            >
              Get started free
            </Link>
            <Link
              href="/clinic"
              className="px-8 py-3.5 rounded-2xl text-sm font-semibold"
              style={{
                background: 'var(--bg-card)',
                color: 'var(--color-primary)',
                border: '1px solid rgba(16,185,129,0.20)',
              }}
            >
              For clinics →
            </Link>
          </div>
        </div>

      </div>
    </div>
  )
}
