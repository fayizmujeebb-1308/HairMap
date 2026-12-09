const fs = require('fs'), vm = require('vm'), ts = require('typescript'), assert = require('node:assert/strict')
function load(file) {
  const module = { exports: {} }
  vm.runInNewContext(ts.transpileModule(fs.readFileSync(file, 'utf8'), { compilerOptions: { module: ts.ModuleKind.CommonJS, target: ts.ScriptTarget.ES2022 } }).outputText,
    { module, exports: module.exports, require, Date, Map, Set, URL, console })
  return module.exports
}
async function main() {
  const { readAllRows, photoHistoryRanges } = load('lib/history.ts')
  const history = Array.from({ length: 1205 }, (_, id) => ({ id }))
  let calls = 0
  const rows = await readAllRows(async (from, to) => { calls++; return { data: history.slice(from, to + 1), error: null } })
  assert.equal(rows.length, 1205); assert.equal(calls, 3); assert.equal(rows[1204].id, 1204)
  calls = 0
  await assert.rejects(readAllRows(async () => { calls++; return calls === 1 ? { data: history.slice(0, 500), error: null } : { data: null, error: {} } }), /could not be loaded/)
  const ranges = photoHistoryRanges([
    { id: 'b', angle: 'front', taken_at: '2026-12-06T00:00:00Z', storage_path: 'latest' },
    { id: 'a', angle: 'front', taken_at: '2026-11-01T00:00:00Z', storage_path: 'first' },
    { id: 'c', angle: 'front', taken_at: '2026-11-20T00:00:00Z', storage_path: 'middle' },
  ])
  assert.equal(ranges.front.first.storage_path, 'first'); assert.equal(ranges.front.latest.storage_path, 'latest'); assert.equal(ranges.front.count, 3)
  const { isSupportedPushEndpoint } = load('lib/push-endpoint.ts')
  for (const endpoint of ['https://127.0.0.1/private', 'https://fcm.googleapis.com:444/test', 'https://user:pass@fcm.googleapis.com/test', 'https://fcm.googleapis.com.evil.invalid/test']) assert.equal(isSupportedPushEndpoint(endpoint), false)
  assert.equal(isSupportedPushEndpoint('https://fcm.googleapis.com/test'), true)
  const { dispatchReminderOnce, reminderDispatchKey } = load('lib/reminder-dispatch.ts')
  const claimed = new Set(), outcomes = new Map()
  let sends = 0
  const client = { rpc: async (name, args) => {
    const key = args.owner_id + ':' + args.dispatch_key
    if (name === 'claim_reminder_dispatch') { if (claimed.has(key)) return { data: false, error: null }; claimed.add(key); return { data: true, error: null } }
    outcomes.set(key, args.result); return { error: null }
  } }
  const key = reminderDispatchKey('reminder:2026-12-06:20:00', 'email', 'fixture@example.invalid')
  assert.ok(!key.includes('fixture@example.invalid'))
  const results = await Promise.all(Array.from({ length: 10 }, () => dispatchReminderOnce(client, 'fixture-user', key, async () => { sends++ })))
  assert.equal(sends, 1); assert.equal(results.filter(result => result === 'skipped').length, 9)
  assert.equal(await dispatchReminderOnce(client, 'fixture-user', key + ':failure', async () => { throw new Error('Provider failed') }), 'failed')
  assert.equal(await dispatchReminderOnce(client, 'fixture-user', key + ':failure', async () => { sends++ }), 'skipped')
  await assert.rejects(dispatchReminderOnce({ rpc: async () => ({ error: {} }) }, 'fixture-user', 'bad', async () => { sends++ }), /could not be reserved/)
  assert.equal(sends, 1)
  console.log('Passed 1,205-row pagination, failed-page handling, photo endpoints, push destination rejection and duplicate/failed dispatch protection. No notifications sent.')
}
main().catch(error => { console.error(error); process.exitCode = 1 })
