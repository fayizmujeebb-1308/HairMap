const fs = require('node:fs')
const vm = require('node:vm')
const assert = require('node:assert/strict')
const crypto = require('node:crypto')
const ts = require('typescript')
const userId = '11111111-2222-4333-8444-555555555555'
const env = {PADDLE_WEBHOOK_SECRET:'fixture-secret',NEXT_PUBLIC_PADDLE_PRO_MONTHLY_PRICE_ID:'pri_monthly',NEXT_PUBLIC_PADDLE_PRO_ANNUAL_PRICE_ID:'pri_yearly'}
function load(file, imports={}) {
  const module={exports:{}}
  vm.runInNewContext(ts.transpileModule(fs.readFileSync(file,'utf8'),{compilerOptions:{module:ts.ModuleKind.CommonJS}}).outputText,{
    module,exports:module.exports,process:{env},Buffer,Date,TextEncoder,TextDecoder,crypto:crypto.webcrypto,console,
    require:name=>name==='server-only'?{}:imports[name]||require(name),
  })
  return module.exports
}
const config=load('lib/billing/paddle-config.ts')
const account=load('lib/billing/paddle-account.ts')
assert.equal(config.configuredProPriceIds().monthly,'pri_monthly')
assert.equal(config.configuredProPriceIds().yearly,'pri_yearly')
env.NEXT_PUBLIC_PADDLE_PRICE_ID_MONTHLY='pri_override'
assert.equal(config.configuredProPriceIds().monthly,'pri_override')
delete env.NEXT_PUBLIC_PADDLE_PRICE_ID_MONTHLY
const binding=account.paddleAccountData(userId)
assert.equal(account.verifiedPaddleUserId(binding),userId)
assert.equal(account.verifiedPaddleUserId({...binding,hairmap_user_id:'aaaaaaaa-2222-4333-8444-555555555555'}),null)
assert.equal(account.verifiedPaddleUserId({...binding,hairmap_account_signature:'00'.repeat(32)}),null)
assert.equal(account.verifiedPaddleUserId(null),null)

async function deliver({status='active',custom=binding,profileMode='user_id',existing='sub_test',google='free',price='pri_monthly',badSignature=false,dbError=false,rawBody}={}) {
  const lookups=[],updates=[]
  const profile={user_id:userId,paddle_subscription_id:existing,google_play_subscription_status:google}
  const admin={from:()=>({
    select:()=>({eq:(column,value)=>({maybeSingle:async()=>{
      lookups.push({column,value})
      return {data:column===profileMode?profile:null,error:dbError?{message:'fixture failure'}:null}
    }})}),
    update:value=>({eq:()=>({or:async()=>{updates.push(value);return {error:null}}})}),
  })}
  const route=load('app/api/paddle/webhook/route.ts',{
    '@/lib/supabase/admin':{createAdminClient:()=>admin},
    '@/lib/request-json':load('lib/request-json.ts'),
    '@/lib/billing/paddle-config':config,
    '@/lib/billing/paddle-account':account,
    'next/server':{NextResponse:{json:(body,opts)=>({body,status:opts?.status||200})}},
  })
  const body=JSON.stringify(rawBody === undefined ? {event_type:'subscription.updated',occurred_at:new Date().toISOString(),data:{id:'sub_test',customer_id:'ctm_test',custom_data:custom,status,items:[{price:{id:price}}]}} : rawBody)
  const timestamp=Math.floor(Date.now()/1000)
  const signature=crypto.createHmac('sha256',env.PADDLE_WEBHOOK_SECRET).update(`${timestamp}:${body}`).digest('hex')
  const result=await route.POST(new Request('https://fixture.invalid/api/paddle/webhook',{method:'POST',headers:{'paddle-signature':`ts=${timestamp};h1=${badSignature?'00'.repeat(32):signature}`},body}))
  return {result,lookups,updates}
}
async function main() {
  for (const rawBody of [null, [], 'x'.repeat(300000), {event_type:42}, {event_type:'subscription.updated',data:[]}]) {
    const invalid=await deliver({rawBody})
    assert.equal(invalid.result.status,400)
    assert.equal(invalid.updates.length,0)
  }
  let r=await deliver()
  assert.equal(r.result.status,200)
  assert.equal(r.updates[0].subscription_status,'pro','standard payload without embedded email activates account')
  assert.equal(r.lookups[1].column,'user_id')
  r=await deliver({custom:{...binding,hairmap_account_signature:'00'.repeat(32)}})
  assert.equal(r.updates.length,0,'forged account binding cannot activate an account')
  r=await deliver({custom:null,profileMode:'paddle_subscription_id',status:'canceled'})
  assert.equal(r.updates[0].subscription_status,'free','existing subscription is resolved without email or custom data')
  r=await deliver({custom:null,profileMode:'paddle_customer_id'})
  assert.equal(r.updates[0].subscription_status,'pro','existing customer binding remains supported')
  r=await deliver({status:'canceled',existing:'sub_new'})
  assert.equal(r.updates.length,0,'old cancellation cannot revoke a newer subscription')
  r=await deliver({status:'canceled',google:'active'})
  assert.equal(r.updates[0].subscription_status,'pro','Paddle cancellation preserves Play access')
  r=await deliver({price:'pri_unrelated'})
  assert.equal(r.updates.length,0)
  r=await deliver({badSignature:true})
  assert.equal(r.result.status,401)
  assert.equal(r.updates.length,0)
  r=await deliver({dbError:true})
  assert.equal(r.result.status,500,'database failures request webhook retry')
  console.log('Passed Paddle configuration aliases, signed account binding, standard subscription payloads, cancellation, price filtering, signature rejection, and database retry checks.')
}
main().catch(error=>{console.error(error);process.exit(1)})
