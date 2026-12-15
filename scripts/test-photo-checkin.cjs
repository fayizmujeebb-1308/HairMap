const fs = require('node:fs'), vm = require('node:vm'), ts = require('typescript'), assert = require('node:assert/strict')
function load(file, imports = {}) {
  const module = { exports: {} }
  vm.runInNewContext(ts.transpileModule(fs.readFileSync(file, 'utf8'), { compilerOptions: { module: ts.ModuleKind.CommonJS, target: ts.ScriptTarget.ES2022, jsx: ts.JsxEmit.React } }).outputText, { module, exports: module.exports, React: require('react'), require: name => { if (!(name in imports)) throw Error(name); return imports[name] }, Date, Intl, Map, Set })
  return module.exports
}
const calendar = load('lib/calendar.ts')
const { photoCheckin } = load('lib/photo-checkin.ts', { './calendar': calendar })
const photo = (first, latest, ids = ['first', 'latest']) => ({ angle: 'front', count: 2, first: { id: ids[0], taken_at: first }, latest: { id: ids[1], taken_at: latest } })
const guide = (p, cadence = 'Every week', today = '2026-12-15', zone = 'Asia/Kolkata') => photoCheckin(p, cadence, today, zone)
assert.equal(guide([]).missing.length, 6)
assert.equal(guide([photo('2026-12-01', '2026-12-08')]).due.length, 1)
assert.equal(guide([photo('2026-12-01', '2026-12-09')]).due.length, 0)
assert.equal(guide([photo('2026-12-01', '2026-12-08')], null).due.length, 0)
assert.equal(guide([photo('2026-12-01', '2026-12-08')], 'Every two weeks').angles[0].next, '2026-12-22')
assert.equal(guide([photo('2026-01-01', '2026-01-31')], 'Every month').angles[0].next, '2026-02-28')
assert.equal(guide([photo('2024-01-01', '2024-01-31')], 'Every month').angles[0].next, '2024-02-29')
assert.equal(guide([photo('2026-11-01', '2026-12-15')]).comparable.length, 1)
for (const p of [photo(null, null), photo('bad', '2026-12-15'), photo('2026-12-15', '2026-12-15'), photo('2026-12-15', '2026-12-01'), photo('2026-12-01', '2026-12-16'), photo('2026-12-01', '2026-12-15', ['same', 'same'])]) assert.equal(guide([p]).comparable.length, 0)
// UTC midnight does not split two records on the same local calendar day.
assert.equal(guide([photo('2026-12-14T20:00:00Z', '2026-12-15T02:00:00Z')]).comparable.length, 0)
assert.equal(guide([photo('2026-12-14T17:00:00Z', '2026-12-14T20:00:00Z')]).comparable.length, 1)
const React = require('react'), { renderToStaticMarkup } = require('react-dom/server')
const View = load('app/components/PhotoCheckinGuide.tsx', { 'next/link': { default: props => React.createElement('a', props, props.children) }, '@/lib/photo-checkin': { photoCheckin } }).default
function render(photos, cadence = 'Every week') { return renderToStaticMarkup(React.createElement(View, { photos, cadence, today: '2026-12-15', timezone: 'Asia/Kolkata' })) }
assert.match(render([]), /Start with your front photo/)
assert.match(render([]), /6 of six angles still need a baseline/)
const complete = ['front', 'top', 'crown', 'hairline', 'left', 'right'].map(angle => ({ ...photo('2026-12-01', '2026-12-08'), angle }))
assert.match(render(complete), /Revisit your front photo/)
assert.match(render(complete), /6 angles are due/)
assert.match(render(complete), /6\/6 angles/)
assert.match(render(complete, null), /Choose a photo frequency/)
assert.match(render(complete.map(p => ({ ...p, latest: { ...p.latest, taken_at: null } }))), /missing or unexpected dates/)
assert.match(render(complete), /href="\/photos#photo-grid"/)
console.log('Passed check-in guidance: missing angles, due boundaries, chosen cadence, calendar-month clamping/leap years, local dates and invalid/same-day/future/reversed comparison exclusion. Synthetic records only.')
