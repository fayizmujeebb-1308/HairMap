import 'server-only'
import { createHmac, timingSafeEqual } from 'node:crypto'

export function paddleAccountData(userId: string) {
  const secret = process.env.PADDLE_WEBHOOK_SECRET
  if (!secret) return null
  return {
    hairmap_user_id: userId,
    hairmap_account_signature: createHmac('sha256', secret).update(`hairmap-checkout-v1:${userId}`).digest('hex'),
  }
}

export function verifiedPaddleUserId(customData: unknown): string | null {
  if (!customData || typeof customData !== 'object') return null
  const data = customData as Record<string, unknown>
  const userId = data.hairmap_user_id
  const signature = data.hairmap_account_signature
  if (typeof userId !== 'string' || !/^[a-f\d]{8}-[a-f\d]{4}-[a-f\d]{4}-[a-f\d]{4}-[a-f\d]{12}$/i.test(userId)) return null
  if (typeof signature !== 'string' || !/^[a-f\d]{64}$/i.test(signature)) return null
  const expected = paddleAccountData(userId)
  return expected && timingSafeEqual(Buffer.from(signature, 'hex'), Buffer.from(expected.hairmap_account_signature, 'hex')) ? userId : null
}
