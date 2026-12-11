export default function AppLoading() {
  return <main className="min-h-screen flex items-center justify-center px-5" role="status" aria-busy="true"
    style={{ background: 'var(--bg-page)', color: 'var(--text-secondary)' }}>
    <p className="text-sm">Opening HairMap…</p>
  </main>
}
