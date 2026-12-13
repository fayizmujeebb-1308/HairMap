const fs = require('fs'), vm = require('vm'), ts = require('typescript'), assert = require('node:assert/strict')
function load(file, mocks, extra = {}) {
  const module = { exports: {} }
  const source = ts.transpileModule(fs.readFileSync(file, 'utf8'), { compilerOptions: { module: ts.ModuleKind.CommonJS, target: ts.ScriptTarget.ES2022 } }).outputText
  vm.runInNewContext(source, { module, exports: module.exports, require: name => name in mocks ? mocks[name] : name === '@/lib/request-json' ? load('lib/request-json.ts', {}) : require(name),
    Request, Response, ReadableStream, TextEncoder, TextDecoder, URL, AbortSignal, process: { env: {} }, console, ...extra })
  return module.exports
}
const auth = { getUser: async () => ({ data: { user: { id: 'fixture-user' } } }) }
async function main() {
  const pro = { auth, from: () => ({ select: () => ({ eq: () => ({ single: async () => ({ data: { subscription_status: 'pro' } }) }) }) }) }
  const message = 'Hello 🌱 café नमस्ते'
  const event = `data: ${JSON.stringify({ choices: [{ delta: { content: message } }] })}\r\n\r\ndata: [DONE]\n\n`
  for (const size of [1, 2, 7, 4096]) {
    const bytes = new TextEncoder().encode(event)
    const route = load('app/api/ai-coach/route.ts', {
      '@/lib/supabase/server': { createClient: async () => pro },
      '@/lib/ai-quota': { claimAIRequest: async () => ({ error: null, requestId: 'fixture' }) },
    }, { fetch: async () => new Response(new ReadableStream({ start(c) {
      for (let n = 0; n < bytes.length; n += size) c.enqueue(bytes.slice(n, n + size))
      c.close()
    } })) })
    const noConsent = await route.POST(new Request('https://fixture.invalid/api/ai-coach', { method: 'POST', headers: {origin:'https://fixture.invalid'}, body: JSON.stringify({ message: 'Help' }) }))
    assert.equal(noConsent.status, 400)
    const result = await route.POST(new Request('https://fixture.invalid/api/ai-coach', { method: 'POST', headers: { origin: 'https://fixture.invalid', 'x-hairmap-ai-consent': 'yes' }, body: JSON.stringify({ message: 'Help' }) }))
    assert.equal(result.status, 200)
    assert.equal(await result.text(), message)
    const invalid = await route.POST(new Request('https://fixture.invalid/api/ai-coach', { method: 'POST', headers: { origin:'https://fixture.invalid', 'x-hairmap-ai-consent': 'yes' }, body: 'null' }))
    assert.equal(invalid.status, 400)
  }
  let touchedData = false
  const analysis = load('app/api/ai-analysis/route.ts', {
    '@/lib/supabase/server': { createClient: async () => { touchedData = true; throw new Error('Must not access records without confirmation') } },
    '@/lib/ai-quota': {}, '@/lib/photo-overview': {}, '@/lib/activity-overview': {}, '@/lib/analysis-photos': {}, '@/lib/photos': {}, '@/lib/tracking-timezone': {},
  })
  const blocked = await analysis.POST(new Request('https://fixture.invalid/api/ai-analysis', { method: 'POST', headers:{origin:'https://fixture.invalid'} }))
  assert.equal(blocked.status, 400)
  assert.equal(touchedData, false)
  for (const fail of [false, true]) {
    const route = load('app/api/push/subscribe/route.ts', {
      '@/lib/push-endpoint': load('lib/push-endpoint.ts', {}),
      '@/lib/supabase/server': { createClient: async () => ({ auth, from: () => ({ upsert: async (_row, options) => {
        assert.equal(options.onConflict, 'user_id,endpoint'); return { error: fail ? { message: 'database down' } : null }
      } }) }) },
    })
    const body = JSON.stringify({ endpoint: 'https://fcm.googleapis.com/test', keys: { p256dh: 'A'.repeat(87), auth: 'A'.repeat(22) } })
    const response = await route.POST(new Request('https://fixture.invalid/api/push/subscribe', { method: 'POST', headers: { origin: 'https://fixture.invalid' }, body }))
    assert.equal(response.status, fail ? 503 : 200)
    const crossOrigin = await route.POST(new Request('https://fixture.invalid/api/push/subscribe', { method: 'POST', headers: { origin: 'https://other.invalid' }, body }))
    assert.equal(crossOrigin.status, 403)
  }
  let count = 0
  const free = { auth, from: table => ({
    select: () => ({ eq: () => table === 'profiles'
      ? { single: async () => ({ data: { subscription_status: 'free' } }) }
      : { eq: async () => ({ count, error: null }) } }),
    insert: async rows => { count += rows.length; return { error: null } },
  }) }
  const routines = load('app/actions/treatment.ts', { '@/lib/supabase/server': { createClient: async () => free }, 'next/cache': { revalidatePath() {} },
    '@/lib/routine-validation': load('lib/routine-validation.ts', {}), '@/lib/tracking-timezone': { getTrackingTimezone: async () => 'UTC' } })
  const template = [{ treatment_name: 'Evening routine', treatment_type: 'other', dose: '', frequency: 'once_daily', times_of_day: ['once'] }]
  assert.equal((await routines.applyTemplate(template)).error, 'UPGRADE_REQUIRED')
  assert.equal((await routines.applyTemplate(template)).error, 'UPGRADE_REQUIRED')
  assert.equal(count, 0)
  console.log('Passed fragmented Unicode streaming, malformed payloads, push persistence/origin errors, and repeated-template quota regression cases.')
}
main().catch(error => { console.error(error); process.exitCode = 1 })
