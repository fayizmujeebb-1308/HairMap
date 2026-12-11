export default function UpgradeLoading() {
  return (
    <main className="health-app min-h-screen px-5" style={{ background: 'var(--bg-body)', paddingTop: 'calc(env(safe-area-inset-top, 0px) + 2rem)' }}>
      <div className="max-w-lg mx-auto space-y-5" role="status" aria-live="polite" aria-busy="true">
        <p className="text-sm font-medium" style={{ color: 'var(--text-secondary)' }}>Loading your plans…</p>
        <div aria-hidden="true" className="space-y-4">
          <div className="h-9 w-48 rounded-lg" style={{ background: 'var(--bg-surface)' }} />
          <div className="h-28 rounded-xl" style={{ background: 'var(--bg-surface)' }} />
          <div className="h-24 rounded-xl" style={{ background: 'var(--bg-surface)' }} />
          <div className="h-24 rounded-xl" style={{ background: 'var(--bg-surface)' }} />
        </div>
      </div>
    </main>
  )
}
