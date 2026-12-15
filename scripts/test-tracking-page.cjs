const fs=require('node:fs'),vm=require('node:vm'),ts=require('typescript'),assert=require('node:assert/strict'),React=require('react')
const compile=p=>ts.transpileModule(fs.readFileSync(p,'utf8'),{compilerOptions:{module:ts.ModuleKind.CommonJS,jsx:ts.JsxEmit.React}}).outputText
const gate={exports:{}};let user={id:'fixture'},authError=null,profile={subscription_status:'free',onboarding_completed:true},error=null
vm.runInNewContext(compile('lib/billing/tracking-page.tsx'),{module:gate,exports:gate.exports,React,URLSearchParams,require:name=>name==='next/navigation'?{redirect:path=>{throw Error('REDIRECT:'+path)}}:{getRequestUser:async()=>({data:{user},error:authError}),getRequestProfile:async()=>({data:profile,error})}})
async function main(){
 const paths=['dashboard','photos','photos/history','log','log/setup','coach','progress','learn','learn/[slug]','streak']
 for(const path of paths){
  const file=fs.readFileSync('app/(dashboard)/'+path+'/page.tsx','utf8')
  assert.match(file,/export default withTrackingAccess\(/,'Every paid page must gate its own response')
  const page=gate.exports.withTrackingAccess('/'+path,()=>{throw Error('Private content rendered without authorization')})
  await assert.rejects(page({}),e=>e.message==='REDIRECT:/upgrade?from='+encodeURIComponent('/'+path))
 }
 const Child=()=>null,page=gate.exports.withTrackingAccess('/photos',Child)
 await assert.rejects(page({searchParams:Promise.resolve({intro:'1'})}),/REDIRECT:\/upgrade\?intro=1&from=%2Fphotos/)
 profile.onboarding_completed=false;await assert.rejects(page({}),/REDIRECT:\/onboarding$/)
 for(const status of ['pro','trialing']){profile={subscription_status:status,onboarding_completed:true};assert.equal((await page({})).type,Child)}
 profile.subscription_status='free';await assert.rejects(page({}),/REDIRECT:\/upgrade/,'Revocation must be effective on next request')
 error={};await assert.rejects(page({}),/REDIRECT:\/plan-unavailable/);error=null
 profile=null;await assert.rejects(page({}),/REDIRECT:\/plan-unavailable/)
 user=null;await assert.rejects(page({}),/REDIRECT:\/login/)
 user={id:'fixture'};authError={};await assert.rejects(page({}),/REDIRECT:\/login/)
 const edge={exports:{}};let cookieWrites=[]
 vm.runInNewContext(compile('middleware.ts'),{module:edge,exports:edge.exports,URL,process:{env:{}},require:name=>name==='next/server'?{NextResponse:{next:()=>({cookies:{set:()=>{},getAll:()=>cookieWrites}}),redirect:url=>({url:String(url),cookies:{set:()=>{}}})}}:name==='@/lib/supabase/config'?{AUTH_STORAGE_KEY:'fixture'}:name==='@/lib/supabase/performance'?{timedSupabaseFetch:()=>()=>{throw Error('Network')}}:{createServerClient:()=>({auth:{getSession:async()=>({data:{session:user?{user}:null},error:null})},from:()=>{throw Error('Redundant cross-region profile lookup')}})}})
 for(const path of ['/photos','/account/plan','/onboarding']){
  const url=new URL('https://fixture.invalid'+path),request={url:String(url),nextUrl:{pathname:path,clone:()=>new URL(url)},cookies:{getAll:()=>[],set(){}}}
  user={id:'fixture'};assert.equal((await edge.exports.middleware(request)).url,undefined)
  user=null;assert.equal(new URL((await edge.exports.middleware(request)).url).pathname,'/login')
 }
 console.log('Passed all ten regional page gates: unpaid/onboarding/expired/revoked/guest/error handling, valid Pro/trial, preserved welcome, and no middleware database lookup.')
}
main().catch(e=>{console.error(e);process.exitCode=1})
