import { createClient } from '@/lib/supabase/server'
import { redirect } from 'next/navigation'
import UpgradeClient from './UpgradeClient'
import { configuredProPriceIds } from '@/lib/billing/paddle-config'
import { paddleAccountData } from '@/lib/billing/paddle-account'

export default async function UpgradePage() {
  const supabase = await createClient()
  const { data: { user } } = await supabase.auth.getUser()

  if (!user) redirect('/login?next=/upgrade')

  const { data: profile } = await supabase
    .from('profiles')
    .select('subscription_status')
    .eq('user_id', user.id)
    .single()

  const isPro = profile?.subscription_status === 'pro' || profile?.subscription_status === 'trialing'
  if (isPro) redirect('/account?already_pro=1')

  const { monthly, yearly } = configuredProPriceIds()

  return (
    <UpgradeClient
      userEmail={user.email ?? ''}
      userId={user.id}
      priceIdMonthly={monthly}
      priceIdYearly={yearly}
      paddleAccount={paddleAccountData(user.id)}
    />
  )
}
