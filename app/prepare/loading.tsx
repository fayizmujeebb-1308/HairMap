export default function PrepareLoading() {
  return <main className="max-w-md mx-auto px-5 py-12" aria-busy="true" role="status">
    <p className="text-sm" style={{ color: 'var(--text-secondary)' }}>Opening your photo workspace…</p>
  </main>
}
