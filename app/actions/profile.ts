'use server'

import { createClient } from '@/lib/supabase/server'
import { revalidatePath } from 'next/cache'

export async function updateProfile(formData: FormData) {
  const supabase = await createClient()
  const { data: { user } } = await supabase.auth.getUser()
  if (!user) return { error: 'Sign in again before saving your profile.' }

  const first_name    = formData.get('first_name') as string
  const last_name     = formData.get('last_name') as string
  const gender        = formData.get('gender') as string
  const country       = formData.get('country') as string
  const ethnicity     = formData.get('ethnicity') as string
  const norwood_stage = formData.get('norwood_stage') as string
  const treatment_status = formData.get('treatment_status') as string
  const values = [first_name, last_name, gender, country, ethnicity, norwood_stage, treatment_status]
  if (values.some(value => value != null && typeof value !== 'string') ||
    [first_name, last_name, country].some(value => value && value.length > 80) ||
    (gender && !['Male', 'Female', 'Non-binary', 'Prefer not to say'].includes(gender)) ||
    (ethnicity && !['White', 'Black / African American', 'Hispanic / Latino', 'East Asian', 'South Asian', 'Middle Eastern', 'Mixed', 'Other'].includes(ethnicity)) ||
    (treatment_status && !['Finasteride', 'Minoxidil', 'Both', 'Dutasteride', 'None', 'Other'].includes(treatment_status)) ||
    (norwood_stage && !/^[1-7]$/.test(norwood_stage))) {
    return { error: 'Check the profile details. Names and country can be up to 80 characters.' }
  }

  const { error } = await supabase
    .from('profiles')
    .update({
      first_name: first_name?.trim() || null,
      last_name: last_name?.trim() || null,
      gender:           gender || null,
      country:          country?.trim() || null,
      ethnicity:        ethnicity || null,
      norwood_stage:    norwood_stage ? parseInt(norwood_stage) : null,
      treatment_status: treatment_status || null,
      updated_at:       new Date().toISOString(),
    })
    .eq('user_id', user.id)
  if (error) return { error: 'Your profile could not be saved. Please try again.' }

  revalidatePath('/account')
  return { success: true }
}
