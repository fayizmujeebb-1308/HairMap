import Link from 'next/link'
import { createClient, getRequestUser } from '@/lib/supabase/server'
import { redirect } from 'next/navigation'
import PlanActions from '@/app/components/PlanActions'

const FEATURES = ['Routine logging and reminders', 'Progress photos and side-by-side comparisons', 'Detailed streaks and tracking statistics', 'Full guide library', 'Optional AI assistant and tracking summaries']
export default async function MyPlanPage() {
  const client = await createClient()
  const {data:{user}} = await getRequestUser()
  if (!user) redirect('/login')
  const {data:p,error} = await client.from('profiles').select('subscription_status, complimentary_pro, google_play_subscription_status, google_play_product_id, google_play_expiry, paddle_subscription_status, paddle_customer_id').eq('user_id',user.id).single()
  if(error || !p) throw new Error('Your plan could not be loaded. Please try again.')
  const pro = ['pro','trialing'].includes(p.subscription_status)
  const paidPlay = p.google_play_subscription_status === 'active'
  const paidWeb = ['pro','active','trialing'].includes(p.paddle_subscription_status)
  const period = p.google_play_product_id?.endsWith('_weekly') ? 'Weekly' : p.google_play_product_id?.endsWith('_yearly') ? 'Annual' : p.google_play_product_id?.endsWith('_monthly') ? 'Monthly' : null
  return <div className="space-y-5 pb-5">
    <Link href="/account" className="pro-secondary-link text-left">← You</Link>
    <header><p className="pro-label">MEMBERSHIP</p><h1 className="mt-2 text-3xl font-semibold tracking-tight">My Plan</h1></header>
    <section className="pro-feature-gate !m-0 !max-w-none">
      <div className="flex justify-between items-center"><h2 className="text-xl font-semibold">{pro ? 'HairMap Pro' : 'No active plan'}</h2><span className="pro-label">{pro ? 'ACTIVE' : 'NOT SUBSCRIBED'}</span></div>
      <p className="pro-gate-description">{p.complimentary_pro ? 'Complimentary Pro access. No charge and no automatic renewal for this grant.' : paidPlay ? `${period || 'Pro'} subscription through Google Play.` : paidWeb ? 'Subscription through Paddle on the web.' : pro ? 'Pro access is active on your account.' : 'A subscription is required to use HairMap’s tracking features. Your account settings remain available.'}</p>
      {paidPlay && p.google_play_expiry && <p className="text-xs mt-3" style={{color:'var(--text-secondary)'}}>Current paid period ends {new Date(p.google_play_expiry).toLocaleDateString('en-US',{year:'numeric',month:'short',day:'numeric',timeZone:'UTC'})}. Renewal details are shown in Google Play.</p>}
      <h3 className="font-semibold text-sm mt-6">{pro ? 'Your features' : 'Included with Pro'}</h3>
      <ul className="pro-gate-benefits">{FEATURES.map(f=><li key={f}>{f}</li>)}</ul>
      {!pro && <Link href="/upgrade" className="pro-primary-button">Choose a plan</Link>}
      <Link href={pro?'/result':'/prepare'} className="pro-secondary-link">{pro?'Open this device’s prepared collage':'Prepare a collage before subscribing'}</Link>
      <PlanActions hasWebSubscription={Boolean(p.paddle_customer_id)} complimentary={Boolean(p.complimentary_pro)} />
    </section>
    <p className="text-xs leading-relaxed" style={{color:'var(--text-secondary)'}}>Purchases are linked to your HairMap account. Cancelling renewal keeps access until the paid period ends. Deleting HairMap does not cancel a paid subscription.</p>
    <Link href="/onboarding" className="pro-secondary-link">Review your onboarding preferences</Link>
  </div>
}
