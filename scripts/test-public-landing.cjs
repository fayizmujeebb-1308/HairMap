const fs = require('node:fs')
const vm = require('node:vm')
const ts = require('typescript')
const React = require('react')
const assert = require('node:assert/strict')

function load(file, modules) {
  const module = { exports: {} }
  const source = ts.transpileModule(fs.readFileSync(file, 'utf8'), {
    compilerOptions: { module: ts.ModuleKind.CommonJS, jsx: ts.JsxEmit.React, esModuleInterop: true },
  }).outputText
  vm.runInNewContext(source, { module, exports: module.exports, React, URL, require: name => {
    assert.ok(name in modules, 'Unexpected dependency: ' + name)
    return modules[name]
  } })
  return module.exports
}

async function main() {
  const Landing = load('app/page.tsx', { 'next/link': { __esModule: true, default: () => null } }).default
  assert.equal(Landing().type, 'main')

  const { middleware } = load('middleware.ts', {
    'next/server': { NextResponse: { next: () => null, redirect: url => url.pathname } },
    '@supabase/ssr': { createServerClient: () => { throw Error('Root must not call Supabase') } },
    '@/lib/supabase/config': { AUTH_STORAGE_KEY: 'hairmap-session' },
    '@/lib/supabase/performance': {},
  })
  const url = new URL('https://fixture.invalid/')
  const route = values => middleware({
    url: String(url), nextUrl: url,
    cookies: { get: key => key in values ? { value: values[key] } : undefined },
  })
  assert.equal(await route({}), null)
  assert.equal(await route({ 'hairmap-session-code-verifier': 'fixture' }), null)
  assert.equal(await route({ 'hairmap-session': 'fixture' }), '/dashboard')
  assert.equal(await route({ 'hairmap-session.0': 'fixture' }), '/dashboard')
  assert.equal(await route({ 'hairmap-app-launch': '1' }), '/dashboard')
  assert.equal(await route({ 'hairmap-app-launch': 'paywall', 'hairmap-session': 'fixture' }), '/upgrade')
  console.log('Passed static landing and cookie-based routing without a Supabase call.')
}
main().catch(error => { console.error(error); process.exitCode = 1 })
