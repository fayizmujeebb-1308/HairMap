const fs=require('node:fs'),vm=require('node:vm'),ts=require('typescript'),assert=require('node:assert/strict')
function load(file,imports={}){const m={exports:{}};vm.runInNewContext(ts.transpileModule(fs.readFileSync(file,'utf8'),{compilerOptions:{module:ts.ModuleKind.CommonJS,target:ts.ScriptTarget.ES2022}}).outputText,{module:m,exports:m.exports,Date,Error,Object,require:n=>{if(!(n in imports))throw Error(n);return imports[n]}});return m.exports}
const details=load('lib/photo-details.ts'),calendar=load('lib/calendar.ts')
const id='11111111-2222-4333-8444-555555555555'
function form(date='2026-12-01'){const f=new FormData();for(const [key,value] of Object.entries({captured_on:date,notes:'A haircut',hair:'Dry',lighting:'Daylight',camera:'Rear camera',styling:'Unknown'}))f.set(key,value);return f}
async function main(){
 const valid=details.photoDetails(form(),'2026-12-16');assert.equal(valid.captured_on,'2026-12-01');assert.equal(valid.photo_conditions.hair,'Dry');assert.equal(valid.photo_conditions.styling,undefined)
 assert.equal(details.photoDetails(form(''),'2026-12-16').captured_on,null)
 for(const date of ['2026-02-30','2027-01-01','1899-12-31','x'])assert.throws(()=>details.photoDetails(form(date),'2026-12-16'),/valid date/)
 const invalid=form();invalid.set('camera','<script>');assert.throws(()=>details.photoDetails(invalid,'2026-12-16'),/listed photo/)
 const long=form();long.set('notes','a'.repeat(1001));assert.throws(()=>details.photoDetails(long,'2026-12-16'),/1,000/)
 let mode='pro',writes=0,filters=[]
 const client={auth:{getUser:async()=>({data:{user:mode==='guest'?null:{id:'owner'}},error:null})},from:table=>{
  const q={select:()=>q,eq:(key,value)=>{filters.push([table,key,value]);return q},single:async()=>({data:{subscription_status:mode},error:mode==='error'?{}:null}),update:value=>{assert.equal(value.captured_on,'2026-12-01');assert(!('user_id' in value));writes++;return q},maybeSingle:async()=>({data:mode==='missing'?null:{id},error:null})};return q
 }}
 const action=load('app/actions/photo-details.ts',{'@/lib/supabase/server':{createClient:async()=>client},'next/cache':{revalidatePath:()=>{}},'@/lib/tracking-timezone':{getTrackingTimezone:async()=>'Asia/Kolkata'},'@/lib/calendar':calendar,'@/lib/photo-details':details})
 for(mode of ['guest','free','error'])assert((await action.updatePhotoDetails(id,form())).error)
 assert.equal(writes,0);mode='pro';assert((await action.updatePhotoDetails(id,form())).success);assert.equal(writes,1)
 assert(filters.some(([table,key,value])=>table==='progress_photos'&&key==='user_id'&&value==='owner'));assert(filters.some(([table,key,value])=>table==='progress_photos'&&key==='id'&&value===id))
 console.log('Passed capture-date/condition validation, blank and future/invalid dates, bounded notes, fail-closed plan checks and owned-only photo edits. Synthetic data only.')
}
main().catch(e=>{console.error(e);process.exitCode=1})
