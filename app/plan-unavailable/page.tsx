import Link from 'next/link'
export default function PlanUnavailable() {
  return <main className="health-app min-h-screen p-6 grid place-items-center" style={{background:'var(--bg-page)'}}><section className="max-w-sm space-y-5"><h1 className="text-2xl font-semibold">We couldn’t check your plan</h1><p style={{color:'var(--text-secondary)'}}>Please try again in a moment. Your subscription and saved records have not changed.</p><Link href="/account/plan" className="pro-primary-button">Open My Plan</Link></section></main>
}
