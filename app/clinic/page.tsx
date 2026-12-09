import Link from 'next/link'

export default function ClinicPage() {
  return (
    <main className="min-h-screen px-6 py-10" style={{ background: 'var(--bg-page)', color: 'var(--text-primary)' }}>
      <div className="max-w-xl mx-auto">
        <Link href="/" className="text-lg font-semibold">HairMap</Link>
        <section className="mt-16 space-y-5">
          <p className="text-sm font-semibold text-primary">For clinics · In development</p>
          <h1 className="text-3xl font-semibold tracking-tight">A future workspace for your practice.</h1>
          <p className="leading-relaxed" style={{ color: 'var(--text-secondary)' }}>HairMap currently supports individual accounts. A clinic dashboard, patient invitations, shared records, and clinic subscriptions are not available yet.</p>
          <p className="leading-relaxed" style={{ color: 'var(--text-secondary)' }}>For now, patients can use their own account to record treatments and progress photos. The app does not automatically share records with a clinician.</p>
          <p className="text-sm leading-relaxed" style={{ color: 'var(--text-secondary)' }}>Clinic availability and any required data-handling agreements will be confirmed before launch.</p>
          <Link href="/pricing" className="inline-flex min-h-[48px] items-center text-primary font-semibold">View individual plans →</Link>
        </section>
      </div>
    </main>
  )
}
