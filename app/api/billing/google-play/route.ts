import { createClient } from '@/lib/supabase/server'
import { createAdminClient } from '@/lib/supabase/admin'
import { googlePlayProducts, verifyGooglePlaySubscription } from '@/lib/billing/play'
import { NextRequest, NextResponse } from 'next/server'
import { readJsonObject } from '@/lib/request-json'

export const dynamic = 'force-dynamic'

export async function POST(request: NextRequest) {
  const origin = request.headers.get('origin')
  if (!origin || origin !== new URL(request.url).origin) return NextResponse.json({ error: 'Invalid request origin' }, { status: 403 })
  const contentLength = Number(request.headers.get('content-length') ?? 0)
  if (contentLength > 8192) return NextResponse.json({ error: 'Invalid request body' }, { status: 413 })
  if (!request.headers.get('content-type')?.toLowerCase().startsWith('application/json')) {
    return NextResponse.json({ error: 'Expected a JSON request' }, { status: 415 })
  }

  const supabase = await createClient()
  const { data: { user }, error: authError } = await supabase.auth.getUser()
  if (authError || !user) return NextResponse.json({ error: 'Sign in to verify your purchase' }, { status: 401 })

  let body: { purchaseToken?: unknown; productId?: unknown }
  try { body = await readJsonObject(request, 8192) } catch { return NextResponse.json({ error: 'Invalid request body' }, { status: 400 }) }
  if (typeof body.purchaseToken !== 'string' || typeof body.productId !== 'string' || !googlePlayProducts.has(body.productId)) {
    return NextResponse.json({ error: 'Invalid Google Play purchase details' }, { status: 400 })
  }

  try {
    const oidcToken = request.headers.get('x-vercel-oidc-token') ?? ''
    const verified = await verifyGooglePlaySubscription(body.purchaseToken, body.productId, user.id, oidcToken)
    const admin = createAdminClient()
    const { data: owner, error: lookupError } = await admin.from('profiles')
      .select('user_id').eq('google_play_purchase_token', body.purchaseToken).maybeSingle()
    if (lookupError) throw lookupError
    if (owner && owner.user_id !== user.id) return NextResponse.json({ error: 'This purchase belongs to another HairMap account' }, { status: 409 })

    const { data: profile, error: profileError } = await admin.from('profiles')
      .select('paddle_subscription_status').eq('user_id', user.id).single()
    if (profileError) throw profileError
    const { error: updateError } = await admin.from('profiles').update({
      google_play_subscription_status: verified.status,
      // Retain verified ownership so a paused/on-hold purchase can recover,
      // and so its token cannot later be attached to a different account.
      google_play_purchase_token: body.purchaseToken,
      google_play_product_id: body.productId,
      google_play_expiry: verified.expiresAt,
      subscription_status: verified.active || ['pro', 'trialing'].includes(profile.paddle_subscription_status ?? '')
        ? 'pro'
        : 'free',
    }).eq('user_id', user.id)
    if (updateError) throw updateError
    return NextResponse.json({ active: verified.active, expiresAt: verified.expiresAt })
  } catch (error) {
    console.error('Google Play verification failed:', error instanceof Error ? error.message : 'unknown error')
    return NextResponse.json({ error: 'Could not verify purchase yet. Use Restore purchases or contact support.' }, { status: 503 })
  }
}
