'use server'

import { createClient } from '@/lib/supabase/server'
import { revalidatePath } from 'next/cache'
import { validRoutineId } from '@/lib/routine-validation'

export async function saveReminder(formData: FormData): Promise<void> {
  const supabase = await createClient()
  const { data: { user } } = await supabase.auth.getUser()
  if (!user) throw new Error('Not authenticated')

  const stackItemId    = formData.get('stack_item_id')
  const reminderTime   = formData.get('reminder_time')
  const timezone = formData.get('timezone') || 'UTC'
  const emailEnabled   = formData.get('email_enabled') === 'true'
  const pushEnabled    = formData.get('push_enabled') === 'true'

  if (!validRoutineId(stackItemId)) throw new Error('Invalid routine')
  if (typeof reminderTime !== 'string' || !/^([01]\d|2[0-3]):[0-5]\d$/.test(reminderTime)) throw new Error('Invalid reminder time')
  if (typeof timezone !== 'string' || timezone.length > 100) throw new Error('Invalid timezone')
  if (!emailEnabled && !pushEnabled) throw new Error('Choose a reminder channel')
  try { new Intl.DateTimeFormat('en-US', { timeZone: timezone }).format() } catch { throw new Error('Invalid timezone') }
  const { data: item, error: itemError } = await supabase.from('treatment_stack').select('treatment_name, frequency').eq('id', stackItemId).eq('user_id', user.id).eq('is_active', true).single()
  if (itemError || !item) throw new Error('Routine not found')
  if (item.frequency === 'as_needed') throw new Error('As-needed routines are logged manually and do not have scheduled reminders.')

  const { error } = await supabase.from('reminder_settings').upsert({
    user_id:        user.id,
    stack_item_id:  stackItemId,
    treatment_name: item.treatment_name,
    reminder_time:  reminderTime,
    timezone,
    email_enabled:  emailEnabled,
    push_enabled:   pushEnabled,
    is_active:      true,
  }, { onConflict: 'user_id,stack_item_id,reminder_time' })
  if (error) throw new Error('Reminder could not be saved')

  revalidatePath('/log')
}

export async function deleteReminder(id: string): Promise<void> {
  if (!validRoutineId(id)) throw new Error('Invalid reminder')
  const supabase = await createClient()
  const { data: { user } } = await supabase.auth.getUser()
  if (!user) throw new Error('Not authenticated')

  const { error } = await supabase.from('reminder_settings')
    .update({ is_active: false })
    .eq('id', id)
    .eq('user_id', user.id)
  if (error) throw new Error('Reminder could not be removed')

  revalidatePath('/log')
}
