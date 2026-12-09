import type { Metadata } from 'next'
import Link from 'next/link'

export const metadata: Metadata = {
  title: 'Delete your HairMap account',
  description: 'How to delete your HairMap account and associated data.',
  robots: { index: true, follow: true },
}

export default function DeleteAccountPage() {
  return (
    <main className="min-h-screen px-4 py-12" style={{ background: 'var(--bg-page)' }}>
      <article className="mx-auto max-w-2xl rounded-3xl p-6 sm:p-10" style={{ background: 'var(--bg-card)', border: '1px solid var(--bg-card-border)' }}>
        <Link href="/" className="text-sm font-semibold text-primary">HairMap</Link>
        <p className="mt-8 text-xs font-bold uppercase tracking-widest text-primary">Account and data</p>
        <h1 className="mt-2 font-serif text-3xl text-gray-900">Delete your HairMap account</h1>
        <p className="mt-4 text-sm leading-relaxed text-gray-600">
          You can request deletion of your HairMap account and associated data at any time.
        </p>

        <ol className="mt-6 list-decimal space-y-3 pl-5 text-sm leading-relaxed text-gray-700">
          <li>Sign in to HairMap.</li>
          <li>Open <Link href="/account" className="font-semibold text-primary underline">Account settings</Link>.</li>
          <li>Use the “Delete your account” form, confirm your account email, and type DELETE.</li>
        </ol>

        <p className="mt-6 text-sm leading-relaxed text-gray-600">
          Deletion removes your profile, treatment records, AI analysis history, reminders, push subscriptions, and stored progress photos from the active HairMap service. Some records may be retained where required by law, as described in our <Link href="/privacy" className="font-semibold text-primary underline">Privacy Policy</Link>.
        </p>

        <div className="mt-6 rounded-2xl bg-amber-50 p-4 text-sm leading-relaxed text-amber-900">
          Deleting a HairMap account does not cancel a paid subscription. Cancel web subscriptions through Paddle and Android subscriptions in Google Play before deleting your account.
        </div>

        <p className="mt-6 text-sm leading-relaxed text-gray-600">
          If you can’t sign in, email <a className="font-semibold text-primary underline" href="mailto:hairmap.support@gmail.com?subject=HairMap%20account%20deletion">HairMap support</a> from your account email and request account deletion. We may ask you to verify that you own the account before processing the request.
        </p>
      </article>
    </main>
  )
}
