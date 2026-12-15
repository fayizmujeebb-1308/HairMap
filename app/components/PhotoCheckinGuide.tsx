import Link from 'next/link'
import type { PhotoOverview } from '@/lib/photo-overview'
import { photoCheckin } from '@/lib/photo-checkin'

export default function PhotoCheckinGuide({ photos, cadence, today, timezone }: { photos: PhotoOverview[]; cadence: string | null; today: string; timezone: string }) {
  const guide = photoCheckin(photos, cadence, today, timezone)
  const next = guide.missing[0] ?? guide.due[0]
  const undated = guide.angles.some(angle => !angle.missing && (!angle.latest || angle.latest > today))
  return <section className="rounded-xl p-5 space-y-4" style={{ background: 'var(--bg-card)', border: '1px solid var(--bg-card-border)' }} aria-labelledby="photo-checkin-title">
    <div><p className="text-xs font-semibold text-primary">YOUR NEXT CHECK-IN</p><h2 id="photo-checkin-title" className="text-lg font-semibold mt-2" style={{ color: 'var(--text-primary)' }}>{next ? `${next.missing ? 'Start with' : 'Revisit'} your ${next.angle} photo` : 'Build a record you can compare'}</h2></div>
    <p className="text-sm leading-relaxed" style={{ color: 'var(--text-secondary)' }}>{guide.missing.length ? `${guide.missing.length} of six angles still need a baseline. Start with one; you can add the others when convenient.` : guide.due.length ? `${guide.due.length} angles are due under your chosen photo schedule. This is a tracking reminder, not a treatment recommendation.` : undated ? 'Some saved records have missing or unexpected dates, so their next check-in cannot be calculated. Review those angles before comparing.' : cadence ? 'Your saved angles are up to date for your chosen schedule. There is no need to take another photo today.' : 'Choose a photo frequency in your preferences, or return when you want to add a new record.'}</p>
    <p className="text-sm" style={{ color: 'var(--text-secondary)' }}><strong style={{ color: 'var(--text-primary)' }}>{guide.comparable.length}/6 angles</strong> have records on different dates. Dates describe when photos were saved; matching dates and angles alone cannot confirm matching lighting or framing.</p>
    <details className="text-sm"><summary className="cursor-pointer min-h-[44px] flex items-center font-semibold text-primary">Make the next photo easier to compare</summary><ul className="list-disc pl-5 space-y-2 mt-2 leading-relaxed" style={{ color: 'var(--text-secondary)' }}><li>Use the same camera, distance, angle and lighting.</li><li>Keep hair similarly dry and styled; note haircuts or product changes.</li><li>Compare the same region on different dates. A photo difference alone does not establish growth or treatment effect.</li></ul></details>
    <div className="flex flex-wrap gap-x-5 gap-y-2"><Link href="/photos#photo-grid" className="text-sm font-semibold text-primary min-h-[44px] inline-flex items-center">{next ? 'Open photo angles →' : 'Review my photos →'}</Link><Link href="/account/preferences" className="text-sm underline min-h-[44px] inline-flex items-center" style={{ color: 'var(--text-secondary)' }}>Change frequency</Link></div>
  </section>
}
