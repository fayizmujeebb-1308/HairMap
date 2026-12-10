import { cache } from 'react'
import { createClient } from '@/lib/supabase/server'
import { redirect } from 'next/navigation'

// Request-scoped only: never cache one account's entitlement across requests.
export const getPlanAccess = cache(async () => {
  const supabase = await createClient()
  const { data: { user } } = await supabase.auth.getUser()
  if (!user) redirect('/login')
  const { data: profile, error } = await supabase.from('profiles')
    .select('subscription_status').eq('user_id', user.id).single()
  if (error || !profile) throw new Error('Your plan could not be checked. Please try again.')
  return { isPro: profile.subscription_status === 'pro' || profile.subscription_status === 'trialing' }
})
