'use server'

import { createClient } from '@/lib/supabase/server'
import { revalidatePath } from 'next/cache'
import { validIntroAnswers } from '@/lib/onboarding'

export async function completeIntro(answers:Record<string,string>) {
  if(!validIntroAnswers(answers))return {error:'Please review your answers and try again.'}
  const client=await createClient()
  const {data:{user}}=await client.auth.getUser()
  if(!user)return {error:'Sign in again to continue.'}
  const {error}=await client.rpc('complete_hairmap_intro',{answers})
  if(error)return {error:'Your setup could not be saved. Please try again.'}
  revalidatePath('/account');revalidatePath('/dashboard')
  return {success:true}
}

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
