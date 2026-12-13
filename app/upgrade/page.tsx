import { getRequestUser, getRequestProfile } from '@/lib/supabase/server'
import { redirect } from 'next/navigation'
import UpgradeClient from './UpgradeClient'
import { configuredProPriceIds } from '@/lib/billing/paddle-config'
import { paddleAccountData } from '@/lib/billing/paddle-account'

export default async function UpgradePage({ searchParams }: { searchParams: Promise<{from?:string;result?:string;launch?:string;intro?:string}> }) {
  const {from,result,launch,intro}=await searchParams
  const { data: { user }, error: authError } = await getRequestUser()

  if (authError || !user) redirect('/login?next=/upgrade')

  const { data: profile, error } = await getRequestProfile()
  if (error || !profile) redirect('/plan-unavailable')
  if (!profile.onboarding_completed) redirect('/onboarding' + (intro === '1' || intro === '2' ? `?intro=${intro}` : ''))

  const isPro = profile?.subscription_status === 'pro' || profile?.subscription_status === 'trialing'
  if (isPro) redirect(result==='1'?'/result':launch==='1'?'/dashboard':'/account/plan')

  const { weekly, monthly, yearly } = configuredProPriceIds()

  return (
    <UpgradeClient
      userEmail={user.email ?? ''}
      userId={user.id}
      priceIdMonthly={monthly}
      priceIdWeekly={weekly}
      revealPreparedResult={result==='1'}
      showNavigation={Boolean(from && /^\/(dashboard|photos|log|coach|progress|learn|streak)(\/|$)/.test(from))}
      activePath={from && /^\/(dashboard|photos|log|coach|progress|learn|streak)(\/|$)/.test(from) ? from : undefined}
      priceIdYearly={yearly}
      paddleAccount={paddleAccountData(user.id)}
    />
  )
}
