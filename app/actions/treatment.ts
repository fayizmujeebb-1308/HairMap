'use server'

import { createClient } from '@/lib/supabase/server'
import { revalidatePath } from 'next/cache'
import { routineDetails, validRoutineId, ROUTINE_SLOTS } from '@/lib/routine-validation'
import { getTrackingTimezone } from '@/lib/tracking-timezone'

export async function logDose(stackItemId: string, treatmentName: string, timeOfDay: string) {
  void treatmentName // The saved routine's name is resolved inside the database.
  if (!validRoutineId(stackItemId) || !(ROUTINE_SLOTS as readonly string[]).includes(timeOfDay)) return { error: 'Check the routine and time, then try again.' }
  const supabase = await createClient()
  const { data: { user } } = await supabase.auth.getUser()
  if (!user) return { error: 'Not authenticated' }

  const { error } = await supabase.rpc('record_routine_entry', {
    p_stack_id: stackItemId, p_slot: timeOfDay, p_timezone: await getTrackingTimezone(),
  })

  if (error) return { error: 'Your entry could not be saved. Please try again.' }
  revalidatePath('/log')
  revalidatePath('/dashboard')
  revalidatePath('/progress')
  revalidatePath('/streak')
  return { success: true }
}

export async function logSideEffect(formData: FormData) {
  const supabase = await createClient()
  const { data: { user } } = await supabase.auth.getUser()
  if (!user) return { error: 'Not authenticated' }

  const stackItemId = formData.get('stackItemId')
  const severity = Number(formData.get('severity'))
  const notes = formData.get('notes')
  if ((stackItemId && !validRoutineId(stackItemId)) || !Number.isInteger(severity) || severity < 1 || severity > 5 ||
    (notes != null && (typeof notes !== 'string' || notes.length > 2000))) return { error: 'Check the routine, rating and note length.' }
  let treatmentName = 'Personal note'
  if (stackItemId) {
    const { data: item, error } = await supabase.from('treatment_stack').select('treatment_name').eq('id', stackItemId).eq('user_id', user.id).single()
    if (error || !item) return { error: 'That routine could not be found.' }
    treatmentName = item.treatment_name
  }

  const { error } = await supabase.from('treatment_logs').insert({
    user_id:               user.id,
    stack_item_id:         stackItemId || null,
    treatment_name:        treatmentName,
    taken_at:              new Date().toISOString(),
    side_effects:          notes,
    side_effect_severity:  severity,
    entry_kind:            'note',
    skipped:               false,
    skip_reason:           null,
  })

  if (error) return { error: 'Your note could not be saved. Please try again.' }
  revalidatePath('/log')
  return { success: true }
}

export async function addToStack(formData: FormData) {
  const details = routineDetails({
    treatment_name: formData.get('treatment_name'), treatment_type: formData.get('treatment_type'),
    dose: formData.get('dose') ?? '', generic_name: formData.get('generic_name'), frequency: formData.get('frequency'),
    weekly_day: formData.get('weekly_day') == null ? null : Number(formData.get('weekly_day')),
    times_of_day: [formData.get('morning') ? 'morning' : null, formData.get('evening') ? 'evening' : null].filter(Boolean),
  })
  if (!details) return { error: 'Check the routine name, type, schedule and amount.' }
  const supabase = await createClient()
  const { data: { user } } = await supabase.auth.getUser()
  if (!user) return { error: 'Not authenticated' }

  // Free plan: max 1 active treatment
  const { data: profile, error: profileError } = await supabase.from('profiles').select('subscription_status').eq('user_id', user.id).single()
  if (profileError || !profile) return { error: 'Your plan could not be checked. Please try again.' }
  const isPro = profile?.subscription_status === 'pro' || profile?.subscription_status === 'trialing'
  if (!isPro) {
    const { count, error } = await supabase.from('treatment_stack').select('id', { count: 'exact', head: true }).eq('user_id', user.id).eq('is_active', true)
    if (error || count == null) return { error: 'Your routine allowance could not be checked.' }
    if ((count ?? 0) >= 1) return { error: 'UPGRADE_REQUIRED' }
  }

  const { error } = await supabase.from('treatment_stack').insert({
    user_id:        user.id,
    ...details,
    started_at:     new Date().toISOString().split('T')[0],
  })

  if (error) return { error: error.message.includes('UPGRADE_REQUIRED') ? 'UPGRADE_REQUIRED' : 'Your routine could not be saved. Please try again.' }
  revalidatePath('/log')
  revalidatePath('/log/setup')
  return { success: true }
}

export async function applyTemplate(treatments: Array<{ // Pro required if adding multiple treatments
  treatment_name: string
  generic_name?: string
  treatment_type: string
  dose: string
  frequency: string
  times_of_day: string[]
}>) {
  const supabase = await createClient()
  const { data: { user } } = await supabase.auth.getUser()
  if (!user) return { error: 'Not authenticated' }

  // Free plan: templates with multiple treatments require Pro
  if (!Array.isArray(treatments) || !treatments.length || treatments.length > 20) return { error: 'Choose between 1 and 20 routine items.' }
  const { data: profile, error: profileError } = await supabase.from('profiles').select('subscription_status').eq('user_id', user.id).single()
  if (profileError || !profile) return { error: 'Could not check your plan. Please try again.' }
  const isPro = profile?.subscription_status === 'pro' || profile?.subscription_status === 'trialing'
  if (!isPro) {
    const { count, error } = await supabase.from('treatment_stack').select('id', { count: 'exact', head: true }).eq('user_id', user.id).eq('is_active', true)
    if (error || count == null) return { error: 'Could not check your routine. Please try again.' }
    if ((count ?? 0) + treatments.length > 1) return { error: 'UPGRADE_REQUIRED' }
  }
  const details = treatments.map(routineDetails)
  if (details.some(item => !item)) return { error: 'Check the routine details and try again.' }

  const rows = details.map(item => ({
    ...item,
    user_id:    user.id,
    started_at: new Date().toISOString().split('T')[0],
    is_active:  true,
  }))

  const { error } = await supabase.from('treatment_stack').insert(rows)
  if (error) return { error: error.message.includes('UPGRADE_REQUIRED') ? 'UPGRADE_REQUIRED' : 'Your routine could not be saved. Please try again.' }
  revalidatePath('/log')
  revalidatePath('/log/setup')
  return { success: true }
}

export async function removeFromStack(stackItemId: string) {
  if (!validRoutineId(stackItemId)) return { error: 'Invalid routine.' }
  const supabase = await createClient()
  const { data: { user } } = await supabase.auth.getUser()
  if (!user) return { error: 'Not authenticated' }

  const { error } = await supabase
    .from('treatment_stack')
    .update({ is_active: false })
    .eq('id', stackItemId)
    .eq('user_id', user.id)

  if (error) return { error: 'Routine could not be removed. Please try again.' }

  revalidatePath('/log')
  revalidatePath('/log/setup')
  return { success: true }
}
