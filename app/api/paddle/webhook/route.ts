import { createAdminClient } from '@/lib/supabase/admin'
import { NextRequest, NextResponse } from 'next/server'
import { configuredProPriceIds } from '@/lib/billing/paddle-config'
import { verifiedPaddleUserId } from '@/lib/billing/paddle-account'
import { readTextBody } from '@/lib/request-json'

export const dynamic = 'force-dynamic'

type PaddleItem = { price?: { id?: string }; price_id?: string }

export async function POST(req: NextRequest) {
  const secret = process.env.PADDLE_WEBHOOK_SECRET
  if (!secret) return NextResponse.json({ error: 'Misconfigured' }, { status: 500 })

  const signature = req.headers.get('paddle-signature') ?? ''
  let body: string
  try { body = await readTextBody(req, 256 * 1024) }
  catch { return NextResponse.json({ error: 'Invalid request body' }, { status: 400 }) }
  if (!await verifyPaddleSignature(body, signature, secret)) {
    return NextResponse.json({ error: 'Invalid signature' }, { status: 401 })
  }

  let event: { event_type?: string; occurred_at?: string; data?: Record<string, unknown> }
  try { event = JSON.parse(body) } catch { return NextResponse.json({ error: 'Invalid event' }, { status: 400 }) }
  if (!event || typeof event !== 'object' || Array.isArray(event) || typeof event.event_type !== 'string' ||
      (event.data != null && (typeof event.data !== 'object' || Array.isArray(event.data)))) {
    return NextResponse.json({ error: 'Invalid event' }, { status: 400 })
  }
  const type = event.event_type ?? ''
  const data = event.data ?? {}
  const occurredAt = event.occurred_at
  const occurredMs = occurredAt ? Date.parse(occurredAt) : NaN
  if (!type.startsWith('subscription.') || !Number.isFinite(occurredMs)) return NextResponse.json({ ok: true })

  const email = typeof (data.customer as { email?: unknown } | undefined)?.email === 'string'
    ? ((data.customer as { email: string }).email).trim().toLowerCase()
    : ''
  const subscriptionId = typeof data.id === 'string' ? data.id : ''
  if (!subscriptionId) return NextResponse.json({ ok: true })

  const paddleStatus = String(data.status ?? '')
  const nextStatus = paddleStatus === 'active' ? 'pro'
    : paddleStatus === 'trialing' ? 'trialing'
      : paddleStatus === 'past_due' ? 'past_due'
        : paddleStatus === 'canceled' || paddleStatus === 'paused' ? 'free' : null
  if (!nextStatus) return NextResponse.json({ ok: true })

  const { weekly, monthly, yearly } = configuredProPriceIds()
  if (nextStatus === 'pro' || nextStatus === 'trialing') {
    const priceIds = subscriptionPriceIds(data)
    if (!priceIds.some(id => Boolean(id) && (id === weekly || id === monthly || id === yearly))) {
      console.warn('Ignoring Paddle subscription event for an unconfigured HairMap Pro price')
      return NextResponse.json({ ok: true })
    }
  }

  let admin: ReturnType<typeof createAdminClient>
  try { admin = createAdminClient() } catch {
    return NextResponse.json({ error: 'Billing service is temporarily unavailable' }, { status: 503 })
  }
  const columns = 'user_id, paddle_subscription_id, paddle_customer_id, paddle_subscription_event_at, google_play_subscription_status'
  const lookup = (column: string, value: string) => admin.from('profiles').select(columns).eq(column, value).maybeSingle()
  // Prefer an established subscription binding. New checkout bindings are signed
  // server-side so a client cannot assign a purchase to another HairMap account.
  let { data: profile, error: lookupError } = await lookup('paddle_subscription_id', subscriptionId)
  const boundUserId = verifiedPaddleUserId(data.custom_data)
  const customerId = typeof data.customer_id === 'string' ? data.customer_id : ''
  if (!lookupError && !profile && boundUserId) ({ data: profile, error: lookupError } = await lookup('user_id', boundUserId))
  if (!lookupError && !profile && customerId) ({ data: profile, error: lookupError } = await lookup('paddle_customer_id', customerId))
  // Compatibility with older expanded payloads; standard Paddle subscription
  // events contain customer_id rather than an embedded customer email.
  if (!lookupError && !profile && email) ({ data: profile, error: lookupError } = await lookup('email', email))
  if (lookupError) return NextResponse.json({ error: 'Could not locate subscriber' }, { status: 500 })
  if (!profile) return NextResponse.json({ ok: true })

  // A cancellation for an old subscription must not revoke a newer one.
  const isEnding = nextStatus === 'free'
  if (isEnding && profile.paddle_subscription_id !== subscriptionId) return NextResponse.json({ ok: true })
  const googleActive = profile.google_play_subscription_status === 'active'
  const effectiveStatus = googleActive || nextStatus === 'pro' || nextStatus === 'trialing' ? 'pro' : 'free'
  const { error: updateError } = await admin.from('profiles').update({
    paddle_subscription_status: nextStatus,
    paddle_subscription_id: subscriptionId,
    paddle_customer_id: typeof data.customer_id === 'string' ? data.customer_id : null,
    paddle_subscription_event_at: new Date(occurredMs).toISOString(),
    subscription_status: effectiveStatus,
  }).eq('user_id', profile.user_id)
    .or(`paddle_subscription_event_at.is.null,paddle_subscription_event_at.lt.${new Date(occurredMs).toISOString()}`)
  if (updateError) return NextResponse.json({ error: 'Could not update subscription' }, { status: 500 })
  return NextResponse.json({ ok: true })
}

function subscriptionPriceIds(data: Record<string, unknown>): string[] {
  const items = Array.isArray(data.items) ? data.items as PaddleItem[] : []
  return items.map(item => item.price?.id ?? item.price_id ?? '').filter(Boolean)
}

async function verifyPaddleSignature(body: string, signature: string, secret: string): Promise<boolean> {
  try {
    const parts: Record<string, string> = {}
    for (const part of signature.split(';')) {
      const [key, value] = part.split('=')
      if (key && value) parts[key] = value
    }
    const ts = parts.ts
    const supplied = parts.h1
    if (!ts || !supplied || !/^\d+$/.test(ts) || !/^[a-f\d]{64}$/i.test(supplied)) return false

    const timestamp = Number(ts) * 1000
    if (!Number.isFinite(timestamp) || Math.abs(Date.now() - timestamp) > 5_000) return false
    const key = await crypto.subtle.importKey('raw', new TextEncoder().encode(secret), { name: 'HMAC', hash: 'SHA-256' }, false, ['sign'])
    const signatureBytes = await crypto.subtle.sign('HMAC', key, new TextEncoder().encode(`${ts}:${body}`))
    const expected = Array.from(new Uint8Array(signatureBytes)).map(byte => byte.toString(16).padStart(2, '0')).join('')
    let difference = expected.length ^ supplied.length
    for (let index = 0; index < Math.min(expected.length, supplied.length); index++) difference |= expected.charCodeAt(index) ^ supplied.charCodeAt(index)
    return difference === 0
  } catch { return false }
}
