import BottomNav from '@/app/components/BottomNav'
import { PlanProvider } from '@/app/components/PlanContext'
import { getPlanAccess } from '@/lib/billing/plan-access'
import PageTransition from '@/app/components/PageTransition'
import NativeLaunchHint from '@/app/components/NativeLaunchHint'

export default async function DashboardLayout({ children }: { children: React.ReactNode }) {
  const { isPro } = await getPlanAccess()
  return (
    <PlanProvider isPro={isPro}><div className="health-app min-h-screen" style={{ background: 'var(--bg-body)' }}>
      <NativeLaunchHint isPro={isPro} />
      <main
        className="max-w-lg mx-auto px-5 pb-nav"
        style={{
          paddingTop: 'calc(env(safe-area-inset-top, 0px) + 1.25rem)',
        }}
      >
        <PageTransition>{children}</PageTransition>
      </main>
      <BottomNav />
    </div></PlanProvider>
  )
}
