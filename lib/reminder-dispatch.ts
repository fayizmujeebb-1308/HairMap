import type { SupabaseClient } from '@supabase/supabase-js'
import { createHash } from 'node:crypto'

export function reminderDispatchKey(occurrence: string, channel: 'email' | 'push', destination: string) {
  const hash = createHash('sha256').update(destination).digest('hex')
  return `${occurrence}:${channel}:${hash}`
}

// Claim before contacting the provider: duplicate requests never repeat an
// uncertain dispatch. A failed attempt is recorded for explicit investigation.
export async function dispatchReminderOnce(client: SupabaseClient, userId: string, key: string, send: () => Promise<unknown>) {
  const claim = await client.rpc('claim_reminder_dispatch', { owner_id: userId, dispatch_key: key })
  if (claim.error || typeof claim.data !== 'boolean') throw new Error('Reminder dispatch could not be reserved')
  if (!claim.data) return 'skipped' as const
  let outcome: 'accepted' | 'failed' = 'accepted'
  try { await send() } catch { outcome = 'failed' }
  try {
    const result = await client.rpc('finish_reminder_dispatch', { owner_id: userId, dispatch_key: key, result: outcome })
    if (result.error) console.error('Reminder dispatch outcome could not be recorded')
  } catch { console.error('Reminder dispatch outcome could not be recorded') }
  return outcome
}
