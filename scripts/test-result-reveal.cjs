const fs=require('node:fs'),vm=require('node:vm'),ts=require('typescript'),assert=require('node:assert/strict'),React=require('react')
function load(file,mocks={},extra={}){const module={exports:{}};vm.runInNewContext(ts.transpileModule(fs.readFileSync(file,'utf8'),{compilerOptions:{module:ts.ModuleKind.CommonJS,jsx:ts.JsxEmit.React,esModuleInterop:true}}).outputText,{module,exports:module.exports,React,Response,AbortController,setTimeout,clearTimeout,Promise,require:n=>mocks[n]||require(n),...extra});return module.exports}
const tick=()=>new Promise(resolve=>setTimeout(resolve,0))
;(async()=>{
 let status='free',profileError=null,owner='owner-A'
 const server={'@/lib/supabase/server':{createClient:async()=>({auth:{getUser:async()=>({data:{user:owner?{id:owner}:null}})},from:()=>({select:()=>({eq:(_field,id)=>{assert.equal(id,owner);return {single:async()=>({data:{subscription_status:status},error:profileError})}}})})})},'next/navigation':{redirect:to=>{throw new Error('REDIRECT '+to)}},'@/app/components/ResultReveal':{__esModule:true,default:()=>null},'next/server':{NextResponse:{json:(body,options)=>Response.json(body,options)}}}
 server['@/lib/supabase/server'].getRequestUser=async()=>({data:{user:owner?{id:owner}:null}})
 server['@/lib/supabase/server'].getRequestProfile=async()=>({data:{subscription_status:status},error:profileError})
 const page=load('app/result/page.tsx',server).default, endpoint=load('app/api/billing/status/route.ts',server).GET
 await assert.rejects(page(),/REDIRECT \/upgrade\?result=1/)
 assert.equal((await (await endpoint()).json()).active,false)
 status='pro';const tree=await page();assert.equal(tree.props.userId,'owner-A');const verified=await endpoint();assert.equal((await verified.json()).active,true);assert.match(verified.headers.get('cache-control'),/no-store/)
 profileError={};assert.equal((await endpoint()).status,503);await assert.rejects(page(),/could not be checked/)
 profileError=null;owner=null;assert.equal((await endpoint()).status,401);await assert.rejects(page(),/REDIRECT \/login/)
 for(const active of [false,true]){
   const effects=[],timers=[],states=[];let destination='',requests=0
   const component=load('app/components/PurchaseConfirmation.tsx',{'react':{...React,useEffect:effect=>effects.push(effect),useState:value=>[value,next=>states.push(next)]},'next/link':{__esModule:true,default:()=>null},'@/lib/prepared-result':{readPreparedResult:async id=>{assert.equal(id,'owner-A');return {collage:'prepared fixture'}}}},{fetch:async()=>{requests++;return {ok:true,json:async()=>({active})}},window:{location:{replace:value=>{destination=value}}},setTimeout:fn=>{timers.push(fn);return 1},clearTimeout:()=>{}})
   component.default({userId:'owner-A',destination:'/dashboard'});const cleanup=effects[0]();await tick()
   if(!active){while(timers.length){timers.shift()();await tick()}assert.equal(destination,'');assert.equal(requests,30);assert.equal(states.at(-1),false)}else{assert.equal(destination,'/result');assert.equal(requests,1)}
   cleanup()
 }
 const effects=[],listeners={};let stateIndex=0,navigated='',active=false,verifyCalls=0
 const states=['monthly',false,false,true,[{productId:'hairmap_pro_monthly',price:'$11.99'}],'',true,false]
 const native=load('app/upgrade/UpgradeClient.tsx',{'react':{...React,useState:()=>[states[stateIndex++],()=>{}],useEffect:fn=>effects.push(fn)},'next/link':{__esModule:true,default:()=>null},'next/image':{__esModule:true,default:()=>null},'@/app/components/BottomNav':{__esModule:true,default:()=>null},'@/app/components/VisitorJournal':{__esModule:true,default:()=>null},'@/app/components/PreparedResultCallout':{__esModule:true,default:()=>null},'@/lib/prepared-result':{readPreparedResult:async id=>{assert.equal(id,'owner-A');return {collage:'prepared fixture'}}},'@/lib/billing/native':{isNativeApp:()=>true,playBilling:{addListener:async(name,fn)=>{listeners[name]=fn;return {remove:async()=>{}}},queryProducts:async()=>({products:[]})}}},{fetch:async()=>{verifyCalls++;return {ok:true,json:async()=>({active})}},window:{location:{assign:path=>{navigated=path}}},process:{env:{}}})
 native.default({userId:'owner-A',userEmail:'',priceIdMonthly:'',priceIdYearly:'',paddleAccount:null,revealPreparedResult:true});const cleanup=effects[0]();await tick()
 const purchase={purchaseState:1,productIds:['hairmap_pro_monthly'],purchaseToken:'synthetic-token'}
 listeners.purchaseUpdated(purchase);await tick();assert.equal(navigated,'','an unverified purchase never reveals the result')
 active=true;listeners.purchaseUpdated(purchase);await tick();assert.equal(navigated,'/result')
 navigated='';listeners.purchaseUpdated({...purchase,purchaseState:2});await tick();assert.equal(navigated,'');assert.equal(verifyCalls,2)
 cleanup()
 console.log('Passed server-gated results, owner-scoped uncached status, delayed-webhook recovery, no reveal for unpaid/pending purchases, and exact native post-verification result navigation. No payment calls.')
})().catch(e=>{console.error(e);process.exitCode=1})
