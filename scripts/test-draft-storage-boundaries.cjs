const fs=require('node:fs'),vm=require('node:vm'),ts=require('typescript'),assert=require('node:assert/strict')
const source=ts.transpileModule(fs.readFileSync('lib/prepared-result.ts','utf8'),{compilerOptions:{module:ts.ModuleKind.CommonJS,target:ts.ScriptTarget.ES2022}}).outputText
function load(indexedDB){const m={exports:{}};vm.runInNewContext(source,{module:m,exports:m.exports,Blob,Date,Set,Map,indexedDB});return m.exports}
;(async()=>{
 let closes=0;const request={result:{close:()=>closes++}},api=load({open:()=>request})
 const reading=api.readPreparedResult('synthetic-owner'),rejected=assert.rejects(reading,/Close other HairMap tabs/)
 request.onblocked();await rejected;request.onsuccess();assert.equal(closes,1,'A connection that succeeds after rejection must be closed')
 let closed=0,removed=0;const tx={objectStore:()=>({delete:owner=>{assert.equal(owner,'synthetic-owner');removed++}})},opening={result:{close:()=>closed++,transaction:()=>tx}},store=load({open:()=>opening})
 const deleting=store.deletePreparedResult('synthetic-owner'),aborted=assert.rejects(deleting,/not removed/)
 opening.onsuccess();await Promise.resolve();assert.equal(removed,1);assert.equal(typeof tx.onabort,'function');tx.onabort();await aborted;assert.equal(closed,1)
 console.log('Passed device-storage boundaries: rejected/blocked opens close any late connection, and aborted draft deletion rejects visibly and closes its connection. Synthetic IndexedDB only.')
})().catch(e=>{console.error(e);process.exitCode=1})
