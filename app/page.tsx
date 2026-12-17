import Link from 'next/link'
import { createClient } from '@/lib/supabase/server'
import { redirect } from 'next/navigation'

export default async function WelcomePage() {
  let signedIn = false
  // Public marketing/preview entry remains usable when optional session lookup
  // is unavailable. Private pages still verify identity and plan themselves.
  try {
    const supabase = await createClient()
    const { data: { user }, error } = await supabase.auth.getUser()
    signedIn = !error && !!user
  } catch { /* Render the public entry; never infer access from a failed lookup. */ }

  // The dashboard middleware checks onboarding and plan access. Avoid repeating
  // its profile lookup on this entry route before the redirect.
  if (signedIn) redirect('/dashboard')

  return (
    <main className="min-h-screen bg-white flex flex-col">
      {/* Header */}
      <header className="px-6 py-5 flex items-center justify-between border-b border-gray-100" style={{ borderWidth: '0.5px' }}>
        <div className="flex items-center gap-2">
          <div className="w-8 h-8 rounded-xl flex items-center justify-center " style={{ background: '#3a9d7f' }}>
            <svg width="22" height="22" viewBox="0 0 100 100" fill="none" xmlns="http://www.w3.org/2000/svg">
              <rect x="18" y="12" width="14" height="76" rx="7" fill="white"/>
              <rect x="68" y="12" width="14" height="76" rx="7" fill="white"/>
              <path d="M32 48 C45 48 55 58 68 48" stroke="white" strokeWidth="3.5" strokeLinecap="round" fill="none"/>
            </svg>
          </div>
          <span className="font-semibold text-gray-900 text-lg">HairMap</span>
        </div>
        <Link
          href="/login"
          className="text-sm text-gray-600 hover:text-gray-900 transition-colors"
        >
          Sign in
        </Link>
      </header>

      {/* Hero */}
      <section className="flex-1 flex flex-col items-center justify-center px-6 py-20 text-center">
        <div className="inline-flex items-center gap-2 bg-primary-light text-primary text-xs font-medium px-3 py-1.5 rounded-full mb-8">
          <span className="w-1.5 h-1.5 rounded-full bg-primary"></span>
          Personal hair-care tracking
        </div>

        <h1 className="font-serif text-4xl sm:text-5xl md:text-6xl text-gray-900 leading-tight mb-6 max-w-3xl">
          Your hair journey,<br/>with context.
        </h1>

        <p className="text-gray-500 text-lg sm:text-xl max-w-xl mb-10 leading-relaxed">
          Know what to record next. Compare your own photos. Keep your routine and journal together, without the camera-roll guesswork.
        </p>

        <div className="flex flex-col sm:flex-row gap-3 w-full max-w-sm">
          <Link
            href="/signup"
            className="flex-1 bg-primary hover:bg-primary-dark text-white font-medium py-3 px-6 rounded-lg transition-colors text-center text-sm"
          >
            Create account
          </Link>
          <Link
            href="/try"
            className="flex-1 bg-white hover:bg-gray-50 text-gray-900 font-medium py-3 px-6 rounded-lg transition-colors text-center text-sm border border-gray-200"
            style={{ borderWidth: '0.5px' }}
          >
            Preview the photo journal
          </Link>
        </div>
        <p className="mt-3 max-w-sm text-sm text-gray-500">Optional preview: make a dated collage on this device before creating an account.</p>
      </section>

      <section className="px-6 py-14 border-t border-gray-100" aria-labelledby="how-hairmap-works">
        <div className="max-w-4xl mx-auto"><p className="text-sm font-semibold text-primary">A clearer record, one check-in at a time</p><h2 id="how-hairmap-works" className="font-serif text-3xl text-gray-900 mt-3 mb-8">Built around your real journey.</h2><div className="grid sm:grid-cols-3 gap-5">{[
          ['01', 'Know your next step', 'Choose a photo frequency. HairMap points out missing baseline angles and check-ins due under your schedule.'],
          ['02', 'Compare your records', 'Browse older photos by angle and choose an earlier and later record. Keep lighting and framing consistent for useful comparisons.'],
          ['03', 'Keep something tangible', 'Prepare a dated collage and timeline from your own photos. With Pro, reveal and save it, or make an optional journal card to share.'],
        ].map(([number, title, text]) => <article key={number} className="rounded-xl border border-gray-200 p-6"><p className="text-sm text-primary font-semibold">{number}</p><h3 className="text-lg font-semibold text-gray-900 mt-4">{title}</h3><p className="text-sm text-gray-600 leading-relaxed mt-3">{text}</p></article>)}</div><p className="text-sm text-gray-500 leading-relaxed mt-6">HairMap is a personal tracking tool. Photo differences can reflect lighting, styling or camera position; they do not establish hair growth or treatment effect. Core tracking and exports require Pro. <Link href="/pricing" className="underline text-primary">See plans</Link>.</p></div>
      </section>

      {/* Stats */}
      <section className="px-6 py-12 border-t border-gray-100" style={{ borderWidth: '0.5px' }}>
        <div className="max-w-3xl mx-auto grid grid-cols-3 gap-8 text-center">
          <div>
            <p className="font-serif text-3xl text-gray-900">6</p>
            <p className="text-gray-500 text-sm mt-1">Photo angles tracked</p>
          </div>
          <div>
            <p className="font-serif text-2xl text-gray-900">Routine</p>
            <p className="text-gray-500 text-sm mt-1">Treatments and reminders</p>
          </div>
          <div>
            <p className="font-serif text-2xl text-gray-900">Progress</p>
            <p className="text-gray-500 text-sm mt-1">Photos over time</p>
          </div>
        </div>
      </section>

      {/* Footer */}
      <footer className="px-6 py-5 border-t border-gray-100 flex items-center justify-between text-xs text-gray-400" style={{ borderWidth: '0.5px' }}>
        <span>© 2026 HairMap</span>
        <div className="flex flex-wrap gap-4"><Link href="/refunds" className="hover:text-gray-600 transition-colors">Refunds</Link><a href="mailto:hairmap.support@gmail.com" className="hover:text-gray-600 transition-colors">Contact</a>
          <Link href="/privacy" className="hover:text-gray-600 transition-colors">Privacy</Link>
          <Link href="/terms" className="hover:text-gray-600 transition-colors">Terms</Link>
        </div>
      </footer>
    </main>
  )
}
