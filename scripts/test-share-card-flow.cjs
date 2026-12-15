const assert = require('node:assert/strict')
const { mount, find, text } = require('./test-collage-recovery.cjs')
async function main() {
  let builds = [], shares = 0, saves = 0, nextBuild
  const draft = { ownerId: 'synthetic-owner', collage: new Blob(['synthetic private image']), summary: { photoCount: 2 } }
  const h = mount('app/components/ShareJournalCard.tsx', { draft }, {
    '@capacitor/core': { Capacitor: { isNativePlatform: () => true, isPluginAvailable: () => true }, registerPlugin: () => ({ saveCollage: async value => { assert.equal(value.base64, 'c3ludGhldGlj'); saves++ } }) },
    '@/lib/journal-share-card': { buildJournalShareCard: async (_summary, theme, photo) => { builds.push({ theme, photo }); if (nextBuild) return nextBuild; return new File(['synthetic card'], 'card.jpg', { type: 'image/jpeg' }) }, shareJournalCard: async () => { shares++; return 'unsupported' } },
  }, { document: { documentElement: { dataset: { theme: 'midnight' } } } })
  let tree = await h.settle()
  assert.equal(find(tree, n => n.type === 'input').props.checked, false)
  assert.equal(builds.length, 0); assert.equal(shares, 0); assert.equal(saves, 0)
  const prepare = find(tree, n => n.type === 'button' && n.props.children === 'Preview my card')
  prepare.props.onClick(); prepare.props.onClick(); tree = await h.settle()
  assert.equal(builds.length, 1, 'Duplicate taps must not create duplicate cards'); assert.equal(builds[0].photo, undefined); assert.equal(builds[0].theme, 'midnight')
  assert(find(tree, n => n.props.role === 'img'))
  find(tree, n => n.type === 'button' && n.props.children === 'Share card').props.onClick(); tree = await h.settle()
  assert.equal(shares, 1); assert.equal(saves, 0, 'Unsupported sharing must not silently save or post anything'); assert.match(text(tree), /Use Save card instead/)
  find(tree, n => n.type === 'input').props.onChange({ target: { checked: true } }); tree = await h.settle()
  assert.equal(find(tree, n => n.props.role === 'img'), null, 'Changing private-photo consent discards the previous preview')
  assert.equal(h.revoked.length, 1)
  find(tree, n => n.type === 'button' && n.props.children === 'Preview my card').props.onClick(); tree = await h.settle()
  assert.equal(builds[1].photo, draft.collage, 'Photos enter the builder only after explicit opt-in')
  const save = find(tree, n => n.type === 'button' && n.props.children === 'Save card'); save.props.onClick(); save.props.onClick(); tree = await h.settle()
  assert.equal(saves, 1); assert.match(text(tree), /Card saved/)
  let resolve; nextBuild = new Promise(r => { resolve = r })
  find(tree, n => n.type === 'button' && n.props.children === 'Recreate card').props.onClick(); await h.settle(); h.unmount()
  resolve(new File(['late card'], 'card.jpg')); await new Promise(r => setTimeout(r, 0))
  assert.equal(h.revoked.length, 2, 'Existing object URLs are released and late completion does not allocate a new preview')
  console.log('Passed actual share-card flow: no automatic build/share/save, private-photo opt-in, preview reset, duplicate-tap guards, unsupported sharing without side effects, native save payload and unmount cleanup. No real sharing or Gallery write.')
}
main().catch(error => { console.error(error); process.exitCode = 1 })
