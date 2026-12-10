export default function Loading() {
  return <div role="status" aria-live="polite" className="py-6 space-y-4">
    <p className="text-sm" style={{ color: 'var(--text-secondary)' }}>Loading your records…</p>
    {[0, 1, 2].map(row => <div key={row} aria-hidden="true" className="h-20 rounded-xl"
      style={{ background: 'var(--bg-surface)' }} />)}
  </div>
}
