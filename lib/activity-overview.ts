import type { SupabaseClient } from '@supabase/supabase-js'

export type ActivityOverview = {
  today: string
  totalEntries: number
  totalDays: number
  currentStreak: number
  longestStreak: number
  recentDays: Set<string>
}

export async function readActivityOverview(client: SupabaseClient, timezone: string): Promise<ActivityOverview> {
  const { data, error } = await client.rpc('hairmap_activity_overview', { p_timezone: timezone })
  const row = Array.isArray(data) && data.length === 1 ? data[0] : null
  const counts = row && [row.total_entries, row.total_days, row.current_streak, row.longest_streak]
    .map(value => typeof value === 'number' || (typeof value === 'string' && /^\d+$/.test(value)) ? Number(value) : NaN)
  if (error || !row || !counts || counts.some((value: number) => !Number.isSafeInteger(value) || value < 0)
    || !/^\d{4}-\d{2}-\d{2}$/.test(row.today)
    || !Array.isArray(row.recent_days) || row.recent_days.length > 63
    || row.recent_days.some((day: unknown) => typeof day !== 'string' || !/^\d{4}-\d{2}-\d{2}$/.test(day))) {
    throw new Error('Your tracking summary could not be loaded. Please try again.')
  }
  return {
    today: row.today,
    totalEntries: counts[0], totalDays: counts[1], currentStreak: counts[2], longestStreak: counts[3],
    recentDays: new Set(row.recent_days),
  }
}
