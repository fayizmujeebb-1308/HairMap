const fs = require('node:fs'), vm = require('node:vm'), assert = require('node:assert/strict')
async function main() {
  const handlers = {}, removed = [], notices = [], opened = [], navigated = [], precached = []
  let focused = 0, claimed = 0
  const context = {
    URL, fetch: async () => { throw Error('offline fixture') },
    self: { location: { origin: 'https://fixture.invalid' }, addEventListener: (name, handler) => { handlers[name] = handler }, skipWaiting() {},
      clients: { claim: () => { claimed++ } }, registration: { showNotification: async (title, options) => { notices.push({ title, ...options }) } } },
    clients: { matchAll: async () => [
      { url: 'https://other.invalid/?next=https://fixture.invalid', focus: async () => { throw Error('Must not focus other origins') } },
      { url: 'https://fixture.invalid/dashboard', navigate: async url => { navigated.push(url) }, focus: async () => { focused++ } },
    ], openWindow: async url => { opened.push(url) } },
    caches: { open: async () => ({addAll:async urls=>precached.push(...urls)}), keys: async () => ['hairmap-v2', 'hairmap-v3', 'hairmap-v4', 'unrelated-app-cache'], delete: async name => { removed.push(name) }, match: async () => new Response('offline fixture') },
  }
  vm.runInNewContext(fs.readFileSync('public/sw.js', 'utf8'), context)
  async function event(name, properties = {}) {
    let pending
    handlers[name]({ ...properties, waitUntil: value => { pending = value } })
    await pending
  }
  await event('install')
  assert.deepEqual(precached, ['/offline','/manifest.json'])
  await event('activate')
  assert.deepEqual(removed, ['hairmap-v2','hairmap-v3']); assert.equal(claimed, 1)
  for (const url of ['https://other.invalid/phish', '//other.invalid/phish', 'javascript:alert(1)', 'https://user:password@fixture.invalid/log']) {
    await event('push', { data: { json: () => ({ title: 'Reminder', body: 'Routine', url }) } })
    assert.equal(notices.at(-1).data.url, 'https://fixture.invalid/log')
  }
  await event('push', { data: { json: () => { throw Error('malformed') } } })
  assert.equal(notices.at(-1).title, 'HairMap')
  await event('push', { data: { json: () => ({ title: 'x'.repeat(150), body: 123, url: '/log?from=reminder' }) } })
  assert.equal(notices.at(-1).title.length, 100); assert.equal(notices.at(-1).body, '')
  assert.equal(notices.at(-1).data.url, 'https://fixture.invalid/log?from=reminder')
  await event('notificationclick', { notification: { close() {}, data: { url: 'https://other.invalid' } } })
  assert.deepEqual(navigated, ['https://fixture.invalid/log']); assert.equal(focused, 1); assert.equal(opened.length, 0)
  for (const request of [{ method: 'POST', url: 'https://fixture.invalid/api/account/delete' }, { method: 'GET', url: 'https://other.invalid/' }]) {
    handlers.fetch({ request, respondWith: () => { throw Error('Must not intercept this request') } })
  }
  for(const path of ['/photos?_rsc=fixture','/api/billing/status','/_next/static/chunk.js','/manifest.json?dynamic=1']) {
    handlers.fetch({request:{method:'GET',url:'https://fixture.invalid'+path,mode:'cors'},respondWith:()=>{throw Error('Dynamic/app requests must skip CacheStorage')}})
  }
  let offline
  handlers.fetch({ request: { method: 'GET', url: 'https://fixture.invalid/log', mode: 'navigate' }, respondWith: promise => { offline = promise } })
  assert.equal(await (await offline).text(), 'offline fixture')
  console.log('Passed service worker origin-bound notifications, malformed payloads, safe cache cleanup and offline navigation; no browser or provider used.')
}
main().catch(error => { console.error(error); process.exitCode = 1 })
