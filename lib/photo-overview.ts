import type { SupabaseClient } from '@supabase/supabase-js'

type Snapshot = { id: string; taken_at: string | null; storage_path: string }
export type PhotoOverview = { angle: string; count: number; first: Snapshot; latest: Snapshot }
type OverviewRow = {
  angle: string; photo_count: number
  first_id: string; first_taken_at: string | null; first_storage_path: string
  latest_id: string; latest_taken_at: string | null; latest_storage_path: string
}

// The database derives ownership from auth.uid(); callers cannot request another user.
export async function readPhotoOverview(client: SupabaseClient): Promise<PhotoOverview[]> {
  const { data, error } = await client.rpc('hairmap_photo_overview')
  if (error || !data) throw new Error('Your photo history could not be loaded. Please try again.')
  return (data as OverviewRow[]).map(row => ({
    angle: row.angle, count: Number(row.photo_count),
    first: { id: row.first_id, taken_at: row.first_taken_at, storage_path: row.first_storage_path },
    latest: { id: row.latest_id, taken_at: row.latest_taken_at, storage_path: row.latest_storage_path },
  }))
}
