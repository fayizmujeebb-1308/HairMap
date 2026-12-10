const fs=require('node:fs'),vm=require('node:vm'),ts=require('typescript'),assert=require('node:assert/strict')
const source=ts.transpileModule(fs.readFileSync('app/api/billing/google-play/route.ts','utf8'),{compilerOptions:{module:ts.ModuleKind.CommonJS}}).outputText
async function scenario(mode,body={restore:true},origin='https://fixture.invalid'){
  let updates=[],verified=[],ownerQueries=[]
  const receipt='synthetic-receipt-not-a-real-token'
  const admin={from:()=>({
    select:columns=>({eq:(key,value)=>{
      ownerQueries.push({columns,key,value})
      return {
        single:async()=>columns.includes('google_play_purchase_token')?{data:mode==='missing'?{google_play_purchase_token:null,google_play_product_id:null}:{google_play_purchase_token:receipt,google_play_product_id:'hairmap_pro_yearly'},error:mode==='database-error'?new Error('fixture'):null}:{data:{paddle_subscription_status:mode==='web-paid'?'pro':'free'}},
        maybeSingle:async()=>({data:{user_id:mode==='wrong-owner'?'other-owner':'fixture-owner'}}),
      }
    }}),
    update:value=>({eq:async(key,id)=>{assert.equal(key,'user_id');assert.equal(id,'fixture-owner');updates.push(value);return {error:null}}}),
  })}
  const module={exports:{}}
  const mocks={
    'next/server':{NextResponse:{json:(data,options)=>Response.json(data,options)}},
    '@/lib/request-json':{readJsonObject:request=>request.json()},
    '@/lib/supabase/server':{createClient:async()=>({auth:{getUser:async()=>({data:{user:mode==='guest'?null:{id:'fixture-owner'}}})}})},
    '@/lib/supabase/admin':{createAdminClient:()=>admin},
    '@/lib/billing/play':{googlePlayProducts:new Set(['hairmap_pro_yearly']),verifyGooglePlaySubscription:async(token,product,owner)=>{
      verified.push({token,product,owner});assert.equal(token,receipt);assert.equal(product,'hairmap_pro_yearly');assert.equal(owner,'fixture-owner')
      if(mode==='provider-error')throw new Error('fixture unavailable')
      return {active:mode==='active',status:mode==='active'?'active':'expired',expiresAt:'2026-12-01T00:00:00Z'}
    }},
  }
  vm.runInNewContext(source,{module,exports:module.exports,URL,Error,console:{error(){}},require:name=>mocks[name]||require(name)})
  const response=await module.exports.POST(new Request('https://fixture.invalid/api/billing/google-play',{method:'POST',headers:{origin,'content-type':'application/json'},body:JSON.stringify(body)}))
  return {response,data:await response.json(),updates,verified,ownerQueries}
}
;(async()=>{
  for(const mode of ['active','expired','web-paid']){
    const r=await scenario(mode,{restore:true,userId:'ignored-attacker-owner'})
    assert.equal(r.response.status,200);assert.equal(r.data.active,mode==='active');assert.equal(r.data.linked,true)
    assert.equal(r.updates[0].subscription_status,mode==='expired'?'free':'pro')
    assert.equal(r.updates[0].google_play_purchase_token,'synthetic-receipt-not-a-real-token')
    assert.equal(r.ownerQueries[0].key,'user_id');assert.equal(r.ownerQueries[0].value,'fixture-owner')
    assert.equal(r.response.headers.get('cache-control'),'private, no-store')
  }
  const missing=await scenario('missing');assert.equal(missing.data.linked,false);assert.equal(missing.updates.length,0);assert.equal(missing.verified.length,0)
  for(const mode of ['database-error','provider-error']){const r=await scenario(mode);assert.equal(r.response.status,503);assert.equal(r.updates.length,0)}
  const wrong=await scenario('wrong-owner');assert.equal(wrong.response.status,409);assert.equal(wrong.updates.length,0)
  assert.equal((await scenario('guest')).response.status,401)
  assert.equal((await scenario('active',{},'https://untrusted.invalid')).response.status,403)
  assert.equal((await scenario('active',{})).response.status,400)
  console.log('Passed linked-receipt restore, expired/refunded access refresh, owner isolation, no-receipt handling, preserved web access, provider failure safety and uncached results. No real purchases or accounts changed.')
})().catch(error=>{console.error(error);process.exitCode=1})
