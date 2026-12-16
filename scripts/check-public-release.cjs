// Unauthenticated GET requests only. Never follows protected-page redirects.
const fs = require('node:fs'), path = require('node:path')
async function main() {
  const origin = 'https://hair-map.vercel.app'
  const checks = await Promise.all(['/', '/try', '/pricing', '/refunds', '/privacy', '/delete-account', '/photos/history', '/api/cron/reminders', '/api/cron/google-play'].map(async route => {
    try {
      const response = await fetch(origin + route, { redirect: 'manual', signal: AbortSignal.timeout(15000) })
      const text = await response.text()
      const cron = route.startsWith('/api/cron/')
      const protectedPage = route === '/photos/history'
      const loginRedirect = protectedPage && [303, 307].includes(response.status) && new URL(response.headers.get('location') || '/', origin).pathname === '/login'
      return { route, status: response.status, passed: cron ? [401, 403].includes(response.status) : protectedPage ? loginRedirect : response.status === 200,
        ...(route === '/' ? { oldForecastClaimPresent: /10\s*(?:yr|year)[\s\S]{0,60}forecast/i.test(text), oldRestoreTitlePresent: /Track\s*(?:&amp;|&|<!-- -->)*\s*Restore Your Hair/i.test(text) } : {}),
        headers: { nosniff: response.headers.get('x-content-type-options') === 'nosniff', frameDeny: response.headers.get('x-frame-options') === 'DENY' } }
    } catch { return { route, passed: false, error: 'Public request unavailable' } }
  }))
  const report = { checkedAt: new Date().toISOString(), origin, scope: 'Public GET checks only; does not certify production migration or private flows', checks, releaseReady: false }
  fs.writeFileSync(path.resolve(__dirname, '../audit-verification/public-release.json'), JSON.stringify(report, null, 2) + '\n')
  console.log(JSON.stringify(report, null, 2))
  if (checks.some(check => !check.passed || !check.headers?.nosniff || !check.headers?.frameDeny || check.oldForecastClaimPresent || check.oldRestoreTitlePresent)) process.exitCode = 1
}
main().catch(() => { console.error('Public checks could not complete.'); process.exitCode = 1 })
