import { createClient } from '@/lib/supabase/server'
import { NextResponse } from 'next/server'
import { isSupportedPushEndpoint } from '@/lib/push-endpoint'
import { readJsonObject } from '@/lib/request-json'

export async function POST(req: Request) {
  if (req.headers.get('origin') !== new URL(req.url).origin) return NextResponse.json({ error: 'Invalid request origin' }, { status: 403 })
  const supabase = await createClient()
  const { data: { user } } = await supabase.auth.getUser()
  if (!user) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })

  let subscription: { endpoint?: unknown; keys?: { p256dh?: unknown; auth?: unknown } }
  try {
    subscription = await readJsonObject(req, 4096)
  } catch {
    return NextResponse.json({ error: 'Invalid request body' }, { status: 400 })
  }
  if (
    !isSupportedPushEndpoint(subscription?.endpoint) ||
    typeof subscription.keys?.p256dh !== 'string' ||
    typeof subscription.keys?.auth !== 'string' ||
    !/^[A-Za-z0-9_-]{87}=?$/.test(subscription.keys.p256dh) ||
    !/^[A-Za-z0-9_-]{22}={0,2}$/.test(subscription.keys.auth)
  ) {
    return NextResponse.json({ error: 'Invalid push subscription' }, { status: 400 })
  }

  const { error } = await supabase.from('push_subscriptions').upsert({
    user_id: user.id,
    subscription: { endpoint: subscription.endpoint, keys: { p256dh: subscription.keys.p256dh, auth: subscription.keys.auth } },
  }, { onConflict: 'user_id,endpoint' })

  if (error) return NextResponse.json({ error: 'Notifications could not be saved. Please try again later.' }, { status: 503 })

  return NextResponse.json({ ok: true })
}

export async function DELETE(req: Request) {
  if (req.headers.get('origin') !== new URL(req.url).origin) return NextResponse.json({ error: 'Invalid request origin' }, { status: 403 })
  const supabase = await createClient()
  const { data: { user } } = await supabase.auth.getUser()
  if (!user) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })

  let payload: { endpoint?: unknown }
  try {
    payload = await readJsonObject(req, 4096)
  } catch {
    return NextResponse.json({ error: 'Invalid request body' }, { status: 400 })
  }
  const endpoint = payload?.endpoint
  if (!isSupportedPushEndpoint(endpoint)) {
    return NextResponse.json({ error: 'Invalid push endpoint' }, { status: 400 })
  }

  const { error } = await supabase.from('push_subscriptions')
    .delete()
    .eq('user_id', user.id)
    .filter('subscription->>endpoint', 'eq', endpoint)

  if (error) return NextResponse.json({ error: 'Notifications could not be removed. Please try again later.' }, { status: 503 })

  return NextResponse.json({ ok: true })
}
