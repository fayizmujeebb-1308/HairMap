export const dynamic = 'force-dynamic'

import { createClient } from '@/lib/supabase/server'
import { NextResponse } from 'next/server'
import { claimAIRequest, releaseAnalysisRequest } from '@/lib/ai-quota'
import { readAllRows, type PhotoHistoryRow } from '@/lib/history'

export async function POST(request: Request) {
  if (request.headers.get('x-hairmap-ai-consent') !== 'yes') {
    return NextResponse.json({ error: 'Confirm photo and tracking-data sharing before requesting an AI summary.' }, { status: 400 })
  }
  const supabase = await createClient()
  const { data: { user } } = await supabase.auth.getUser()
  if (!user) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })

  // Whitelist: owner account bypasses Pro check and rate limit
  const WHITELISTED = ['b0d806de-9c91-4a57-be07-d524afb368cc']
  const isWhitelisted = WHITELISTED.includes(user.id)

  // Pro gate: AI analysis is Pro-only
  if (!isWhitelisted) {
    const { data: profile } = await supabase
      .from('profiles')
      .select('subscription_status')
      .eq('user_id', user.id)
      .single()

    const isPro =
      profile?.subscription_status === 'pro' ||
      profile?.subscription_status === 'trialing'

    if (!isPro) {
      return NextResponse.json(
        { error: 'AI analysis is a Pro feature. Upgrade at hair-map.vercel.app/upgrade', upgrade: true },
        { status: 403 }
      )
    }
  }

  // Rate limit: 1 analysis per 30 days for regular users
  if (!isWhitelisted) {
    const thirtyDaysAgo = new Date()
    thirtyDaysAgo.setDate(thirtyDaysAgo.getDate() - 30)
    const { data: recentAnalysis, error: historyError } = await supabase
      .from('ai_analyses')
      .select('id, created_at')
      .eq('user_id', user.id)
      .gte('created_at', thirtyDaysAgo.toISOString())
      .limit(1)
      .maybeSingle()

    if (historyError) return NextResponse.json({ error: 'Your summary history could not be checked.' }, { status: 503 })
    if (recentAnalysis) {
      const nextAvailable = new Date(recentAnalysis.created_at)
      nextAvailable.setDate(nextAvailable.getDate() + 30)
      return NextResponse.json({
        error: `Next analysis available on ${nextAvailable.toLocaleDateString('en-US', { month: 'long', day: 'numeric' })}.`,
      }, { status: 429 })
    }
  }

  const quota = await claimAIRequest(supabase, 'analysis')
  if (quota.error || !quota.requestId) return NextResponse.json({ error: quota.error }, { status: quota.status })
  let saved = false
  try {
  // Fetch everything needed
  const [photos, logs] = await Promise.all([
    readAllRows<PhotoHistoryRow>((from, to) => supabase.from('progress_photos').select('id, taken_at, angle, storage_path').eq('user_id', user.id).order('taken_at').order('id').range(from, to)),
    readAllRows<{ taken_at: string }>((from, to) => supabase.from('treatment_logs').select('taken_at').eq('user_id', user.id).eq('skipped', false).eq('entry_kind', 'completed').order('id').range(from, to)),
  ])

  // Use routine log counts and photo metadata only; never send treatment names or health classifications.
  const photoCount = (photos ?? []).length

  // Get signed URLs for up to 6 photos (spread across timeline)
  const selectedPhotos = photos && photos.length > 0
    ? photos.filter((_: unknown, i: number, arr: unknown[]) => i === 0 || i === arr.length - 1 || i % Math.max(1, Math.floor(arr.length / 4)) === 0).slice(0, 6)
    : []

  const photoUrls: string[] = []
  for (const photo of selectedPhotos) {
    const { data } = await supabase.storage.from('progress-photos').createSignedUrl(photo.storage_path, 300)
    if (data?.signedUrl) photoUrls.push(data.signedUrl)
  }

  // Build prompt
  const photoDates = selectedPhotos
    .map((photo: { taken_at: string; angle: string }) => `${photo.angle}: ${new Date(photo.taken_at).toLocaleDateString('en-US')}`)
    .join('; ') || 'None'
  const statsText = `Routine log entries: ${logs?.length ?? 0}\nProgress photos saved: ${photoCount}\nSelected photo dates and angles: ${photoDates}`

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
    signal: AbortSignal.timeout(45000),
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
