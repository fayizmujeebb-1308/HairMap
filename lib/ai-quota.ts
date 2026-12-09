import type { SupabaseClient } from '@supabase/supabase-js'
import { createAdminClient } from '@/lib/supabase/admin'

export async function claimAIRequest(client: SupabaseClient, feature: 'coach' | 'analysis') {
  const { data, error } = await client.rpc('claim_ai_request', { p_feature: feature })
  if (error || typeof data !== 'string') return {
    error: error?.code === 'P0001' ? 'Your request limit has been reached. Please try again later.' : 'The assistant is temporarily unavailable. Please try again later.',
    status: error?.code === 'P0001' ? 429 : 503,
    requestId: null,
  }
  return { requestId: data, error: null, status: 200 }
}

export async function releaseAnalysisRequest(requestId: string, userId: string) {
  try {
    await createAdminClient().rpc('release_ai_analysis_request', { request_id: requestId, owner_id: userId })
  } catch { /* A failed release keeps the reservation; it never grants extra usage. */ }
}
