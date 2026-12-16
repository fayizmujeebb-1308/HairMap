import type {PhotoConditions} from './photo-details'
import type { SupabaseClient } from '@supabase/supabase-js'

export const HISTORY_ANGLES = ['front', 'top', 'crown', 'hairline', 'left', 'right', 'donor'] as const
const UUID = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i
export type HistoryPhoto = { id: string; angle: string; taken_at: string | null; storage_path: string; captured_on?:string|null; photo_conditions?:PhotoConditions; notes?:string|null }
export type HistoryQuery = { angle?: string; before?: string; cursor?: string; first?: string; second?: string; intro?: string }

export function historyCursorDate(value: unknown) {
  // Keep database microseconds: rounding to JS milliseconds could skip a row.
  const utc = typeof value === 'string' ? value.replace(/\+00:00$/, 'Z') : ''
  return /^\d{4}-\d{2}-\d{2}T\d{2}:\d{2}:\d{2}(?:\.\d{1,6})?Z$/.test(utc) && Number.isFinite(Date.parse(utc)) && new Date(utc).toISOString().slice(0, 19) === utc.slice(0, 19) ? utc : null
}

export function historySelection(input: HistoryQuery) {
  const angle = (HISTORY_ANGLES as readonly unknown[]).includes(input.angle) ? input.angle! : 'front'
  const id = (value: unknown) => typeof value === 'string' && UUID.test(value) ? value : null
  const cursor = id(input.cursor)
  const before = input.before === 'undated' ? 'undated' : historyCursorDate(input.before)
  return { angle, cursor: before ? cursor : null, before: cursor ? before : null, first: id(input.first), second: id(input.second) }
}

export async function readPhotoHistory(client: SupabaseClient, ownerId: string, input: HistoryQuery) {
  const selection = historySelection(input)
  let page = client.from('progress_photos').select('id,angle,taken_at,storage_path,captured_on,photo_conditions,notes').eq('user_id', ownerId).eq('angle', selection.angle)
    .order('taken_at', { ascending: false, nullsFirst: false }).order('id', { ascending: true }).limit(13)
  if (selection.cursor && selection.before === 'undated') page = page.is('taken_at', null).gt('id', selection.cursor)
  else if (selection.cursor && selection.before) page = page.or(`taken_at.lt.${selection.before},and(taken_at.eq.${selection.before},id.gt.${selection.cursor}),taken_at.is.null`)
  const ids = [...new Set([selection.first, selection.second].filter((value): value is string => !!value))]
  const [result, pair] = await Promise.all([
    page,
    ids.length ? client.from('progress_photos').select('id,angle,taken_at,storage_path,captured_on,photo_conditions,notes').eq('user_id', ownerId).eq('angle', selection.angle).in('id', ids).limit(2) : Promise.resolve({ data: [], error: null }),
  ])
  if (result.error || pair.error) throw new Error('Your photo history could not be loaded. Please try again.')
  return { selection, photos: (result.data ?? []).slice(0, 12) as HistoryPhoto[], hasOlder: (result.data?.length ?? 0) > 12, selected: (pair.data ?? []) as HistoryPhoto[] }
}

export function historyHref(selection: ReturnType<typeof historySelection>, changes: HistoryQuery = {}) {
  const params = new URLSearchParams()
  for (const [key, value] of Object.entries({ ...selection, ...changes })) if (value) params.set(key, value)
  return `/photos/history?${params}`
}
