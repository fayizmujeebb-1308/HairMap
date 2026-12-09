'use server'

import { createClient } from '@/lib/supabase/server'
import { revalidatePath } from 'next/cache'

export async function finishOnboarding(routineName: string) {
  if (typeof routineName !== 'string' || routineName.trim().length > 120) return { error: 'Use a routine name of up to 120 characters.' }
  const supabase = await createClient()
  const { data: { user } } = await supabase.auth.getUser()
  if (!user) return { error: 'Sign in again to continue.' }
  const { error } = await supabase.rpc('finish_hairmap_onboarding', { settings: { routine_name: routineName.trim(), email_enabled: false } })
  if (error) return { error: 'Setup could not be saved. Please try again later. Your existing records are safe.' }
  revalidatePath('/dashboard')
  revalidatePath('/log')
  return { success: true }
}
