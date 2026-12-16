const fs = require('node:fs'), vm = require('node:vm'), ts = require('typescript'), assert = require('node:assert/strict'), React = require('react')
const compile = file => ts.transpileModule(fs.readFileSync(file, 'utf8'), { compilerOptions: { module: ts.ModuleKind.CommonJS, target: ts.ScriptTarget.ES2022, jsx: ts.JsxEmit.React } }).outputText
function load(file, imports = {}) { const m = { exports: {} }; vm.runInNewContext(compile(file), { module: m, exports: m.exports, React, Date, Intl, Set, Map, URLSearchParams, require: name => { if (!(name in imports)) throw Error(name); return imports[name] } }); return m.exports }
const history = load('lib/photo-history.ts')
const uuid = n => `11111111-1111-4111-8111-${String(n).padStart(12, '0')}`
const owner = 'synthetic-owner', rows = Array.from({ length: 37 }, (_, n) => ({ id: uuid(n + 1), user_id: owner, angle: 'front', taken_at: n < 5 ? null : `2026-12-${String(1 + Math.floor(n / 4)).padStart(2, '0')}T12:00:00.${String(n % 4).padStart(6, '0')}Z`, storage_path: `${owner}/${n}.jpg` }))
rows.push({ ...rows[0], id: uuid(99), user_id: 'another-owner' }, { ...rows[0], id: uuid(100), angle: 'crown' })
const ordered = values => [...values].sort((a, b) => a.taken_at === b.taken_at ? a.id.localeCompare(b.id) : a.taken_at === null ? 1 : b.taken_at === null ? -1 : b.taken_at.localeCompare(a.taken_at))
let fail = false, calls = []
const client = { from(table) {
  assert.equal(table, 'progress_photos')
  let data = [...rows], equal = [], max, isPair = false, orders = []
  const query = {
    select(fields) { assert.equal(fields, 'id,angle,taken_at,storage_path,captured_on,photo_conditions,notes'); return this },
    eq(k, v) { equal.push([k, v]); data = data.filter(row => row[k] === v); return this },
    order(k, options) { orders.push([k, options]); return this },
    limit(n) { max = n; assert([2, 13].includes(n)); return this },
    is(k, v) { data = data.filter(row => row[k] === v); return this },
    gt(k, v) { data = data.filter(row => row[k] > v); return this },
    in(k, values) { isPair = true; assert(values.length <= 2); data = data.filter(row => values.includes(row[k])); return this },
    or(expression) {
      const match = /^taken_at\.lt\.([^,]+),and\(taken_at\.eq\.([^,]+),id\.gt\.([0-9a-f-]+)\),taken_at\.is\.null$/.exec(expression)
      assert(match, 'Only the bounded timestamp/id cursor expression is accepted'); assert.equal(match[1], match[2])
      data = data.filter(row => !row.taken_at || row.taken_at < match[1] || (row.taken_at === match[1] && row.id > match[3])); return this
    },
    then(resolve) {
      assert(equal.some(([k, v]) => k === 'user_id' && v === owner)); assert(equal.some(([k, v]) => k === 'angle' && v === 'front'))
      if (!isPair) { assert.equal(orders[0][0], 'taken_at'); assert.equal(orders[0][1].ascending, false); assert.equal(orders[0][1].nullsFirst, false); assert.equal(orders[1][1].ascending, true) }
      calls.push({ isPair, max }); return Promise.resolve({ data: ordered(data).slice(0, max), error: fail ? {} : null }).then(resolve)
    },
  }; return query
} }
async function main() {
  assert.equal(history.historyCursorDate('2026-12-01T12:00:00.123456+00:00'), '2026-12-01T12:00:00.123456Z')
  assert.equal(history.historyCursorDate('2026-02-30T12:00:00Z'), null)
  for (const malicious of ['x),user_id.neq.owner', ['front'], '<script>']) { const parsed = history.historySelection({ angle: malicious, first: malicious, cursor: malicious, before: malicious }); assert.equal(parsed.angle, 'front'); assert.equal(parsed.first, null); assert.equal(parsed.cursor, null) }
  const seen = []; let input = {}, page
  do {
    page = await history.readPhotoHistory(client, owner, input)
    assert(page.photos.length <= 12); seen.push(...page.photos.map(p => p.id))
    const last = page.photos.at(-1)
    input = { cursor: last.id, before: last.taken_at ?? 'undated' }
  } while (page.hasOlder)
  assert.deepEqual(seen, ordered(rows.filter(r => r.user_id === owner && r.angle === 'front')).map(r => r.id), 'Every owned row must appear exactly once across ties, microseconds and null dates')
  const pair = await history.readPhotoHistory(client, owner, { first: uuid(1), second: uuid(99) })
  assert.equal(pair.selected.length, 1, 'Another owner cannot be selected by UUID')
  const wrongAngle = await history.readPhotoHistory(client, owner, { first: uuid(100), second: uuid(1) }); assert.equal(wrongAngle.selected.length, 1)
  const href = history.historyHref(pair.selection, { before: 'undated', cursor: uuid(5) }); assert(href.includes('first=' + uuid(1))); assert(href.includes('second=' + uuid(99)))
  fail = true; await assert.rejects(history.readPhotoHistory(client, owner, {}), /could not be loaded/); fail = false
  const calendar = load('lib/calendar.ts')
  const imports = { '@/app/components/PhotoRecordEditor':{default:'editor'},'@/app/components/ComparisonContext':{default:'context'},react:React,'next/link': { default: 'a' }, '@/app/components/HistoryPhotoPreview': { default: 'preview' }, '@/app/components/PhotoComparisonSlider': { default: 'comparison' }, '@/lib/billing/tracking-page': { withTrackingAccess: (_p, Page) => Page }, '@/lib/supabase/server': { createClient: async () => client, getRequestUser: async () => ({ data: { user: { id: owner } } }) }, 'next/navigation': { redirect: () => { throw Error('LOGIN') } }, '@/lib/photo-history': history, '@/lib/photos': { signedPhotoUrls: async (_c, id, paths) => { assert.equal(id, owner); assert(paths.length <= 14); assert(paths.every(p => p.startsWith(owner + '/'))); return new Map(paths.map(p => [p, 'https://fixture.invalid/' + p])) } }, '@/lib/tracking-timezone': { getTrackingTimezone: async () => 'Asia/Kolkata' }, '@/lib/calendar': calendar }
  const Page = load('app/(dashboard)/photos/history/page.tsx', imports).default
  function elements(node) { if (!node || typeof node !== 'object') return []; return [node, ...React.Children.toArray(node.props?.children).flatMap(elements)] }
  const valid = await Page({ searchParams: Promise.resolve({ first: uuid(6), second: uuid(33) }) })
  assert.equal(elements(valid).filter(el => el.type === 'comparison').length, 1)
  const sameDay = await Page({ searchParams: Promise.resolve({ first: uuid(6), second: uuid(7) }) })
  assert.equal(elements(sameDay).filter(el => el.type === 'comparison').length, 0)
  const reverse = await Page({ searchParams: Promise.resolve({ first: uuid(33), second: uuid(6) }) })
  assert.equal(elements(reverse).filter(el => el.type === 'comparison').length, 0)
  let failedUrl = null, refreshes = 0
  const Preview = load('app/components/HistoryPhotoPreview.tsx', { react: { useState: () => [failedUrl, value => { failedUrl = value }], useTransition: () => [false, fn => fn()] }, 'next/image': { default: 'image' }, 'next/navigation': { useRouter: () => ({ refresh: () => refreshes++ }) } }).default
  const renderPreview = url => Preview({ url, alt: 'Synthetic photo' })
  elements(renderPreview('https://fixture.invalid/old.jpg')).find(el => el.type === 'image').props.onError()
  const unavailable = renderPreview('https://fixture.invalid/old.jpg')
  assert.equal(elements(unavailable).filter(el => el.type === 'image').length, 0)
  elements(unavailable).find(el => el.type === 'button').props.onClick(); assert.equal(refreshes, 1)
  assert.equal(elements(renderPreview('https://fixture.invalid/new.jpg')).filter(el => el.type === 'image').length, 1, 'A failed old URL must not hide the refreshed preview')
  console.log('Passed bounded owned history queries, cross-owner/angle rejection, cursor injection checks, exact paging across ties/microseconds/undated rows, preserved selections, visible query failures and actual-page comparison date guards. Synthetic records only.')
}
main().catch(error => { console.error(error); process.exitCode = 1 })
