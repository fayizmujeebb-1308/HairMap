const fs = require('fs'), vm = require('vm'), ts = require('typescript'), assert = require('node:assert/strict')
function load(file, mocks = {}) {
  const module = { exports: {} }
  vm.runInNewContext(ts.transpileModule(fs.readFileSync(file, 'utf8'), { compilerOptions: { module: ts.ModuleKind.CommonJS, target: ts.ScriptTarget.ES2022 } }).outputText,
    { module, exports: module.exports, FormData, console, require: name => name in mocks ? mocks[name] : require(name) })
  return module.exports
}
const validation = load('lib/routine-validation.ts')
const id = '11111111-1111-4111-8111-111111111111'
const auth = { getUser: async () => ({ data: { user: { id: 'fixture-user' } } }) }
function actions(client) {
  return load('app/actions/treatment.ts', {
    '@/lib/supabase/server': { createClient: async () => client }, 'next/cache': { revalidatePath() {} },
    '@/lib/routine-validation': validation, '@/lib/tracking-timezone': { getTrackingTimezone: async () => 'Asia/Kolkata' },
  })
}
function form(values) { const data = new FormData(); for (const [key, value] of Object.entries(values)) data.set(key, value); return data }
async function main() {
  const base = { treatment_name: ' Evening care ', treatment_type: 'other', frequency: 'once_daily', dose: '', times_of_day: ['evening'], user_id: 'attacker', is_active: false }
  const normalized = validation.routineDetails(base)
  assert.equal(normalized.treatment_name, 'Evening care')
  assert.equal(normalized.user_id, undefined)
  for (const invalid of [{ ...base, times_of_day: ['once', 'evening'] }, { ...base, treatment_name: ' ' }, { ...base, dose: 'a'.repeat(121) }, { ...base, frequency: 'invalid' }]) assert.equal(validation.routineDetails(invalid), null)
  let calls = 0
  const rpc = actions({ auth, rpc: async (name, args) => {
    calls++; assert.equal(name, 'record_routine_entry'); assert.equal(args.p_stack_id, id)
    assert.equal(args.p_timezone, 'Asia/Kolkata'); assert.equal(args.treatment_name, undefined)
    return { error: null }
  } })
  assert.equal((await rpc.logDose(id, 'Forged name', 'evening')).success, true)
  assert.ok((await rpc.logDose('invalid', 'Name', 'evening')).error)
  assert.ok((await rpc.logDose(id, 'Name', 'invalid')).error)
  assert.equal(calls, 1)
  assert.ok((await actions({ auth, rpc: async () => ({ error: { message: 'private database details' } }) }).logDose(id, '', 'once')).error.includes('try again'))

  let noteRow
  const notes = actions({ auth, from: table => {
    if (table === 'treatment_stack') return { select: () => ({ eq: () => ({ eq: () => ({ single: async () => ({ data: { treatment_name: 'Saved name' }, error: null }) }) }) }) }
    return { insert: async row => { noteRow = row; return { error: null } } }
  } })
  assert.equal((await notes.logSideEffect(form({ stackItemId: id, severity: '2', notes: 'My own observation' }))).success, true)
  assert.equal(noteRow.treatment_name, 'Saved name'); assert.equal(noteRow.entry_kind, 'note'); assert.equal(noteRow.skipped, false)
  for (const severity of ['', '0', '6', '2.5']) assert.ok((await notes.logSideEffect(form({ severity }))).error)
  assert.ok((await notes.logSideEffect(form({ severity: '2', notes: 'a'.repeat(2001) }))).error)
  assert.ok((await notes.logSideEffect(form({ severity: '2', stackItemId: 'invalid' }))).error)

  let inserted = false
  const unknownQuota = actions({ auth, from: table => ({
    select: () => ({ eq: () => table === 'profiles' ? { single: async () => ({ data: { subscription_status: 'free' }, error: null }) }
      : { eq: async () => ({ count: null, error: null }) } }),
    insert: async () => { inserted = true; return { error: null } },
  }) })
  assert.ok((await unknownQuota.addToStack(form({ treatment_name: 'Care', treatment_type: 'other', frequency: 'once_daily' }))).error)
  assert.ok((await unknownQuota.applyTemplate([base])).error)
  assert.equal(inserted, false)

  let saved
  let fail = false
  const profile = load('app/actions/profile.ts', {
    '@/lib/supabase/server': { createClient: async () => ({ auth, from: () => ({ update: row => ({ eq: async (column, user) => {
      assert.equal(column, 'user_id'); assert.equal(user, 'fixture-user'); saved = row; return { error: fail ? { message: 'private failure' } : null }
    } }) }) }) }, 'next/cache': { revalidatePath() {} },
  })
  assert.equal((await profile.updateProfile(form({ first_name: ' Fayiz ', norwood_stage: '3' }))).success, true)
  assert.equal(saved.first_name, 'Fayiz'); assert.equal(saved.norwood_stage, 3)
  for (const invalid of [{ norwood_stage: '3bad' }, { gender: 'invalid' }, { first_name: 'a'.repeat(81) }]) assert.ok((await profile.updateProfile(form(invalid))).error)
  fail = true
  const failed = await profile.updateProfile(form({ first_name: 'Fixture' }))
  assert.ok(failed.error); assert.equal(failed.success, undefined); assert.equal(failed.error.includes('private failure'), false)
  let reminderSaved, reminderFail = false, lookupFail = false
  const reminder = load('app/actions/reminders.ts', {
    '@/lib/supabase/server': { createClient: async () => ({ auth, from: table => table === 'treatment_stack'
      ? { select: () => ({ eq: () => ({ eq: () => ({ eq: () => ({ single: async () => ({ data: lookupFail ? null : { treatment_name: 'Owned routine' }, error: null }) }) }) }) }) }
      : { upsert: async row => { reminderSaved = row; return { error: reminderFail ? { message: 'fixture failure' } : null } } } }) },
    '@/lib/routine-validation': validation, 'next/cache': { revalidatePath() {} },
  })
  const reminderForm = () => form({ stack_item_id: id, treatment_name: 'Forged', reminder_time: '08:00', timezone: 'Asia/Kolkata', email_enabled: 'true' })
  await reminder.saveReminder(reminderForm())
  assert.equal(reminderSaved.treatment_name, 'Owned routine')
  for (const [key, value] of [['stack_item_id', 'invalid'], ['reminder_time', '24:00'], ['timezone', 'invalid/zone'], ['email_enabled', 'false']]) {
    const data = reminderForm(); data.set(key, value); await assert.rejects(reminder.saveReminder(data))
  }
  reminderFail = true
  await assert.rejects(reminder.saveReminder(reminderForm()), /could not be saved/)
  lookupFail = true
  await assert.rejects(reminder.saveReminder(reminderForm()), /Routine not found/)
  await assert.rejects(reminder.deleteReminder('invalid'), /Invalid reminder/)
  console.log('Passed routine validation, owned-name RPC, note classification, unknown-quota rejection and profile-save failure cases.')
}
main().catch(error => { console.error(error); process.exitCode = 1 })
