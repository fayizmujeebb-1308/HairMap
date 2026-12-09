import { createAdminClient } from '@/lib/supabase/admin'
import { verifyGooglePlaySubscription } from '@/lib/billing/play'
import { NextRequest, NextResponse } from 'next/server'

export const dynamic = 'force-dynamic'

export async function GET(request: NextRequest) {
  if (!process.env.CRON_SECRET || request.headers.get('authorization') !== `Bearer ${process.env.CRON_SECRET}`) {
    return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })
  }

  const admin = createAdminClient()
  let refreshed = 0
  let failed = 0
  let cursor: string | null = null
  while (true) {
    let query = admin.from('profiles')
      .select('user_id, google_play_purchase_token, google_play_product_id, paddle_subscription_status')
      .not('google_play_purchase_token', 'is', null)
      // Check paid and recoverable purchases daily, including refunds before expiry.
      // Final expired tokens stay in the database for ownership, but are not polled.
      .neq('google_play_subscription_status', 'expired')
      .order('user_id', { ascending: true })
      .limit(200)
    if (cursor) query = query.gt('user_id', cursor)
    const { data: expiring, error } = await query
    if (error) return NextResponse.json({ error: 'Could not load Google Play subscriptions' }, { status: 500 })

    for (const profile of expiring ?? []) {
      if (!profile.google_play_purchase_token || !profile.google_play_product_id) continue
      try {
        const oidcToken = request.headers.get('x-vercel-oidc-token') ?? ''
        const verified = await verifyGooglePlaySubscription(profile.google_play_purchase_token, profile.google_play_product_id, profile.user_id, oidcToken)
        const hasPaddle = ['pro', 'trialing'].includes(profile.paddle_subscription_status ?? '')
        const { error: updateError } = await admin.from('profiles').update({
          google_play_subscription_status: verified.status,
          google_play_purchase_token: profile.google_play_purchase_token,
          google_play_product_id: profile.google_play_product_id,
          google_play_expiry: verified.expiresAt,
          subscription_status: verified.active || hasPaddle ? 'pro' : 'free',
        }).eq('user_id', profile.user_id)
        if (updateError) throw updateError
        refreshed++
      } catch (refreshError) {
        failed++
        console.error('Google Play subscription refresh failed:', refreshError instanceof Error ? refreshError.message : 'unknown error')
      }
    }
    if (!expiring?.length || expiring.length < 200) break
    cursor = expiring[expiring.length - 1].user_id
  }

  return NextResponse.json({ refreshed, failed }, { status: failed ? 503 : 200 })
}
