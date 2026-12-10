const fs=require('node:fs'),vm=require('node:vm'),ts=require('typescript'),assert=require('node:assert/strict'),crypto=require('node:crypto')
const {createCanvas,loadImage}=require('../audit-verification/collage-runtime/node_modules/@napi-rs/canvas')
const {indexedDB}=require('../audit-verification/collage-runtime/node_modules/fake-indexeddb')
function load(file,mocks={},extra={}){const module={exports:{}};vm.runInNewContext(ts.transpileModule(fs.readFileSync(file,'utf8'),{compilerOptions:{module:ts.ModuleKind.CommonJS,target:ts.ScriptTarget.ES2022}}).outputText,{module,exports:module.exports,Blob,File,Date,Set,Map,Promise,indexedDB,structuredClone,require:n=>mocks[n]||require(n),...extra});return module.exports}
;(async()=>{
 let closed=0
 const browser={document:{createElement:tag=>{assert.equal(tag,'canvas');const canvas=createCanvas(1,1);canvas.toBlob=(cb,_mime,quality)=>cb(new Blob([canvas.toBuffer('image/jpeg',Math.round(quality*100))],{type:'image/jpeg'}));return canvas}},createImageBitmap:async file=>{const image=await loadImage(Buffer.from(await file.arrayBuffer()));image.close=()=>{closed++};return image}}
 const store=load('lib/prepared-result.ts')
 const photo=load('lib/photo-upload.ts',{},browser)
 const collage=load('lib/journal-collage.ts',{'@/lib/photo-upload':photo,'@/lib/prepared-result':store},browser)
 const file=color=>{const c=createCanvas(200,300);const ctx=c.getContext('2d');ctx.fillStyle=color;ctx.fillRect(0,0,200,300);return new File([c.toBuffer('image/png')],'synthetic.png',{type:'image/png'})}
 const photos=[{date:'2026-01-15',angle:'Front',file:file('#0000ff')},{date:'2026-01-01',angle:'Front',file:file('#ff0000')}],messages=[]
 const result=await collage.buildJournalCollage('owner-A',photos,message=>messages.push(message))
 assert.equal(result.summary.photoCount,2);assert.equal(result.summary.daysCovered,14);assert.equal(result.summary.comparisonCount,1);assert.equal(result.summary.dateCount,2);assert.equal(closed,4)
 const output=await loadImage(Buffer.from(await result.collage.arrayBuffer())),pixels=createCanvas(output.width,output.height),ctx=pixels.getContext('2d');ctx.drawImage(output,0,0)
 const first=ctx.getImageData(324,421,1,1).data,last=ctx.getImageData(940,421,1,1).data
 assert.ok(first[0]>180&&first[2]<80,'earliest red photo is genuinely rendered first')
 assert.ok(last[2]>180&&last[0]<80,'later blue photo is genuinely rendered second')
 assert.equal(messages.length,3)
 await store.savePreparedResult(result)
 assert.equal(await store.readPreparedResult('owner-B'),null,'another account never receives this draft')
 const reloaded=load('lib/prepared-result.ts'),restored=await reloaded.readPreparedResult('owner-A')
 assert.equal(crypto.createHash('sha256').update(Buffer.from(await restored.collage.arrayBuffer())).digest('hex'),crypto.createHash('sha256').update(Buffer.from(await result.collage.arrayBuffer())).digest('hex'),'checkout/reload reveals the exact saved JPEG without regenerating it')
 assert.equal(await store.readPreparedResult('owner-A',result.createdAt+store.RESULT_TTL+1),null)
 assert.equal(await store.readPreparedResult('owner-A'),null)
 const baseline=store.summarizeJournal([{date:'2026-01-01',angle:'Top'}]);assert.equal(baseline.daysCovered,0);assert.equal(baseline.comparisonCount,0)
 assert.throws(()=>store.summarizeJournal([{date:'2026-02-30',angle:'Front'}]),/valid date/)
 assert.throws(()=>store.summarizeJournal([{date:'2099-01-01',angle:'Front'}]),/future/)
 assert.throws(()=>store.summarizeJournal(Array.from({length:7},()=>({date:'2026-01-01',angle:'Front'}))),/six photos/)
 console.log('Passed real JPEG collage pixels/order, date calculations, closed image resources, account-isolated IndexedDB persistence, exact post-checkout reload, expiration and baseline/invalid-date cases. Synthetic images only.')
})().catch(e=>{console.error(e);process.exitCode=1})
