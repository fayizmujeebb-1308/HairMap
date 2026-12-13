const fs = require('node:fs'), vm = require('node:vm'), ts = require('typescript'), assert = require('node:assert/strict'), React = require('react')
const compile = path => ts.transpileModule(fs.readFileSync(path, 'utf8'), { compilerOptions: { module: ts.ModuleKind.CommonJS, jsx: ts.JsxEmit.React, esModuleInterop: true } }).outputText

async function checkPlan(status, { error = null, user = { id: 'owner-fixture' } } = {}) {
  const module = { exports: {} }
  const query = { select: value => { assert.equal(value, 'subscription_status'); return query }, eq: (key, value) => { assert.equal(key, 'user_id'); assert.equal(value, 'owner-fixture'); return query }, single: async () => ({ data: error ? null : { subscription_status: status }, error }) }
  vm.runInNewContext(compile('lib/billing/plan-access.ts'), { module, exports: module.exports, require: name => {
    if (name === 'react') return { cache: fn => fn }
    if (name === 'next/navigation') return { redirect: () => { throw new Error('LOGIN_REDIRECT') } }
    if (name === '@/lib/supabase/server') return { getRequestUser: async () => ({data:{user}}), getRequestProfile: () => { query.select('subscription_status').eq('user_id','owner-fixture');return query.single() } }
    throw new Error(`Unexpected dependency: ${name}`)
  } })
  return module.exports.getPlanAccess()
}

async function checkPage(path, isPro) {
  const module = { exports: {} }
  function Gate() {}
  const stopData = () => { throw new Error('PAID_DATA_STARTED') }
  vm.runInNewContext(compile(path), { module, exports: module.exports, React, require: name => {
    if (name === '@/lib/billing/tracking-page') return { withTrackingAccess: (_path, Page) => Page }
    if (name === '@/lib/billing/plan-access') return { getPlanAccess: async () => ({ isPro }) }
    if (name === '@/app/components/ProFeatureGate') return { __esModule: true, default: Gate }
    return new Proxy({ __esModule: true, default: stopData }, { get: (target, key) => key in target ? target[key] : stopData })
  } })
  const run = module.exports.default({ params: Promise.resolve({ slug: 'fixture-guide' }) })
  if (isPro) { await assert.rejects(run, /PAID_DATA_STARTED/); return }
  const tree = await run
  assert.equal(tree.type, Gate, `${path}: free request must return before private-data queries or guide content`)
}

;(async () => {
  for (const status of ['pro', 'trialing']) assert.equal((await checkPlan(status)).isPro, true)
  for (const status of ['free', 'cancelled', 'past_due', null, 'clinic', 'unknown']) assert.equal((await checkPlan(status)).isPro, false)
  await assert.rejects(checkPlan('pro', { error: {} }), /could not be checked/)
  await assert.rejects(checkPlan('free', { user: null }), /LOGIN_REDIRECT/)
  for (const page of ['progress', 'streak', 'learn', 'learn/[slug]']) {
    await checkPage(`app/(dashboard)/${page}/page.tsx`, false)
    await checkPage(`app/(dashboard)/${page}/page.tsx`, true)
  }
  console.log('Passed server entitlement checks, owner scoping, plan-error recovery, direct-route gates and Pro bypass. No live account changed.')
})().catch(error => { console.error(error); process.exitCode = 1 })
