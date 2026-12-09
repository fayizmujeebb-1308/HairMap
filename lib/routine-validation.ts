export const ROUTINE_TYPES = ['oral', 'topical', 'supplement', 'shampoo', 'device', 'other'] as const
export const ROUTINE_FREQUENCIES = ['once_daily', 'twice_daily', 'three_times_daily', 'weekly', 'as_needed'] as const
export const ROUTINE_SLOTS = ['morning', 'midday', 'evening', 'once'] as const
export function validRoutineId(value: unknown): value is string {
  return typeof value === 'string' && /^[a-f\d]{8}-[a-f\d]{4}-[a-f\d]{4}-[a-f\d]{4}-[a-f\d]{12}$/i.test(value)
}
export function routineDetails(value: unknown) {
  if (!value || typeof value !== 'object') return null
  const input = value as Record<string, unknown>
  if (typeof input.treatment_name !== 'string' || !input.treatment_name.trim() || input.treatment_name.length > 120 ||
      typeof input.treatment_type !== 'string' || !(ROUTINE_TYPES as readonly string[]).includes(input.treatment_type) ||
      typeof input.frequency !== 'string' || !(ROUTINE_FREQUENCIES as readonly string[]).includes(input.frequency) ||
      typeof input.dose !== 'string' || input.dose.length > 120 ||
      (input.generic_name != null && (typeof input.generic_name !== 'string' || input.generic_name.length > 120)) ||
      !Array.isArray(input.times_of_day) || input.times_of_day.length > 3 ||
      input.times_of_day.some(slot => typeof slot !== 'string' || !(ROUTINE_SLOTS as readonly string[]).includes(slot))) return null
  const times = [...new Set(input.times_of_day as string[])]
  if (times.includes('once') && times.length > 1) return null
  if (['once_daily','weekly'].includes(input.frequency) && times.length > 1) return null
  if (input.frequency === 'weekly' && (!Number.isInteger(input.weekly_day) || Number(input.weekly_day) < 0 || Number(input.weekly_day) > 6)) return null
  const schedule = input.frequency === 'three_times_daily' ? ['morning','midday','evening']
    : input.frequency === 'twice_daily' ? ['morning','evening'] : input.frequency === 'as_needed' ? ['once'] : times.length ? times : ['once']
  return {
    treatment_name: input.treatment_name.trim(), treatment_type: input.treatment_type,
    frequency: input.frequency, dose: input.dose.trim() || null,
    generic_name: typeof input.generic_name === 'string' ? input.generic_name.trim() || null : null,
    times_of_day: schedule,
    weekly_day: input.frequency === 'weekly' ? Number(input.weekly_day) : null,
  }
}
