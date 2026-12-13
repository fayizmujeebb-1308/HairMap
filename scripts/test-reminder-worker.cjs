const fs = require('fs'), vm = require('vm'), ts = require('typescript'), assert = require('node:assert/strict')
function load(file, mocks = {}, extra = {}) {
  const module = { exports: {} }
  vm.runInNewContext(ts.transpileModule(fs.readFileSync(file, 'utf8'), { compilerOptions: { module: ts.ModuleKind.CommonJS, target: ts.ScriptTarget.ES2022 } }).outputText,
    { module, exports: module.exports, require: name => name in mocks ? mocks[name] : name === '@/lib/request-json' ? load('lib/request-json.ts') : require(name), Date, Intl, Map, Set, URL, Response, Request, TextDecoder, console, ...extra })
  return module.exports
}
async function check(time, reminderTime, warnings = false, schedule = {frequency:'once_daily',is_active:true}, expected = 1) {
  let emails = 0, pushes = 0
  const claimed = new Set()
  const reminder = { id: 'reminder', user_id: 'fixture', stack_item_id: 'routine', treatment_name: 'Evening care', reminder_time: reminderTime, timezone: 'Asia/Kolkata', email_enabled: true, push_enabled: !warnings, routine:schedule }
  const client = {
    auth: { admin: { getUserById: async () => ({ data: { user: { email: 'fixture@example.invalid' } } }) } },
    rpc: async (name, args) => {
      if (name === 'finish_reminder_dispatch') return { error: null }
      if (claimed.has(args.dispatch_key)) return { data: false, error: null }
      claimed.add(args.dispatch_key); return { data: true, error: null }
    },
    from(table) {
      const query = {
        select() { return this }, eq() { return this }, order() { return this }, limit(count) { assert.notEqual(count,366,'Scheduled reminders must not download a truncated historical streak'); return this }, gte() { return this }, gt() { return this },
        single: async () => ({ data: { first_name: 'Fixture', notification_medication: true, subscription_status: 'pro' }, error: null }),
        then(resolve, reject) {
          const data = table === 'reminder_settings' ? [reminder]
            : table === 'push_subscriptions' ? [{ subscription: { endpoint: 'https://127.0.0.1/private' } }]
            : table === 'treatment_logs' ? (warnings ? [{ taken_at: '2026-12-05T14:00:00Z' }] : []) : []
          return Promise.resolve({ data, error: null }).then(resolve, reject)
        },
      }
      return query
    },
  }
  class Clock extends Date { constructor(...args) { super(...(args.length ? args : [time])) } static now() { return new Date(time).getTime() } }
  const worker = load('app/api/cron/reminders/route.ts', {
    '@/lib/supabase/admin': { createAdminClient: () => client },
    '@/lib/reminders': load('lib/reminders.ts'), '@/lib/calendar': load('lib/calendar.ts'),
    '@/lib/routine-completion': load('lib/routine-completion.ts'),
    '@/lib/reminder-dispatch': load('lib/reminder-dispatch.ts'), '@/lib/push-endpoint': load('lib/push-endpoint.ts'),
    '@/lib/resend': { sendReminderEmail: async args => { assert.equal(args.streak,undefined); emails++ }, reminderSender: () => 'fixture@example.invalid', escapeEmailText: value => value },
    '@upstash/qstash': { Receiver: class { async verify(input) { assert.equal(input.url, 'https://fixture.invalid/api/cron/reminders'); return true } } },
    'web-push': { default: { setVapidDetails() {}, sendNotification: async () => { pushes++ } } },
    resend: { Resend: class { emails = { send: async () => { emails++; return { error: null } } } } },
  }, { Date: Clock, process: { env: { QSTASH_CURRENT_SIGNING_KEY: 'fixture', QSTASH_NEXT_SIGNING_KEY: 'fixture', REMINDER_FROM_EMAIL: 'fixture@example.invalid', RESEND_API_KEY: 'fixture', VAPID_SUBJECT: 'fixture', NEXT_PUBLIC_VAPID_PUBLIC_KEY: 'fixture', VAPID_PRIVATE_KEY: 'fixture' } } })
  const request = () => new Request('https://fixture.invalid/api/cron/reminders', { method: 'POST', body: '{}' })
  const first = await (await worker.POST(request())).json()
  const duplicate = await (await worker.POST(request())).json()
  assert.equal(first.accepted, expected); assert.equal(duplicate.skipped, expected); assert.equal(emails, expected); assert.equal(pushes, 0)
  if (!warnings) assert.equal(first.failed, expected) // Direct database endpoint cannot cause SSRF.
}
async function main() {
  await check('2026-12-06T02:35:00Z', '08:00:00')
  await check('2026-12-06T14:35:00Z', '08:00:00', true)
  await check('2026-12-06T02:35:00Z', '08:00:00', false, {frequency:'weekly',weekly_day:1,is_active:true}, 0)
  await check('2026-12-06T02:35:00Z', '08:00:00', false, {frequency:'weekly',weekly_day:0,is_active:true})
  await check('2026-12-06T02:35:00Z', '08:00:00', false, {frequency:'as_needed',is_active:true}, 0)
  await check('2026-12-06T02:35:00Z', '08:00:00', false, {frequency:'once_daily',is_active:false}, 0)
  console.log('Passed real worker duplicate handling, local-20:00 warnings and rejection of unsafe database push endpoints. No messages sent.')
}
main().catch(error => { console.error(error); process.exitCode = 1 })
