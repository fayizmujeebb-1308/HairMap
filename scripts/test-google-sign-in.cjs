const fs = require('node:fs'), vm = require('node:vm'), ts = require('typescript'), assert = require('node:assert/strict')
const source = ts.transpileModule(fs.readFileSync('lib/google-sign-in.ts', 'utf8'), { compilerOptions: { module: ts.ModuleKind.CommonJS } }).outputText
async function scenario(native, available, failure) {
  let requested, opened
  const module = { exports: {} }
  vm.runInNewContext(source, { module, exports: module.exports, window: { location: { origin: 'https://hair-map.vercel.app' } }, require: name => {
    assert.equal(name, '@capacitor/core')
    return { Capacitor: { isNativePlatform: () => native, getPlatform: () => 'android', isPluginAvailable: () => available }, registerPlugin: () => ({ openOAuth: async options => { opened = options.url } }) }
  } })
  const client = { auth: { signInWithOAuth: async options => { requested = options; return { data: { url: 'https://fixture.supabase.co/auth/v1/authorize' }, error: failure ? {} : null } } } }
  const run = module.exports.beginGoogleSignIn(client)
  if (native && !available) { await assert.rejects(run, /Update HairMap/); assert.equal(requested, undefined); return }
  if (failure) { await assert.rejects(run, /could not start/); assert.equal(opened, undefined); return }
  await run
  assert.equal(requested.options.skipBrowserRedirect, native)
  assert.equal(requested.options.redirectTo, native ? 'com.hairmap.app2://auth/callback' : 'https://hair-map.vercel.app/auth/callback')
  assert.equal(Boolean(opened), native)
}
(async () => {
  await scenario(false, false, false)
  await scenario(true, true, false)
  await scenario(true, false, false)
  await scenario(true, true, true)
  console.log('Passed web/native OAuth separation, exact app return URL, old-app recovery and provider-error handling.')
})().catch(error => { console.error(error); process.exitCode = 1 })
