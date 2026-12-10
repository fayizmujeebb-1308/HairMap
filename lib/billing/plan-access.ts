import { cache } from 'react'
import { getRequestUser, getRequestProfile } from '@/lib/supabase/server'
import { redirect } from 'next/navigation'

// Request-scoped only: never cache one account's entitlement across requests.
export const getPlanAccess = cache(async () => {
  const { data: { user } } = await getRequestUser()
  if (!user) redirect('/login')
  const { data: profile, error } = await getRequestProfile()
  if (error || !profile) throw new Error('Your plan could not be checked. Please try again.')
  return { isPro: profile.subscription_status === 'pro' || profile.subscription_status === 'trialing' }
})
