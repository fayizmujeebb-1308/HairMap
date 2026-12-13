const fs=require('node:fs'),vm=require('node:vm'),assert=require('node:assert/strict'),ts=require('typescript')
const userId='11111111-2222-4333-8444-555555555555',email='fixture@example.invalid'
async function run(options={}) {
 const events=[],cleared=[]
 const admin={storage:{from:()=>({
  list:async(folder,{offset})=>{
   events.push(['list',folder,offset])
   if(options.listError)return {data:null,error:{}}
   if(folder.endsWith('/front'))return {data:[{name:'nested.jpg',id:'nested'}],error:null}
   if(offset===0)return {data:[{name:'front',id:null},...Array.from({length:999},(_,i)=>({name:`${i}.jpg`,id:String(i)}))],error:null}
   return {data:[{name:'last.jpg',id:'last'}],error:null}
  },
  remove:async paths=>{events.push(['remove',paths]);return {error:options.removeError?{}:null}},
 })},auth:{admin:{deleteUser:async id=>{events.push(['deleteUser',id]);return {error:options.deleteError?{}:null}}}}}
 const module={exports:{}}
 const client={auth:{getUser:async()=>({data:{user:options.signedOut?null:{id:userId,email}},error:null})}}
 const helper={exports:{}};vm.runInNewContext(ts.transpileModule(fs.readFileSync('lib/request-json.ts','utf8'),{compilerOptions:{module:ts.ModuleKind.CommonJS}}).outputText,{module:helper,exports:helper.exports,TextDecoder});
 const imports={
  '@/lib/request-json':helper.exports,
  '@/lib/supabase/server':{createClient:async()=>client},
  '@/lib/supabase/admin':{createAdminClient:()=>admin},
  '@/lib/supabase/config':{AUTH_STORAGE_KEY:'hairmap-session'},
  'next/server':{
   NextResponse:{
    json:(body,opts)=>({body,status:opts?.status||200,cookies:{set:(...args)=>cleared.push(args)}}),
   },
  },
 }
 vm.runInNewContext(ts.transpileModule(fs.readFileSync('app/api/account/delete/route.ts','utf8'),{compilerOptions:{module:ts.ModuleKind.CommonJS,target:ts.ScriptTarget.ES2017}}).outputText,{module,exports:module.exports,require:name=>imports[name],URL})
 const request=new Request('https://fixture.invalid/api/account/delete',{method:'POST',headers:{origin:options.origin===undefined?'https://fixture.invalid':options.origin},body:options.rawBody===undefined?JSON.stringify({email:options.email||email,phrase:options.phrase||'DELETE'}):options.rawBody});request.cookies={getAll:()=>['sb-old-auth-token','hairmap-session','hairmap-session.0','hairmap-session-code-verifier','other-cookie'].map(name=>({name,value:'fixture'}))};
 const result=await module.exports.POST(request)
 return {result,events,cleared}
}
async function main() {
 let r=await run()
 assert.equal(r.result.status,200)
 const removed=r.events.filter(e=>e[0]==='remove').flatMap(e=>e[1])
 assert.equal(removed.length,1001)
 assert.ok(removed.every(path=>path.startsWith(userId+'/')),'only authenticated user folder is traversed')
 assert.ok(r.events.filter(e=>e[0]==='remove').every(e=>e[1].length<=100))
 assert.deepEqual(r.events.at(-1),['deleteUser',userId],'account deletion happens only after all photo removals')
 assert.equal(r.cleared.length,4)
 assert.ok(!r.cleared.some(e=>e[0]==='other-cookie'))
 for(const options of [{origin:'https://untrusted.invalid'},{signedOut:true},{email:'other@example.invalid'},{phrase:'WRONG'},{rawBody:'null'},{rawBody:'[]'},{rawBody:'x'.repeat(5000)}]) {
  r=await run(options);assert.ok([400,401,403].includes(r.result.status));assert.equal(r.events.length,0,'invalid request must not access private storage or delete accounts')
 }
 for(const options of [{listError:true},{removeError:true}]) {
  r=await run(options);assert.equal(r.result.status,500);assert.ok(!r.events.some(e=>e[0]==='deleteUser'),'photo failure must stop account deletion')
 }
 r=await run({deleteError:true});assert.equal(r.result.status,500);assert.match(r.result.body.error,/Photos were removed/)
 console.log('Passed deletion origin/auth/confirmation guards, owned folder traversal, pagination, removal batching, failure ordering, and custom-cookie cleanup. No live account was deleted.')
}
main().catch(error=>{console.error(error);process.exitCode=1})
