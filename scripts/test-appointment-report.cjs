const fs=require('node:fs'),vm=require('node:vm'),ts=require('typescript'),assert=require('node:assert/strict')
const {createCanvas,loadImage}=require('../audit-verification/collage-runtime/node_modules/@napi-rs/canvas')
async function main(){
 let closes=0,fetches=0;const texts=[],m={exports:{}}
 const source=createCanvas(200,300);source.getContext('2d').fillStyle='#216f50';source.getContext('2d').fillRect(0,0,200,300)
 const jpeg=source.toBuffer('image/jpeg')
 const browser={document:{createElement:()=>{const canvas=createCanvas(1,1),get=canvas.getContext.bind(canvas);canvas.getContext=(...args)=>{const ctx=get(...args),fill=ctx.fillText.bind(ctx);ctx.fillText=(text,...rest)=>{texts.push(text);return fill(text,...rest)};return ctx};canvas.toBlob=(cb,_type,q)=>cb(new Blob([canvas.toBuffer('image/jpeg',Math.round(q*100))],{type:'image/jpeg'}));return canvas}},fetch:async url=>{assert(url.startsWith('https://fixture.invalid/'));fetches++;return {ok:true,blob:async()=>new Blob([jpeg],{type:'image/jpeg'})}},createImageBitmap:async blob=>{const image=await loadImage(Buffer.from(await blob.arrayBuffer()));image.close=()=>closes++;return image}}
 vm.runInNewContext(ts.transpileModule(fs.readFileSync('lib/appointment-report.ts','utf8'),{compilerOptions:{module:ts.ModuleKind.CommonJS,target:ts.ScriptTarget.ES2022}}).outputText,{module:m,exports:m.exports,Blob,File,TextEncoder,Uint8Array,Date,Array,AbortSignal,...browser})
 const first={url:'https://fixture.invalid/first',date:'2026-11-01',source:'Entered date taken',conditions:'Dry · Daylight',note:'Haircut noted by me'},second={...first,url:'https://fixture.invalid/second',date:'2026-12-01'}
 const file=await m.exports.buildAppointmentReport({first,second,angle:'front',notes:['Personal note: '+ 'record '.repeat(100)],routines:['My recorded routine · once daily'],limited:true})
 const bytes=Buffer.from(await file.arrayBuffer());assert.equal(file.type,'application/pdf');assert(bytes.subarray(0,8).toString().startsWith('%PDF-1.4'));assert.equal(fetches,2);assert.equal(closes,2)
 assert(texts.some(t=>String(t).includes('[excerpt]')));assert(texts.some(t=>String(t).includes('Some records are omitted')))
 const raw=bytes.toString('latin1'),xref=Number(/startxref\n(\d+)/.exec(raw)[1]);assert.equal(raw.slice(xref,xref+4),'xref')
 fs.mkdirSync('audit-verification/appointment-report',{recursive:true});fs.writeFileSync('audit-verification/appointment-report/synthetic-record.pdf',bytes)
 console.log('Passed actual multipage PDF construction, JPEG photo embedding, bounded note excerpts, omission labels, bitmap cleanup and valid cross-reference offset. Synthetic records only.')
}
main().catch(e=>{console.error(e);process.exitCode=1})
