import Link from 'next/link'
import Image from 'next/image'

export default function ProFeatureGate({ feature, description }: { feature: string; description: string }) {
  return <section className="pro-feature-gate" aria-labelledby="pro-feature-heading">
    <div className="pro-gate-topline"><Image src="/icons/icon-192x192.png" width={36} height={36} alt="" /><span className="pro-label">HAIRMAP PRO</span></div>
    <div className="pro-gate-preview" aria-hidden="true">
      <div className="pro-preview-bars">{[38, 55, 46, 72, 65, 88, 94].map((height, index) => <span key={index} style={{ height: `${height}%` }} />)}</div>
      <span className="pro-preview-lock"><svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8"><rect x="5" y="10" width="14" height="11" rx="3" /><path d="M8 10V7a4 4 0 018 0v3m-4 5v2" /></svg></span>
      <span className="pro-preview-caption">Included with Pro</span>
    </div>
    <h1 id="pro-feature-heading">{feature}</h1>
    <p className="pro-gate-description">{description}</p>
    <ul className="pro-gate-benefits"><li>Photo comparisons and detailed statistics</li><li>More routines, photos and tracking tools</li><li>Optional AI assistant and guide library</li></ul>
    <Link href="/upgrade" className="pro-primary-button">Explore HairMap Pro <span aria-hidden="true">↗</span></Link>
    <p className="pro-gate-footnote">Choose a plan and review the price before subscribing.</p>
    <Link href="/dashboard" className="pro-secondary-link">Continue with free tracking</Link>
  </section>
}
