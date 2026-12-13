export const dynamic = 'force-dynamic'

import { createClient } from '@/lib/supabase/server'
import { NextResponse } from 'next/server'
import { claimAIRequest } from '@/lib/ai-quota'
import { readJsonObject } from '@/lib/request-json'

export async function POST(req: Request) {
  if (req.headers.get('origin') !== new URL(req.url).origin) return NextResponse.json({ error: 'Invalid request origin' }, { status: 403 })
  if (req.headers.get('x-hairmap-ai-consent') !== 'yes') {
    return NextResponse.json({ error: 'Confirm message sharing before using the AI assistant.' }, { status: 400 })
  }
  let payload: { message?: unknown; history?: unknown }
  try {
    payload = await readJsonObject(req, 32000)
  } catch {
    return NextResponse.json({ error: 'Invalid request body' }, { status: 400 })
  }

  const message = typeof payload.message === 'string' ? payload.message.trim() : ''
  if (!message || message.length > 2000) {
    return NextResponse.json({ error: 'Message must be between 1 and 2000 characters' }, { status: 400 })
  }

  const history = Array.isArray(payload.history)
    ? payload.history
        .filter((item): item is { role: 'user' | 'assistant'; content: string } =>
          !!item && typeof item === 'object' &&
          ((item as { role?: unknown }).role === 'user' || (item as { role?: unknown }).role === 'assistant') &&
          typeof (item as { content?: unknown }).content === 'string'
        )
        .slice(-12)
        .map(item => ({ role: item.role, content: item.content.slice(0, 2000) }))
    : []

  const supabase = await createClient()
  const { data: { user }, error: authError } = await supabase.auth.getUser()
  if (authError || !user) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })

  const { data: profile, error: profileError } = await supabase.from('profiles')
    .select('subscription_status').eq('user_id', user.id).single()
  if (profileError || !profile) return NextResponse.json({ error: 'Your plan could not be checked. Please try again.' }, { status: 503 })
  if (!['pro', 'trialing'].includes(profile.subscription_status)) return NextResponse.json({ error: 'The assistant requires an active HairMap Pro plan.', upgrade: true }, { status: 403 })

  const quota = await claimAIRequest(supabase, 'coach')
  if (quota.error) return NextResponse.json({ error: quota.error }, { status: quota.status })

  const systemPrompt = `You are HairMap's supportive routine assistant. Help users understand app features and organize their personal tracking records.

Your role:
- Help with HairMap features, reminders, photo organization, and routine notes
- Supported app features: the Home dashboard, Photos with six photo angles, a dated photo collage, the Routine log and routine setup, optional routine reminders, Progress and streak views, Learn articles, and You with My Plan and tracking preferences
- Do not invent app controls or capabilities. HairMap has no custom tags, note categories, note search, or tag filters. Suggest a short dated note format as a writing convention, not a nonexistent app feature
- You cannot change settings, schedule reminders, save notes, or inspect account records yourself. Explain the supported screen to use; never claim an action was completed
- Do not ask for or infer medical details
- Do not assess photos for hair loss, symptoms, or a health condition
- Do not recommend, prescribe, or compare treatments, products, supplements, doses, or medical procedures
- If asked for diagnosis, treatment, medication, side-effect, or health advice, say HairMap cannot assess that and recommend asking a qualified healthcare professional
- Keep responses concise and readable on mobile — use short paragraphs, bullet points where helpful
- Do not repeat yourself across the conversation`

  const messages = [
    { role: 'system', content: systemPrompt },
    ...(history ?? []),
    { role: 'user', content: message },
  ]

  let response: Response
  try {
    response = await fetch('https://openrouter.ai/api/v1/chat/completions', {
    method: 'POST',
    headers: {
      'Authorization': `Bearer ${process.env.OPENROUTER_API_KEY}`,
      'Content-Type': 'application/json',
      'HTTP-Referer': process.env.NEXT_PUBLIC_APP_URL ?? 'https://hair-map.vercel.app',
      'X-Title': 'HairMap Coach',
    },
    signal: AbortSignal.any([req.signal, AbortSignal.timeout(60000)]),
    body: JSON.stringify({
      model: 'openai/gpt-4o-mini',
      messages,
      max_tokens: 500,
      stream: true,
    }),
    })
  } catch {
    return NextResponse.json({ error: 'The assistant could not connect. Please try again.' }, { status: 502 })
  }

  if (!response.ok || !response.body) {
    return NextResponse.json({ error: 'AI service unavailable' }, { status: 502 })
  }

  // Stream response back to client
  const encoder = new TextEncoder()
  const reader = response.body.getReader()
  const stream = new ReadableStream({
    async start(controller) {
      const decoder = new TextDecoder()
      let pending = ''
      const consume = (line: string) => {
        if (!line.startsWith('data:')) return false
        const data = line.slice(5).trim()
        if (data === '[DONE]') return true
        if (!data) return false
        const json = JSON.parse(data)
        if (json.error) throw new Error('Assistant stream failed')
        const token = json.choices?.[0]?.delta?.content
        if (typeof token === 'string') controller.enqueue(encoder.encode(token))
        return false
      }
      try {
        while (true) {
          const { done, value } = await reader.read()
          pending += done ? decoder.decode() : decoder.decode(value, { stream: true })
          if (pending.length > 65536) throw new Error('Assistant event too large')
          let boundary: number
          while ((boundary = pending.indexOf('\n')) !== -1) {
            const line = pending.slice(0, boundary).replace(/\r$/, '')
            pending = pending.slice(boundary + 1)
            if (consume(line)) { controller.close(); return }
          }
          if (done) {
            if (pending.trim()) consume(pending)
            controller.close()
            return
          }
        }
      } catch (error) {
        controller.error(error)
      } finally {
        await reader.cancel().catch(() => {})
        reader.releaseLock()
      }
    },
    cancel() { return reader.cancel() },
  })

  return new Response(stream, {
    headers: { 'Content-Type': 'text/plain; charset=utf-8', 'X-Content-Type-Options': 'nosniff' },
  })
}
