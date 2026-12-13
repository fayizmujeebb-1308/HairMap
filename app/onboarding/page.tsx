import { getRequestUser } from '@/lib/supabase/server'
import { redirect } from 'next/navigation'
import OnboardingClient from './OnboardingClient'

export default async function OnboardingPage() {
  const { data: { user }, error } = await getRequestUser()
  if (error || !user) redirect('/login')
  return <OnboardingClient />
}
