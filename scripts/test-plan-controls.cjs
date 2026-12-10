const fs=require('node:fs'),vm=require('node:vm'),ts=require('typescript'),assert=require('node:assert/strict'),React=require('react')
function load(file,mocks,extra={}){const module={exports:{}};vm.runInNewContext(ts.transpileModule(fs.readFileSync(file,'utf8'),{compilerOptions:{module:ts.ModuleKind.CommonJS,jsx:ts.JsxEmit.React,esModuleInterop:true}}).outputText,{module,exports:module.exports,React,URL,Response,AbortSignal,process:{env:{PADDLE_API_KEY:'fixture-key'}},require:n=>mocks[n]||require(n),...extra});return module.exports}
;(async()=>{
 const intro=load('lib/onboarding.ts',{})
 assert.equal(intro.INTRO_QUESTIONS.length,7);assert.equal(intro.validIntroAnswers({goal:'skip'}),true);assert.equal(intro.validIntroAnswers({is_admin:'true'}),false);assert.equal(intro.validIntroAnswers({goal:'Morning'}),false)
 const id='ctm_'+'a'.repeat(26);let requested=0,hostile=false,owner=null
 const portal=load('app/api/billing/portal/route.ts',{'next/server':{NextResponse:{json:(data,options)=>Response.json(data,options)}},'@/lib/supabase/server':{createClient:async()=>({auth:{getUser:async()=>({data:{user:{id:'fixture-owner'}}})},from:()=>({select:()=>({eq:(key,value)=>{assert.equal(key,'user_id');owner=value;return {single:async()=>({data:{paddle_customer_id:id}})}}})})})}}, {fetch:async url=>{requested++;assert.ok(url.includes(id));return {ok:true,json:async()=>({data:{urls:{general:{overview:hostile?'https://untrusted.invalid':'https://customer-portal.paddle.com/fixture'}}}})}}})
 const request=origin=>new Request('https://fixture.invalid/api/billing/portal',{method:'POST',headers:{origin}})
 assert.equal((await portal.POST(request('https://other.invalid'))).status,403);assert.equal(requested,0)
 assert.equal((await portal.POST(request('https://fixture.invalid'))).status,200);assert.equal(owner,'fixture-owner')
 hostile=true;assert.equal((await portal.POST(request('https://fixture.invalid'))).status,503)
 for(const mode of ['legacy-event','direct-result','both','web','empty-active','empty-expired','empty-failure']){
   const native=mode!=='web'
   let hook=0,managePlay=0,portalCalls=0,refreshed=0,listener,verified=0
   const states=[native,true,false,''],notices=[]
   const controls=load('app/components/PlanActions.tsx',{'react':{...React,useEffect:()=>{},useState:()=>{const index=hook++;return [states[index],value=>{if(index===3)notices.push(value)}]}},'next/navigation':{useRouter:()=>({refresh:()=>{refreshed++}})},'@/lib/billing/native':{isNativeApp:()=>native,playBilling:{manageSubscriptions:async()=>{managePlay++},addListener:async(_,fn)=>{listener=fn;return {remove:async()=>{}}},restorePurchases:async()=>{if(mode.startsWith('empty-'))return {count:0,purchases:[]};const purchase={productIds:['hairmap_pro_weekly'],purchaseState:1,purchaseToken:'fixture-not-a-real-token'};if(mode!== 'direct-result')listener(purchase);return {count:1,...(mode!=='legacy-event'?{purchases:[purchase]}:{})}}}}},{fetch:async(url,options)=>{if(url==='/api/billing/portal'){portalCalls++;return {ok:true,json:async()=>({url:'https://customer-portal.paddle.com/fixture'})}}verified++;if(mode.startsWith('empty-')){assert.equal(JSON.parse(options.body).restore,true);return {ok:mode!=='empty-failure',json:async()=>({active:mode==='empty-active',linked:true})}}assert.equal(JSON.parse(options.body).productId,'hairmap_pro_weekly');return {ok:true,json:async()=>({active:true})}},window:{location:{assign:()=>{}}}})
   const tree=controls.default({hasWebSubscription:true,complimentary:false}),buttons=tree.props.children.filter(c=>React.isValidElement(c)&&c.type==='button')
   // JSX callbacks return void, so capture the async handler via its closure expression.
   const managed=buttons[1].props.onClick();await new Promise(resolve=>setTimeout(resolve,0));await managed
   assert.equal(managePlay,native?1:0);assert.equal(portalCalls,native?0:1)
   buttons[0].props.onClick();await new Promise(resolve=>setTimeout(resolve,0))
   assert.equal(verified,native?1:0)
   if(mode==='empty-failure'){assert.equal(refreshed,0);assert.match(notices.at(-1),/could not be restored/)}else assert.ok(refreshed>0)
   if(mode==='empty-active')assert.match(notices.at(-1),/Purchase restored/)
   if(mode==='empty-expired')assert.match(notices.at(-1),/no longer active/)
 }
 console.log('Passed seven-question validation, account-owned portal sessions, hostile portal rejection, Play-only native management and weekly purchase restoration. No live payment calls.')
})().catch(e=>{console.error(e);process.exitCode=1})
