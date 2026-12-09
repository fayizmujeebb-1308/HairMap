// Checks local submission files only; never uploads or alters a release.
const fs = require('node:fs'), path = require('node:path'), crypto = require('node:crypto'), sharp = require('sharp')
const root = path.resolve(__dirname, '..')
const hash = file => crypto.createHash('sha256').update(fs.readFileSync(file)).digest('hex')
async function main() {
  const listing = JSON.parse(fs.readFileSync(path.join(root, 'play-store-assets/listing-en-US.json'), 'utf8'))
  const checks = []
  const check = (name, passed, detail) => checks.push({ name, passed: !!passed, detail })
  for (const [field, limit] of [['title', 30], ['shortDescription', 80], ['fullDescription', 4000]]) {
    const length = typeof listing[field] === 'string' ? Array.from(listing[field]).length : 0
    check(field, length > 0 && length <= limit, `${length}/${limit} characters`)
  }
  check('package', listing.packageName === 'com.hairmap.app2', listing.packageName)
  for (const field of ['privacyPolicyUrl', 'accountDeletionUrl', 'websiteUrl']) {
    const url = new URL(listing[field])
    check(field, url.origin === 'https://hair-map.vercel.app', 'Expected public origin; live behavior checked separately')
  }
  for (const [name, width, height, alpha] of [['app-icon-512.png', 512, 512, true], ['feature-graphic-1024x500.png', 1024, 500, false]]) {
    const file = path.join(root, 'play-store-assets', name)
    const metadata = await sharp(file).metadata()
    check(name, metadata.format === 'png' && metadata.width === width && metadata.height === height && metadata.hasAlpha === alpha && (name !== 'app-icon-512.png' || fs.statSync(file).size <= 1024 * 1024),
      { width: metadata.width, height: metadata.height, alpha: metadata.hasAlpha, bytes: fs.statSync(file).size, sha256: hash(file) })
  }
  const folder = path.join(root, 'play-store-assets/phone-screenshots')
  const screenshots = fs.existsSync(folder) ? fs.readdirSync(folder).filter(name => /\.(png|jpe?g)$/i.test(name)) : []
  check('phoneScreenshotCount', screenshots.length >= 2 && screenshots.length <= 8, screenshots.length)
  for (const name of screenshots) {
    const file = path.join(folder, name), m = await sharp(file).metadata()
    const minimum = Math.min(m.width, m.height), maximum = Math.max(m.width, m.height)
    check(`screenshot:${name}`, ['png', 'jpeg'].includes(m.format) && !m.hasAlpha && minimum >= 320 && maximum <= 3840 && maximum <= 2.3 * minimum && fs.statSync(file).size <= 8 * 1024 * 1024,
      { width: m.width, height: m.height, bytes: fs.statSync(file).size, sha256: hash(file) })
  }
  const native = fs.readFileSync(path.join(root, 'android/app/build.gradle'), 'utf8')
  const versionCode = Number(native.match(/versionCode\s+(\d+)/)?.[1])
  const bundle = path.join(root, 'android/app/build/outputs/bundle/release/app-release.aab')
  const report = {
    checkedAt: new Date().toISOString(), scope: 'Local store assets; no submission performed', checks,
    localAssetsValid: checks.every(item => item.passed), releaseReady: false,
    native: { sourceVersionCode: versionCode, lastConsoleVersionCodeObserved: 3,
      requiresUnusedVersionForNextUpload: versionCode <= 3,
      existingBundleSha256: fs.existsSync(bundle) ? hash(bundle) : null,
      existingBundleVersionVerified: false,
      artifactWarning: 'Source version is not evidence of the existing bundle version. Verify the final signed bundle before upload.' },
    unverified: ['Screenshot authenticity and personal-data review', 'Final deployed app matches listing', 'Live privacy and deletion behavior', 'Production database, device and purchase tests', 'Console declarations, account eligibility and closed testing'],
    references: ['https://support.google.com/googleplay/android-developer/answer/9866151'],
  }
  fs.writeFileSync(path.join(root, 'audit-verification/store-package.json'), JSON.stringify(report, null, 2) + '\n')
  console.log(JSON.stringify(report, null, 2))
  if (process.argv.includes('--require-ready') && !report.localAssetsValid) process.exitCode = 1
}
main().catch(error => { console.error('Store package check failed:', error.message); process.exitCode = 1 })
