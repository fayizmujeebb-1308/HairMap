// Read-only checks. Remote mode reads the configured project's OpenAPI schema,
// never account rows, never runs a migration and never records secret values.
const fs = require('node:fs'), path = require('node:path'), cp = require('node:child_process')
const requiredFunctions = ['finish_hairmap_onboarding', 'record_routine_entry', 'claim_ai_request', 'release_ai_analysis_request', 'claim_reminder_dispatch', 'finish_reminder_dispatch']
const requiredColumns = {
  profiles: ['theme', 'google_play_subscription_status', 'paddle_subscription_status'],
  treatment_logs: ['stack_item_id', 'skipped', 'entry_kind'],
  treatment_stack: ['frequency', 'times_of_day', 'weekly_day', 'started_at'],
  push_subscriptions: ['endpoint'],
}
async function main() {
  const root = path.resolve(__dirname, '..')
  require('@next/env').loadEnvConfig(root, false, { info() {}, error() {} })
  const tracked = cp.execFileSync('git', ['ls-files', '--', '*.jks', '*.keystore'], { cwd: root, encoding: 'utf8' }).trim()
  const report = {
    checkedAt: new Date().toISOString(), scope: 'Configured local project; production identity is not established by this check',
    signingMaterialTracked: !!tracked,
    schema: { status: 'not_checked', functions: {}, columns: {} },
    releaseReady: false,
    remainingGates: ['Verify production identity, RLS, private storage and backups', 'Apply reviewed migration before dependent deployment', 'Stage and test exact build', 'Run real account, device and purchase checks', 'Finish Play setup and required closed testing'],
  }
  if (process.argv.includes('--remote-schema')) {
    const url = process.env.NEXT_PUBLIC_SUPABASE_URL
    const key = process.env.SUPABASE_SERVICE_ROLE_KEY
    if (!url || !key) report.schema.status = 'missing_local_configuration'
    else {
      const origin = new URL(url)
      if (origin.protocol !== 'https:' || !origin.hostname.endsWith('.supabase.co') || origin.username || origin.password || origin.port) throw new Error('Unexpected configured database origin')
      report.configuredHost = origin.hostname
      const headers = { apikey: key, accept: 'application/openapi+json' }
      if (key.split('.').length === 3) headers.authorization = 'Bearer ' + key
      try {
        const response = await fetch(new URL('/rest/v1/', origin), { headers, redirect: 'error', signal: AbortSignal.timeout(15000) })
        report.schema.httpStatus = response.status
        if (!response.ok) report.schema.status = 'metadata_unavailable'
        else {
          const schema = await response.json()
          for (const name of requiredFunctions) report.schema.functions[name] = !!schema.paths?.['/rpc/' + name]
          for (const [table, columns] of Object.entries(requiredColumns)) {
            report.schema.columns[table] = Object.fromEntries(columns.map(column => [column, !!schema.definitions?.[table]?.properties?.[column]]))
          }
          const present = [...Object.values(report.schema.functions), ...Object.values(report.schema.columns).flatMap(Object.values)]
          report.schema.status = present.every(Boolean) ? 'expected_metadata_present' : 'migration_or_permissions_required'
        }
      } catch { report.schema.status = 'connection_unavailable' }
    }
  }
  const date = new Intl.DateTimeFormat('en-CA', {timeZone:'Asia/Kolkata',year:'numeric',month:'2-digit',day:'2-digit'}).format(new Date())
  const target = path.join(root, 'audit-verification', `readiness-${date}.json`)
  fs.mkdirSync(path.dirname(target), { recursive: true })
  fs.writeFileSync(target, JSON.stringify(report, null, 2) + '\n')
  console.log(JSON.stringify(report, null, 2))
}
main().catch(() => { console.error('Readiness check could not complete. No database changes were attempted.'); process.exitCode = 1 })
