// The original audit evidence is preserved in fault-probes-2026-12-06.json.
// Run the maintained regression cases against the repaired handlers instead
// of overwriting that historical baseline.
const { spawnSync } = require('node:child_process')
const path = require('node:path')
const result = spawnSync(process.execPath, [path.join(__dirname, 'test-release-safety.cjs')], { stdio: 'inherit', cwd: path.resolve(__dirname, '..') })
process.exitCode = result.status ?? 1
