const fs = require('fs'), path = require('path'), assert = require('node:assert/strict')
async function main() {
  const base = path.resolve('audit-verification')
  const temp = fs.mkdtempSync(path.join(base, 'template-check-'))
  const { extractTemplate } = require('@capacitor/cli/dist/util/template')
  const assets = path.resolve('node_modules/@capacitor/cli/assets')
  const archives = fs.readdirSync(assets).filter(name => name.endsWith('.tar.gz'))
  assert.ok(archives.length)
  try {
    for (const archive of archives) {
      const target = path.join(temp, archive.replace('.tar.gz', ''))
      await extractTemplate(path.join(assets, archive), target)
      assert.ok(fs.readdirSync(target).length)
    }
    console.log(`Passed extraction of ${archives.length} bundled Capacitor templates using the patched archive dependency.`)
  } finally {
    const resolved = path.resolve(temp)
    if (path.dirname(resolved) !== base || !path.basename(resolved).startsWith('template-check-')) throw new Error('Unsafe test cleanup target')
    fs.rmSync(resolved, { recursive: true, force: true })
  }
}
main().catch(error => { console.error(error); process.exitCode = 1 })
