import Link from 'next/link'

const glassCard = {
  background: 'var(--bg-card)',  border: '1px solid var(--bg-card-border)',
  boxShadow: 'none',
  borderRadius: 12,
} as const

const LAST_UPDATED = 'December 16, 2026'

export default function PrivacyPage() {
  return (
    <div
      className="min-h-screen"
      style={{ background: 'var(--bg-page)' }}
    >
      {/* Nav */}
      <nav className="flex items-center justify-between px-6 py-4 max-w-3xl mx-auto">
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
        <Link href="/terms" className="text-sm font-semibold" style={{ color: '#059669' }}>
          Terms of Service
        </Link>
      </nav>

      <div className="px-4 pb-24 max-w-3xl mx-auto">

        {/* Header */}
        <div className="pt-8 pb-10">
          <p className="text-[10px] text-primary font-bold uppercase tracking-widest mb-3">Legal</p>
          <h1 className="font-serif text-4xl text-gray-900 mb-4 leading-tight">Privacy Policy</h1>
          <p className="text-sm text-gray-400">Last updated: {LAST_UPDATED}</p>
        </div>

        {/* Medical disclaimer banner */}
        <div
          className="flex gap-3 rounded-2xl px-5 py-4 mb-8"
          style={{ background: 'rgba(251,191,36,0.08)', border: '1px solid rgba(251,191,36,0.25)' }}
        >
          <svg className="w-5 h-5 text-amber-500 shrink-0 mt-0.5" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}>
            <path strokeLinecap="round" strokeLinejoin="round" d="M12 9v2m0 4h.01M10.29 3.86L1.82 18a2 2 0 001.71 3h16.94a2 2 0 001.71-3L13.71 3.86a2 2 0 00-3.42 0z" />
          </svg>
          <div>
            <p className="text-sm font-semibold text-amber-700 mb-1">Medical Disclaimer</p>
            <p className="text-xs text-amber-600 leading-relaxed">
              HairMap is a personal health tracking tool, not a medical device. Content, AI analysis, and educational articles are for informational purposes only and do not constitute medical advice, diagnosis, or treatment. Always consult a qualified dermatologist or licensed healthcare professional before starting, stopping, or changing any treatment protocol.
            </p>
          </div>
        </div>

        {/* Content */}
        <div style={{ ...glassCard, padding: '32px 28px' }} className="space-y-10">

          <Section title="1. Who we are">
            <p>HairMap (&quot;we,&quot; &quot;us,&quot; or &quot;our&quot;) is a personal hair health tracking application operated by its founder. HairMap is available on the web and as an Android app that connects to our hosted service.</p>
            <p>For privacy questions, contact us at: <a href="mailto:hairmap.support@gmail.com" className="text-primary underline">hairmap.support@gmail.com</a></p>
          </Section>

          <Section title="2. What data we collect">
            <p>We collect only what is necessary to provide the service:</p>
            <ul className="list-disc pl-5 space-y-2">
              <li><strong>Account information:</strong> Email address and authentication credentials when you create an account.</li>
              <li><strong>Profile data:</strong> Norwood stage, treatment start date, and other hair health information you choose to provide. Optional onboarding answers include tracking goals, existing tracking habits, photo cadence, reminder preferences, check-in time and app priorities. These preferences do not enable reminders or generate a diagnosis.</li>
              <li><strong>On-device collage drafts:</strong> The optional pre-purchase collage tool processes selected photos on your device. It stores the prepared collage and date/angle calculations in browser storage under your HairMap account on that device, or as a separate visitor preview before sign-in, rather than uploading them to HairMap or an AI provider. A visitor preview is attached to an account only after you confirm it. Drafts expire after seven days and are removed when next checked, or when you choose Remove saved draft. Photos separately saved in the progress tracker use the cloud storage described below.</li>
              <li><strong>Progress photos:</strong> Images you upload for tracking, optional dates taken, lighting/camera/hair conditions and photo notes you enter. File paths use account and image identifiers. These identifiers link photos to your account and are not anonymous.</li>
              <li><strong>Treatment logs:</strong> Records of when you log your treatments, including timestamps.</li>
              <li><strong>Operational data:</strong> Requests and errors processed by our hosting and service providers to operate and troubleshoot the app.</li>
              <li><strong>Payment information:</strong> Web payments are processed by Paddle and Android subscriptions by Google Play. HairMap does not receive or store your full card details.</li>
            </ul>
          </Section>

          <Section title="3. How we use your data">
            <ul className="list-disc pl-5 space-y-2">
              <li>To provide, maintain, and improve HairMap&apos;s features.</li>
              <li>To generate AI hair analysis when you explicitly request it.</li>
              <li>To send account-related notifications (streak reminders, important updates).</li>
              <li>To process payments and manage your subscription.</li>
              <li>To respond to your support requests.</li>
            </ul>
            <p>We do not sell your personal data. We do not use your health data to train AI models. When you choose an AI feature, the information needed for that request is sent to OpenRouter for processing, as described below.</p>
          </Section>

          <Section title="4. AI analysis">
            <p>When you request a progress summary, up to six selected progress photos, their dates and angle labels, and counts of saved photos and routine log entries are sent from our server to OpenRouter. The summary describes your tracking record and photo framing, lighting, or angle comparability; it does not assess hair loss or treatment results. When you use the AI coach, your message and recent conversation history are sent to OpenRouter. The coach does not automatically receive your profile, treatment names, or photo history.</p>
            <p>AI analysis results are stored in your account so you can reference them later. You can delete your account and associated active service data from Account settings. See our <Link href="/delete-account" className="text-primary underline">account deletion page</Link> for the web instructions.</p>
            <p><strong>Important:</strong> AI analysis is not a medical diagnosis. Results are for informational purposes only.</p>
          </Section>

          <Section title="5. Photos and health data">
            <p>Your progress photos are linked to your HairMap account. The app requests time-limited links to display stored photos. Anyone who possesses a valid photo link may be able to open it while it remains valid, so do not share those links.</p>
            <p>When you request an AI photo analysis, selected photos are also sent for processing as described in section 4. The app does not automatically share your progress photos with a clinician.</p>
            <p>You can remove a displayed photo by opening its preview on the Photos page and choosing “Remove this photo.” Contact support if you need help removing another photo. Account deletion removes stored progress photos from the active service.</p>
            <p>We store reminder dispatch identifiers and outcome records to prevent duplicate reminders. These records are removed with your account. Provider delivery records may have separate retention periods.</p>
          </Section>

          <Section title="6. Data retention">
            <p>We retain your data for as long as your account is active. If you delete your account:</p>
            <ul className="list-disc pl-5 space-y-2">
              <li>Successful account deletion removes your stored photos and associated account records from the active HairMap service.</li>
              <li>Service-provider backups and operational logs may have separate retention periods. Contact support for information about a specific deletion request.</li>
              <li>Google Play and Paddle maintain payment records under their own retention policies. Deleting HairMap does not cancel a subscription with either provider.</li>
            </ul>
          </Section>

          <Section title="7. Third-party services">
            <p>We use the following third-party services:</p>
            <ul className="list-disc pl-5 space-y-2">
              <li><strong>Supabase:</strong> Database, authentication, and photo storage. <a href="https://supabase.com/privacy" target="_blank" rel="noopener noreferrer" className="text-primary underline">Supabase Privacy Policy</a></li>
              <li><strong>Vercel:</strong> Hosting and serverless functions. <a href="https://vercel.com/legal/privacy-policy" target="_blank" rel="noopener noreferrer" className="text-primary underline">Vercel Privacy Policy</a></li>
              <li><strong>Paddle and Google Play:</strong> Payment processing for web and Android subscriptions respectively. We do not receive your full card details.</li>
              <li><strong>OpenRouter:</strong> AI model access for hair analysis and coaching. Information you submit for an AI request is sent to OpenRouter for processing and is subject to its current data handling terms. <a href="https://openrouter.ai/privacy" target="_blank" rel="noopener noreferrer" className="text-primary underline">OpenRouter Privacy Policy</a></li>
              <li><strong>Resend and Upstash:</strong> Email reminder delivery and scheduled reminder processing. Email reminders may include the treatment name you chose to track.</li>
            </ul>
          </Section>

          <Section title="8. Your rights">
            <p>You have the right to:</p>
            <ul className="list-disc pl-5 space-y-2">
              <li><strong>Access:</strong> Request a copy of all personal data we hold about you.</li>
              <li><strong>Correction:</strong> Ask us to correct inaccurate data.</li>
              <li><strong>Deletion:</strong> Request deletion of your account and all associated data.</li>
              <li><strong>Data copy:</strong> Contact support to request a copy of your account information.</li>
              <li><strong>Opt-out:</strong> Unsubscribe from non-essential communications at any time.</li>
            </ul>
            <p>To request account deletion, use <Link href="/delete-account" className="text-primary underline">hair-map.vercel.app/delete-account</Link>. You can also contact us at <a href="mailto:hairmap.support@gmail.com" className="text-primary underline">hairmap.support@gmail.com</a>.</p>
          </Section>

          <Section title="9. Cookies and tracking">
            <p>We use minimal cookies necessary for authentication and session management. We do not use advertising cookies or cross-site tracking.</p>
            <p>We also save your selected appearance on your device so it can be restored when you return.</p>
          </Section>

          <Section title="10. Children's privacy">
            <p>HairMap is not intended for use by individuals under the age of 18. We do not knowingly collect personal data from children. If you believe a child has created an account, contact us and we will delete it promptly.</p>
          </Section>

          <Section title="11. Changes to this policy">
            <p>We may update this privacy policy from time to time. When we do, we will update the &quot;Last updated&quot; date at the top of this page and notify you via email if the changes are material.</p>
            <p>Your continued use of HairMap after changes become effective constitutes your acceptance of the updated policy.</p>
          </Section>

          <Section title="12. Contact">
            <p>Questions or concerns about your privacy? We&apos;re here to help.</p>
            <p>Email: <a href="mailto:hairmap.support@gmail.com" className="text-primary underline">hairmap.support@gmail.com</a></p>
            <p>We aim to respond to all privacy requests within 5 business days.</p>
          </Section>

        </div>

        {/* Footer links */}
        <div className="flex gap-4 justify-center mt-10">
          <Link href="/terms" className="text-sm text-gray-400 hover:text-gray-600 transition-colors">Terms of Service</Link>
          <span className="text-gray-200">·</span>
          <Link href="/delete-account" className="text-sm text-gray-400 hover:text-gray-600 transition-colors">Delete account</Link>
          <span className="text-gray-200">·</span>
          <Link href="/" className="text-sm text-gray-400 hover:text-gray-600 transition-colors">Back to HairMap</Link>
        </div>

      </div>
    </div>
  )
}

function Section({ title, children }: { title: string; children: React.ReactNode }) {
  return (
    <div className="space-y-4">
      <h2 className="font-serif text-xl text-gray-900">{title}</h2>
      <div className="space-y-3 text-sm text-gray-600 leading-relaxed">
        {children}
      </div>
    </div>
  )
}
