import { createClient } from '@/lib/supabase/server'
import { redirect } from 'next/navigation'
import UpgradeClient from './UpgradeClient'
import { configuredProPriceIds } from '@/lib/billing/paddle-config'
import { paddleAccountData } from '@/lib/billing/paddle-account'

export default async function UpgradePage({ searchParams }: { searchParams: Promise<{from?:string;result?:string}> }) {
  const {from,result}=await searchParams
  const supabase = await createClient()
  const { data: { user } } = await supabase.auth.getUser()

  if (!user) redirect('/login?next=/upgrade')

  const { data: profile } = await supabase
    .from('profiles')
    .select('subscription_status')
    .eq('user_id', user.id)
    .single()

  const isPro = profile?.subscription_status === 'pro' || profile?.subscription_status === 'trialing'
  if (isPro) redirect(result==='1'?'/result':'/account/plan')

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
