const fs = require('node:fs'), vm = require('node:vm'), ts = require('typescript'), assert = require('node:assert/strict')
const { createCanvas, loadImage } = require('../audit-verification/collage-runtime/node_modules/@napi-rs/canvas')
const compile = file => ts.transpileModule(fs.readFileSync(file, 'utf8'), { compilerOptions: { module: ts.ModuleKind.CommonJS, target: ts.ScriptTarget.ES2022 } }).outputText
function load(file, imports = {}, extra = {}) { const m = { exports: {} }; vm.runInNewContext(compile(file), { module: m, exports: m.exports, Blob, File, Date, Error, require: name => { if (!(name in imports)) throw Error(name); return imports[name] }, ...extra }); return m.exports }
async function main() {
  const themes = load('lib/themes.ts'), texts = []; let decoded = 0, closed = 0, shareCalls = 0, mode = 'share'
  const navigator = { canShare: () => mode !== 'unsupported', share: async options => { shareCalls++; assert.equal(options.files.length, 1); if (mode === 'cancel') { const e = new Error('cancelled'); e.name = 'AbortError'; throw e } if (mode === 'error') throw Error('blocked') } }
  const card = load('lib/journal-share-card.ts', { './themes': themes }, { navigator, document: { createElement: tag => {
    assert.equal(tag, 'canvas'); const c = createCanvas(1, 1), get = c.getContext.bind(c)
    c.getContext = (...args) => { const ctx = get(...args), fill = ctx.fillText.bind(ctx); ctx.fillText = (text, ...rest) => { texts.push(text); return fill(text, ...rest) }; return ctx }
    c.toBlob = (cb, _type, quality) => cb(new Blob([c.toBuffer('image/jpeg', Math.round(quality * 100))], { type: 'image/jpeg' })); return c
  } }, createImageBitmap: async blob => { decoded++; const image = await loadImage(Buffer.from(await blob.arrayBuffer())); image.close = () => closed++; return image } })
  const summary = { photoCount: 4, angleCount: 2, daysCovered: 28, dateCount: 4, comparisonCount: 2, firstDate: '2026-11-01', lastDate: '2026-11-29' }
  const samples = []
  for (const theme of ['botanical', 'editorial', 'midnight']) {
    const file = await card.buildJournalShareCard(summary, theme); samples.push(file)
    const image = await loadImage(Buffer.from(await file.arrayBuffer())); assert.equal(image.width, 1080); assert.equal(image.height, 1080); assert.equal(file.type, 'image/jpeg')
  }
  assert.equal(decoded, 0, 'Default cards never decode any private photo')
  assert(!texts.some(text => String(text).includes('2026-11')), 'Default cards never print exact journal dates')
  assert(texts.includes('hair-map.vercel.app')); assert.equal(shareCalls, 0, 'Generating cards never shares them')
  const source = createCanvas(200, 300); source.getContext('2d').fillRect(0, 0, 200, 300)
  const withPhoto = await card.buildJournalShareCard(summary, 'midnight', new Blob([source.toBuffer('image/jpeg')], { type: 'image/jpeg' }))
  assert.equal(decoded, 1); assert.equal(closed, 1); assert.equal((await loadImage(Buffer.from(await withPhoto.arrayBuffer()))).height, 1440)
  assert.equal(await card.shareJournalCard(samples[0]), 'shared')
  mode = 'unsupported'; assert.equal(await card.shareJournalCard(samples[0]), 'unsupported'); assert.equal(shareCalls, 1)
  mode = 'cancel'; assert.equal(await card.shareJournalCard(samples[0]), 'cancelled')
  mode = 'error'; await assert.rejects(card.shareJournalCard(samples[0]), /save the card instead/)
  fs.mkdirSync('audit-verification/share-cards', { recursive: true })
  for (let i = 0; i < samples.length; i++) fs.writeFileSync(`audit-verification/share-cards/synthetic-${i}.jpg`, Buffer.from(await samples[i].arrayBuffer()))
  console.log('Passed actual JPEG share cards in all three palettes, private-photo exclusion by default, no exact dates by default, opt-in image resource cleanup, no automatic sharing, Web Share success/cancellation/unsupported/error handling. Synthetic images only.')
}
main().catch(error => { console.error(error); process.exitCode = 1 })
