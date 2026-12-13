const fs = require('node:fs'), vm = require('node:vm'), assert = require('node:assert/strict'), ts = require('typescript')
function load(file, imports = {}) {
  const module = { exports: {} }
  vm.runInNewContext(ts.transpileModule(fs.readFileSync(file, 'utf8'), { compilerOptions: { module: ts.ModuleKind.CommonJS, target: ts.ScriptTarget.ES2017 } }).outputText, { module, exports: module.exports, require: name => imports[name] || require(name), process, Date, Intl })
  return module.exports
}
async function main() {
  const { reminderClock, reminderIsDue } = load('lib/reminders.ts')
  const now = new Date('2026-11-17T18:20:00Z')
  assert.equal(reminderClock(now, 'Asia/Kolkata').date, '2026-11-17')
  assert.equal(reminderIsDue('23:59:00', now, 'Asia/Kolkata'), true)
  assert.equal(reminderIsDue('00:00', now, 'Asia/Kolkata'), false)
  assert.equal(reminderIsDue('18:29', now), true)
  assert.equal(reminderIsDue('18:30', now), false)
  for (const value of ['24:00', '23:60', 'x']) assert.equal(reminderIsDue(value, now), false)
  assert.equal(reminderIsDue('18:20', now, 'invalid/zone'), false)
  assert.equal(reminderClock(new Date('2026-11-17T20:00:00Z'), 'Asia/Kolkata').date, '2026-11-18')
  let payload, fail = false
  const { sendReminderEmail, escapeEmailText } = load('lib/resend.ts', { resend: { Resend: class { emails = { send: async value => { payload = value; return { error: fail ? { message: 'fixture' } : null } } } } } })
  assert.equal(escapeEmailText('<&>'), '&lt;&amp;&gt;')
  const args = { to: 'fixture@example.invalid', firstName: '<script>', treatmentName: '<img>' }
  await sendReminderEmail(args)
  assert.equal(payload.replyTo, 'hairmap.support@gmail.com')
  assert.equal(payload.subject, 'Your HairMap routine reminder')
  assert.ok(payload.html.includes('Your saved reminder for'))
  assert.ok(!payload.html.includes('Every dose counts'))
  assert.ok(!payload.html.includes('consecutive days'), 'Email must not claim an exact streak from a truncated log window')
  assert.ok(payload.html.includes('Keep a record of the routine you actually follow.'))
  assert.ok(payload.html.includes('&lt;script&gt;')); assert.ok(payload.html.includes('&lt;img&gt;'))
  assert.ok(!payload.html.includes('<script>'))
  fail = true
  await assert.rejects(sendReminderEmail(args), /delivery failed/)
  console.log('Passed reminder timezone, midnight/window boundaries, invalid input, HTML escaping, and provider error handling; no messages sent.')
}
main().catch(error => { console.error(error); process.exitCode = 1 })
