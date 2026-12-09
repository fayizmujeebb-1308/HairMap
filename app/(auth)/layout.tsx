import Link from 'next/link'

export default function AuthLayout({ children }: { children: React.ReactNode }) {
  return (
    <div className="health-app min-h-screen flex flex-col" style={{ background: 'var(--bg-page)' }}>

      <header className="relative z-10 px-6 py-5">
        <Link href="/" className="flex items-center gap-2.5 w-fit">
          <div style={{ width: 32, height: 32, borderRadius: 8, background: 'var(--brand-gradient)', display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
            <span style={{ color: 'white', fontWeight: 800, fontSize: 19, fontFamily: 'Arial, sans-serif', lineHeight: 1 }}>H</span>
          </div>
          <span className="font-semibold text-gray-900 text-lg">HairMap</span>
        </Link>
      </header>

      <main className="relative z-10 flex-1 flex items-center justify-center px-4 py-10">
        {children}
      </main>

      <footer className="relative z-10 px-6 py-4 text-center text-xs text-gray-400">
        <Link href="/privacy" className="hover:text-gray-600 mr-4 transition-colors">Privacy Policy</Link>
        <Link href="/terms" className="hover:text-gray-600 transition-colors">Terms of Service</Link>
      </footer>
    </div>
  )
}
