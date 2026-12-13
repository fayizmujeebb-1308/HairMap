const fs = require('node:fs'), vm = require('node:vm'), ts = require('typescript'), assert = require('node:assert/strict')
function load(file, mocks = {}, extra = {}) {
  const module = { exports: {} }
  vm.runInNewContext(ts.transpileModule(fs.readFileSync(file, 'utf8'), { compilerOptions: { module: ts.ModuleKind.CommonJS, target: ts.ScriptTarget.ES2022 } }).outputText,
    { module, exports: module.exports, TextDecoder, URL, process: { env: {} }, console, require: name => name in mocks ? mocks[name] : require(name), ...extra })
  return module.exports
}
const json = load('lib/request-json.ts')
const request = (body, headers = {}) => new Request('https://fixture.invalid/api/test', { method: 'POST', headers: { origin: 'https://fixture.invalid', 'content-type': 'application/json', ...headers }, body })
async function main() {
  assert.equal((await json.readJsonObject(request('{"note":"नमस्ते 🌱"}'), 100)).note, 'नमस्ते 🌱')
  for (const body of ['null', '[]', 'true', '{']) await assert.rejects(json.readJsonObject(request(body), 100))
  await assert.rejects(json.readJsonObject(request('{"value":"' + 'a'.repeat(200) + '"}', { 'content-length': '1' }), 100))
  let canceled = false
  const stream = new ReadableStream({ start(controller) { controller.enqueue(new Uint8Array(101)) }, cancel() { canceled = true } })
  await assert.rejects(json.readJsonObject(new Request('https://fixture.invalid', { method: 'POST', body: stream, duplex: 'half' }), 100))
  assert.equal(canceled, true)
  const next = { NextResponse: { json: (body, options) => Response.json(body, options) } }
  const client = { auth: { getUser: async () => ({ data: { user: { id: 'fixture' } } }) } }
  const billing = load('app/api/billing/google-play/route.ts', {
    '@/lib/request-json': json, 'next/server': next, '@/lib/supabase/server': { createClient: async () => client },
    '@/lib/supabase/admin': {}, '@/lib/billing/play': { googlePlayProducts: new Set(['hairmap_pro_monthly']) },
  })
  assert.equal((await billing.POST(request('null'))).status, 400)
  assert.equal((await billing.POST(request('[]'))).status, 400)
  assert.equal((await billing.POST(request('{"purchaseToken":"' + 'a'.repeat(9000) + '"}'))).status, 400)
  const changes = []
  let contacted = 0
  const session = load('app/api/set-session/route.ts', {
    '@/lib/request-json': json, '@/lib/supabase/config': { AUTH_STORAGE_KEY: 'fixture' }, 'next/server': next,
    'next/headers': { cookies: async () => ({ getAll: () => [], set: (name, value, options) => changes.push({ name, value, options }) }) },
    '@supabase/ssr': { createServerClient: (_url, _key, options) => ({ auth: { setSession: async () => {
      contacted++
      options.cookies.setAll([{ name: 'fixture.1', value: '', options: { maxAge: 0 } }, { name: 'fixture', value: 'new', options: {} }])
      return { error: { message: 'private provider detail' } }
    } } }) },
  })
  assert.equal((await session.POST(request('{"access_token":42,"refresh_token":"fixture"}'))).status, 400)
  assert.equal(contacted, 0)
  const result = await session.POST(request('{"access_token":"fixture","refresh_token":"fixture"}'))
  assert.equal(result.status, 401); assert.equal((await result.text()).includes('private provider detail'), false)
  assert.equal(changes[0].options.maxAge, 0); assert.ok(changes[1].options.maxAge > 0)
  const denied = await session.POST(request('{}', { origin: 'https://other.invalid' }))
  assert.equal(denied.status, 403)
  const responses = []
  function response() {
    const jar = []
    const value = { cookies: { getAll: () => jar, set: (name, value, options) => jar.push(typeof name === 'object' ? name : { name, value, ...options }) } }
    responses.push(value); return value
  }
  const middleware = load('middleware.ts', {
    '@/lib/supabase/performance': {timedSupabaseFetch:()=>()=>{throw Error('Unexpected network in middleware test')}},
    '@/lib/supabase/config': { AUTH_STORAGE_KEY: 'fixture' },
    'next/server': { NextResponse: { next: response, redirect: response } },
    '@supabase/ssr': { createServerClient: (_url, _key, options) => ({ auth: {
      getSession: async () => { options.cookies.setAll([{ name: 'fixture', value: '', options: { maxAge: 0 } }]); return { data: null, error: null } },
    } }) },
  })
  const destination = new URL('https://fixture.invalid/account')
  const redirected = await middleware.middleware({ cookies: { getAll: () => [], set() {} }, nextUrl: { pathname: '/account', clone: () => new URL(destination) } })
  assert.equal(redirected.cookies.getAll()[0].maxAge, 0)
  console.log('Passed bounded/chunked JSON, null billing payloads, token validation, session origin checks and cookie deletion/error redaction.')
}
main().catch(error => { console.error(error); process.exitCode = 1 })
