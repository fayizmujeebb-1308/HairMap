export const dynamic = 'force-dynamic'

import { createClient } from '@/lib/supabase/server'
import { NextResponse } from 'next/server'
import { claimAIRequest, releaseAnalysisRequest } from '@/lib/ai-quota'
import { readPhotoOverview } from '@/lib/photo-overview'
import { readActivityOverview } from '@/lib/activity-overview'
import { selectAnalysisPhotos } from '@/lib/analysis-photos'
import { signedPhotoUrls } from '@/lib/photos'
import { getTrackingTimezone } from '@/lib/tracking-timezone'

export async function POST(request: Request) {
  if (request.headers.get('origin') !== new URL(request.url).origin) return NextResponse.json({ error: 'Invalid request origin' }, { status: 403 })
  if (request.headers.get('x-hairmap-ai-consent') !== 'yes') {
    return NextResponse.json({ error: 'Confirm photo and tracking-data sharing before requesting an AI summary.' }, { status: 400 })
  }
  const supabase = await createClient()
  const { data: { user }, error: authError } = await supabase.auth.getUser()
  if (authError || !user) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })

  // Complimentary accounts use the same database entitlement as paid members.
  // A hardcoded user ID must never bypass a later entitlement revocation.
  const { data: profile, error: profileError } = await supabase.from('profiles')
    .select('subscription_status').eq('user_id', user.id).single()
  if (profileError || !profile) return NextResponse.json({ error: 'Your plan could not be checked. Please try again.' }, { status: 503 })
  if (!['pro', 'trialing'].includes(profile.subscription_status)) return NextResponse.json({ error: 'AI summaries require an active HairMap Pro plan.', upgrade: true }, { status: 403 })

  const thirtyDaysAgo = new Date()
  thirtyDaysAgo.setDate(thirtyDaysAgo.getDate() - 30)
  const { data: recentAnalysis, error: historyError } = await supabase.from('ai_analyses')
    .select('id, created_at').eq('user_id', user.id).gte('created_at', thirtyDaysAgo.toISOString()).limit(1).maybeSingle()
  if (historyError) return NextResponse.json({ error: 'Your summary history could not be checked.' }, { status: 503 })
  if (recentAnalysis) {
    const nextAvailable = new Date(recentAnalysis.created_at)
    nextAvailable.setDate(nextAvailable.getDate() + 30)
    return NextResponse.json({ error: `Next summary available on ${nextAvailable.toLocaleDateString('en-US', { month: 'long', day: 'numeric' })}.` }, { status: 429 })
  }

  const quota = await claimAIRequest(supabase, 'analysis')
  if (quota.error || !quota.requestId) return NextResponse.json({ error: quota.error }, { status: quota.status })
  let saved = false
  try {
  const timezone = await getTrackingTimezone()
  const [photos, activity] = await Promise.all([
    readPhotoOverview(supabase), readActivityOverview(supabase, timezone),
  ])
  const photoCount = photos.reduce((count, angle) => count + angle.count, 0)
  const selectedPhotos = selectAnalysisPhotos(photos)
  const urls = await signedPhotoUrls(supabase, user.id, selectedPhotos.map(photo => photo.storage_path), 300)
  const photoUrls = selectedPhotos.flatMap(photo => { const url = urls.get(photo.storage_path); return url ? [url] : [] })
  // Only dates, angle labels and totals: no treatment names, notes or classifications.
  const photoDates = selectedPhotos.map(photo => `${photo.angle}: ${photo.taken_at ? new Date(photo.taken_at).toLocaleDateString('en-US', { timeZone: timezone }) : 'date not recorded'}`).join('; ') || 'None'
  const statsText = `Routine log entries: ${activity.totalEntries}\nProgress photos saved: ${photoCount}\nSelected photo dates and angles: ${photoDates}`

  const messages: { role: string; content: unknown }[] = [
    {
      role: 'system',
      content: `You create a non-medical progress summary for HairMap, a personal hair-care tracking app.
Use only the saved dates, photo count, angle labels, and logging activity provided. If photos are present, comment only on whether their framing, angle, or lighting appears comparable. Do not describe hair density, scalp visibility, hair loss, symptoms, or physical changes.
Do not diagnose, assess a health condition, infer whether a treatment is working, or recommend starting, stopping, or changing any product or treatment. Do not call adherence good or bad. If the user needs medical interpretation, briefly suggest discussing it with a healthcare professional.
Structure the response in exactly these sections with bold headers:
- **Your Photo Record** (dates, angles, and any limits to comparing the photos)
- **Your Tracking Activity** (factual counts and dates only)
- **A Useful Next Step** (one practical photo or logging step, not treatment advice)
Be concise, specific, neutral, and under 180 words.`,
    },
    {
      role: 'user',
      content: photoUrls.length > 0
        ? [
            { type: 'text', text: `My personal tracking data:\n\n${statsText}\n\nSummarize this record using the instructions above. Do not assess medical conditions or treatment results.` },
            ...photoUrls.map(url => ({ type: 'image_url', image_url: { url } })),
          ]
        : `My personal tracking data:\n\n${statsText}\n\nNo photos are available. Summarize the tracking dates and counts only, using the instructions above.`,
    },
  ]

  const response = await fetch('https://openrouter.ai/api/v1/chat/completions', {
    method: 'POST',
    signal: AbortSignal.any([request.signal, AbortSignal.timeout(45000)]),
    headers: {
      'Authorization': `Bearer ${process.env.OPENROUTER_API_KEY}`,
      'Content-Type': 'application/json',
      'HTTP-Referer': process.env.NEXT_PUBLIC_APP_URL ?? 'https://hair-map.vercel.app',
      'X-Title': 'HairMap',
    },
    body: JSON.stringify({
      model: photoUrls.length > 0 ? 'openai/gpt-4o' : 'openai/gpt-4o-mini',
      messages,
      max_tokens: 600,
    }),
  })

  if (!response.ok) {
    console.error('AI summary provider returned status:', response.status)
    return NextResponse.json({ error: 'AI service unavailable' }, { status: 502 })
  }

  const result = await response.json()
  const analysis = result.choices?.[0]?.message?.content
  if (typeof analysis !== 'string' || !analysis.trim()) return NextResponse.json({ error: 'The summary could not be generated. Please try again.' }, { status: 502 })

  // Save analysis to DB
  const { error: saveError } = await supabase.from('ai_analyses').insert({
    user_id: user.id,
    analysis,
    photo_count: photoCount,
  }).select()
  if (saveError) return NextResponse.json({ error: 'Your summary could not be saved. Please try again later.' }, { status: 503 })
  saved = true

  return NextResponse.json({ analysis })
  } catch {
    return NextResponse.json({ error: 'Your summary could not be generated. Please try again later.' }, { status: 502 })
  } finally {
    if (!saved) await releaseAnalysisRequest(quota.requestId, user.id)
  }
}
