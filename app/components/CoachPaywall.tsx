import Link from 'next/link'

const TOPICS = [
  ['Progress photos', 'Keep lighting, angle and camera distance consistent.'],
  ['Routine reminders', 'Set reminders from the routine log and review your chosen schedule.'],
  ['Personal notes', 'Save dates and observations so they are easier to find later.'],
]

export default function CoachPaywall() {
  return <section className="space-y-5">
    <header><h2 className="text-lg font-semibold text-gray-900">Tracking assistant</h2><p className="text-sm text-gray-500 mt-2">Optional AI help with HairMap and your tracking records. Included with Pro.</p></header>
    <div className="divide-y" style={{borderColor:'var(--bg-card-border)'}}>{TOPICS.map(([title,description]) => <details key={title} className="py-4"><summary className="cursor-pointer text-sm font-medium text-gray-900">{title}</summary><p className="mt-2 text-sm leading-relaxed text-gray-500">{description}</p></details>)}</div>
    <Link href="/upgrade" className="inline-flex text-sm font-semibold text-primary underline underline-offset-4">View Pro features and pricing</Link>
    <p className="text-xs text-gray-500">AI sharing is optional. Review the privacy information before sending records.</p>
  </section>
}
