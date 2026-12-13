import { createClient, getRequestUser } from '@/lib/supabase/server'
import AIAnalysis from './AIAnalysis'

// Stream this optional history separately so it cannot hold up the photo grid.
export default async function PhotoAnalysisPanel({ isPro, compact = true }: { isPro: boolean; compact?: boolean }) {
  const { data: { user } } = await getRequestUser()
  if (!user) return null
  const client = await createClient()
  const { data, error } = await client.from('ai_analyses').select('analysis, created_at')
    .eq('user_id', user.id).order('created_at', { ascending: false }).limit(1).maybeSingle()
  if (error) return <p className="text-xs text-gray-500" role="status">Analysis history is unavailable. Your photos are still accessible.</p>
  return <AIAnalysis lastAnalysis={data} isPro={isPro} compact={compact} />
}
