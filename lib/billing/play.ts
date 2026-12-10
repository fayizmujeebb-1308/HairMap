import 'server-only'
import { createHash } from 'node:crypto'

const API_ROOT = 'https://androidpublisher.googleapis.com/androidpublisher/v3'
const ALLOWED_PRODUCTS = new Set(['hairmap_pro_weekly', 'hairmap_pro_monthly', 'hairmap_pro_yearly'])
const PACKAGE_NAME = 'com.hairmap.app2'

type GoogleSubscription = {
  subscriptionState?: string
  acknowledgementState?: string
  lineItems?: Array<{ productId?: string; expiryTime?: string }>
  externalAccountIdentifiers?: { obfuscatedExternalAccountId?: string }
}

async function accessToken(vercelOidcToken: string): Promise<string> {
  const projectNumber = process.env.GCP_PROJECT_NUMBER
  const poolId = process.env.GCP_WORKLOAD_IDENTITY_POOL_ID
  const providerId = process.env.GCP_WORKLOAD_IDENTITY_POOL_PROVIDER_ID
  const serviceAccountEmail = process.env.GCP_SERVICE_ACCOUNT_EMAIL
  if (!vercelOidcToken || !projectNumber || !poolId || !providerId || !serviceAccountEmail) {
    throw new Error('Google Play workload identity is not configured')
  }

  const audience = `//iam.googleapis.com/projects/${projectNumber}/locations/global/workloadIdentityPools/${poolId}/providers/${providerId}`
  const exchange = await fetch('https://sts.googleapis.com/v1/token', {
    method: 'POST',
    headers: { 'content-type': 'application/x-www-form-urlencoded' },
    body: new URLSearchParams({
      grant_type: 'urn:ietf:params:oauth:grant-type:token-exchange',
      audience,
      scope: 'https://www.googleapis.com/auth/cloud-platform',
      requested_token_type: 'urn:ietf:params:oauth:token-type:access_token',
      subject_token_type: 'urn:ietf:params:oauth:token-type:jwt',
      subject_token: vercelOidcToken,
    }),
    cache: 'no-store', signal: AbortSignal.timeout(15000),
  })
  if (!exchange.ok) throw new Error('Google Cloud rejected the Vercel identity token')
  const federated = await exchange.json() as { access_token?: string }
  if (!federated.access_token) throw new Error('Google Cloud did not return a federated access token')

  const impersonation = await fetch(`https://iamcredentials.googleapis.com/v1/projects/-/serviceAccounts/${encodeURIComponent(serviceAccountEmail)}:generateAccessToken`, {
    method: 'POST',
    headers: { authorization: `Bearer ${federated.access_token}`, 'content-type': 'application/json' },
    body: JSON.stringify({ scope: ['https://www.googleapis.com/auth/androidpublisher'], lifetime: '3600s' }),
    cache: 'no-store', signal: AbortSignal.timeout(15000),
  })
  if (!impersonation.ok) throw new Error('Google Cloud could not issue a Play API access token')
  const credentials = await impersonation.json() as { accessToken?: string }
  if (!credentials.accessToken) throw new Error('Google Cloud did not return a Play API access token')
  return credentials.accessToken
}

export async function verifyGooglePlaySubscription(purchaseToken: string, productId: string, userId: string, vercelOidcToken: string) {
  if (!ALLOWED_PRODUCTS.has(productId)) throw new Error('Unrecognized Google Play product')
  if (purchaseToken.length < 20 || purchaseToken.length > 4096) throw new Error('Invalid purchase token')
  const token = await accessToken(vercelOidcToken)
  const url = `${API_ROOT}/applications/${PACKAGE_NAME}/purchases/subscriptionsv2/tokens/${encodeURIComponent(purchaseToken)}`
  const response = await fetch(url, { headers: { authorization: `Bearer ${token}` }, cache: 'no-store', signal: AbortSignal.timeout(15000) })
  if (!response.ok) throw new Error('Google Play could not verify this purchase')
  const subscription = await response.json() as GoogleSubscription
  const expectedAccountId = createHash('sha256').update(userId).digest('hex')
  if (subscription.externalAccountIdentifiers?.obfuscatedExternalAccountId !== expectedAccountId) {
    throw new Error('Purchase is not linked to this HairMap account')
  }
  const item = subscription.lineItems?.find(line => line.productId === productId)
  const expiry = item?.expiryTime ? Date.parse(item.expiryTime) : 0
  // Cancelling stops renewal; it does not end an already-paid entitlement.
  const active = [
    'SUBSCRIPTION_STATE_ACTIVE',
    'SUBSCRIPTION_STATE_IN_GRACE_PERIOD',
    'SUBSCRIPTION_STATE_CANCELED',
  ].includes(subscription.subscriptionState ?? '') && expiry > Date.now()
  if (!item) throw new Error('Purchase product does not match HairMap Pro')

  if (active && subscription.acknowledgementState === 'ACKNOWLEDGEMENT_STATE_PENDING') {
    const ackUrl = `${API_ROOT}/applications/${PACKAGE_NAME}/purchases/subscriptions/${encodeURIComponent(productId)}/tokens/${encodeURIComponent(purchaseToken)}:acknowledge`
    const ack = await fetch(ackUrl, { method: 'POST', headers: { authorization: `Bearer ${token}`, 'content-type': 'application/json' }, body: '{}', cache: 'no-store', signal: AbortSignal.timeout(15000) })
    if (!ack.ok && ack.status !== 409) throw new Error('Google Play purchase acknowledgement failed')
  }
  const status = active ? 'active' : ({
    SUBSCRIPTION_STATE_ON_HOLD: 'on_hold',
    SUBSCRIPTION_STATE_PAUSED: 'paused',
    SUBSCRIPTION_STATE_PENDING: 'pending',
    SUBSCRIPTION_STATE_PENDING_PURCHASE_CANCELED: 'expired',
    SUBSCRIPTION_STATE_EXPIRED: 'expired',
    SUBSCRIPTION_STATE_CANCELED: 'expired',
  } as Record<string, string>)[subscription.subscriptionState ?? ''] ?? 'inactive'
  return { active, status, expiresAt: item.expiryTime ?? null }
}

export const googlePlayProducts = ALLOWED_PRODUCTS
