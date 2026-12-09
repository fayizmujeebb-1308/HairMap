export type RoutineSchedule = { frequency?: string | null; weekly_day?: number | null; started_at?: string | null; created_at?: string | null; is_active?: boolean }
type Routine = RoutineSchedule & { id: string; times_of_day?: string[] | null }
export function routineSlots(routine: Routine): string[] {
  if (routine.frequency === 'three_times_daily') return ['morning', 'midday', 'evening']
  if (routine.frequency === 'twice_daily') return ['morning', 'evening']
  if (routine.frequency === 'as_needed') return ['once']
  const slots = [...new Set((routine.times_of_day ?? []).filter(slot => slot === 'morning' || slot === 'evening'))]
  return slots.length ? slots : ['once']
}
export function routineDueOnDay(routine: RoutineSchedule, day: string): boolean {
  if (routine.is_active === false || routine.frequency === 'as_needed') return false
  if (routine.started_at && routine.started_at.slice(0, 10) > day) return false
  if (routine.frequency !== 'weekly') return true
  const anchor = routine.started_at?.slice(0, 10) || routine.created_at?.slice(0, 10)
  const weekday = routine.weekly_day ?? (anchor ? new Date(`${anchor}T12:00:00Z`).getUTCDay() : NaN)
  return Number.isInteger(weekday) && weekday >= 0 && weekday <= 6 && new Date(`${day}T12:00:00Z`).getUTCDay() === weekday
}
export function routineComplete(routine: Routine, entries: Set<string>): boolean {
  return routineSlots(routine).every(slot => entries.has(`${routine.id}:${slot}`))
}
