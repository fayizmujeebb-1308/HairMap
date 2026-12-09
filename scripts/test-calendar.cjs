const fs = require('fs'), vm = require('vm'), ts = require('typescript'), assert = require('node:assert/strict')
const moduleValue = { exports: {} }
vm.runInNewContext(ts.transpileModule(fs.readFileSync('lib/calendar.ts', 'utf8'), { compilerOptions: { module: ts.ModuleKind.CommonJS } }).outputText,
  { module: moduleValue, exports: moduleValue.exports, Intl, Date, Map, Set })
const { calendarDay, shiftDay, recentDays, currentStreak } = moduleValue.exports
assert.equal(calendarDay('2026-12-06T20:00:00Z', 'Asia/Kolkata'), '2026-12-07')
assert.equal(calendarDay('2026-12-06T01:00:00Z', 'America/Los_Angeles'), '2026-12-05')
assert.equal(shiftDay('2026-03-09', -1), '2026-03-08')
assert.equal(shiftDay('2026-01-01', -1), '2025-12-31')
assert.equal(calendarDay('2026-03-08T09:59:00Z', 'America/Los_Angeles'), '2026-03-08')
assert.equal(calendarDay('2026-03-08T10:01:00Z', 'America/Los_Angeles'), '2026-03-08')
assert.equal(currentStreak(new Set(['2026-12-05', '2026-12-06']), '2026-12-07'), 2)
assert.equal(currentStreak(new Set(['2026-12-05']), '2026-12-07'), 0)
assert.equal(recentDays('2026-12-07', 28).length, 28)
console.log('Passed local-midnight, DST, year boundary and current-streak calendar cases.')
