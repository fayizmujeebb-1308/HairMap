const fs = require('node:fs'), vm = require('node:vm'), ts = require('typescript'), assert = require('node:assert/strict'), React = require('react')
const source = ts.transpileModule(fs.readFileSync('app/(dashboard)/account/page.tsx', 'utf8'), { compilerOptions: { module: ts.ModuleKind.CommonJS, target: ts.ScriptTarget.ES2022, jsx: ts.JsxEmit.React, esModuleInterop: true } }).outputText
async function render(failedTable) {
  const queries = []
  const client = { auth: { getUser: async () => ({ data: { user: { id: 'fixture-user', email: 'fixture@example.invalid' } } }) }, from: table => {
    const query = { table, filters: [], options: null,
      select(_columns, options) { this.options = options; return this }, eq(column, value) { this.filters.push([column,value]); return this },
      single: async () => ({ data: { first_name: 'Fixture', created_at: '2026-11-01', subscription_status: 'free' }, error: table === failedTable ? {} : null }),
      then(resolve) { return Promise.resolve({ count: table === 'treatment_stack' ? 2 : 1501, data: null, error: table === failedTable ? {} : null }).then(resolve) },
    }; queries.push(query); return query
  } }
  const moduleObject = { exports: {} }
  const imports = {
    '@/lib/supabase/server': { createClient: async () => client, getRequestUser: () => client.auth.getUser(), getRequestProfile: () => client.from('profiles').single() },
    'next/navigation': { redirect() { throw Error('Unexpected redirect') } },
    'next/link': { __esModule: true, default: props => React.createElement('a', props, props.children) },
  }
  vm.runInNewContext(source, { module: moduleObject, exports: moduleObject.exports, React, Date, require: name => imports[name] || { __esModule: true, default: () => null } })
  const component = await moduleObject.exports.default()
  const html = require('react-dom/server').renderToString(component)
  return { queries, html }
}
async function main() {
  const result = await render()
  assert.ok(result.html.includes('1501'), 'Exact totals remain correct beyond a 1000-row API page')
  for (const query of result.queries.filter(query => query.table !== 'profiles')) {
    assert.equal(query.options.count, 'exact'); assert.equal(query.options.head, true)
    assert.ok(query.filters.some(([column,value]) => column === 'user_id' && value === 'fixture-user'))
  }
  const logs = result.queries.find(query => query.table === 'treatment_logs')
  assert.ok(logs.filters.some(([column,value]) => column === 'entry_kind' && value === 'completed'))
  for (const table of ['profiles','treatment_stack','treatment_logs','progress_photos']) await assert.rejects(render(table), /could not be loaded/)
  console.log('Passed actual account-page exact totals above 1000, note exclusion, owner filters and visible database failures.')
}
main().catch(error => { console.error(error); process.exitCode = 1 })
