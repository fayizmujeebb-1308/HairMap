const fs=require('node:fs'),vm=require('node:vm'),ts=require('typescript'),assert=require('node:assert/strict')
function load(file,imports={},extra={}){const m={exports:{}};vm.runInNewContext(ts.transpileModule(fs.readFileSync(file,'utf8'),{compilerOptions:{module:ts.ModuleKind.CommonJS,target:ts.ScriptTarget.ES2022}}).outputText,{module:m,exports:m.exports,TextDecoder,URL,Date,Map,Set,Intl,Response,Request,console,process:{env:{}},require:n=>imports[n]||{},...extra});return m.exports}
async function main(){
 const json=load('lib/request-json.ts');let authCalls=0,fail=false
 const response={NextResponse:{json:(data,opts)=>Response.json(data,opts),redirect:(url,status)=>new Response(null,{status,headers:{location:String(url)}})}}
 const signout=load('app/auth/signout/route.ts',{'next/server':response,'@/lib/supabase/server':{createClient:async()=>{authCalls++;return {auth:{signOut:async()=>({error:fail?{message:'PRIVATE_PROVIDER_DETAIL'}:null})}}}}})
 for(const origin of [null,'https://other.invalid','null']){
  const headers=origin===null?{}:{origin};assert.equal((await signout.POST(new Request('https://fixture.invalid/auth/signout',{method:'POST',headers}))).status,403)
 }assert.equal(authCalls,0)
 const request=()=>new Request('https://fixture.invalid/auth/signout',{method:'POST',headers:{origin:'https://fixture.invalid'}})
 const signedOut=await signout.POST(request());assert.equal(signedOut.status,303);assert.equal(signedOut.headers.get('location'),'https://fixture.invalid/');assert.match(signedOut.headers.get('cache-control'),/no-store/)
 fail=true;const failed=await signout.POST(request());assert.equal(failed.status,503);assert(!(await failed.text()).includes('PRIVATE_PROVIDER_DETAIL'))
 let verified=0,adminCalls=0,expectedBody=''
 const worker=load('app/api/cron/reminders/route.ts',{'next/server':response,'@/lib/request-json':json,'@/lib/supabase/admin':{createAdminClient:()=>{adminCalls++;return {from:()=>({select(){return this},eq(){return this},order(){return this},limit(){return this},then(resolve){return Promise.resolve({data:[],error:null}).then(resolve)}})}}},'@upstash/qstash':{Receiver:class{async verify({body,signature}){verified++;assert.equal(body,expectedBody);return signature==='fixture'}}},'web-push':{default:{setVapidDetails(){}}}},{process:{env:{QSTASH_CURRENT_SIGNING_KEY:'fixture',QSTASH_NEXT_SIGNING_KEY:'fixture'}}})
 const job=(body,signature='fixture')=>new Request('https://fixture.invalid/api/cron/reminders',{method:'POST',headers:{'upstash-signature':signature},...(body===undefined?{}:{body})})
 assert.equal((await worker.POST(job())).status,200,'Signed jobs with no body must remain valid')
 expectedBody='{"note":"🌱 नमस्ते"}';assert.equal((await worker.POST(job(expectedBody))).status,200)
 const before=verified,dbBefore=adminCalls;assert.equal((await worker.POST(job('x'.repeat(16385)))).status,400);assert.equal(verified,before);assert.equal(adminCalls,dbBefore)
 expectedBody='{}';assert.equal((await worker.POST(job('{}','forged'))).status,401);assert.equal(adminCalls,dbBefore)
 let cancelled=false;const stream=new ReadableStream({start(c){c.enqueue(new Uint8Array([0xff]))},cancel(){cancelled=true}})
 await assert.rejects(json.readTextBody(new Request('https://fixture.invalid',{method:'POST',body:stream,duplex:'half'}),100));assert(cancelled,'Malformed UTF-8 must cancel unread upload data')
 assert.equal(await json.readTextBody(new Request('https://fixture.invalid',{method:'POST'}),100),'')
 console.log('Passed sign-out origin/failure/303 behavior, empty and Unicode signed jobs, oversized/forged scheduler denial, and malformed-stream cancellation. No sessions or messages changed.')
}
main().catch(e=>{console.error(e);process.exitCode=1})
