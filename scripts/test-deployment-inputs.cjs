const fs = require('node:fs')
const assert = require('node:assert/strict')
const ignore = require('ignore')
const rules = ignore().add(fs.readFileSync('.vercelignore', 'utf8'))
for (const file of ['lib/supabase/client.ts', 'lib/supabase/server.ts', 'lib/supabase/admin.ts', 'lib/supabase/config.ts']) {
  assert.ok(fs.existsSync(file), `${file} must exist`)
  assert.equal(rules.ignores(file), false, `${file} must reach the hosted build`)
}
for (const file of ['supabase/release_safety.sql', 'android/hairmap.jks', '.env.local', 'audit-verification/example.json']) {
  assert.equal(rules.ignores(file), true, `${file} must stay outside the hosted source upload`)
}
const pkg = JSON.parse(fs.readFileSync('package.json', 'utf8'))
const lock = JSON.parse(fs.readFileSync('package-lock.json', 'utf8'))
assert.equal(pkg.engines.node, '24.x')
assert.equal(lock.packages[''].engines.node, pkg.engines.node)
console.log('Passed deployment source inclusion, sensitive-file exclusions and matching Node runtime pin.')
