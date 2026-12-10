const fs = require('fs')
const vm = require('vm')
const ts = require('typescript')
const assert = require('node:assert/strict')
const crypto = require('node:crypto')
const source = ts.transpileModule(fs.readFileSync('lib/billing/play.ts', 'utf8'), {
  compilerOptions: {module:ts.ModuleKind.CommonJS},
}).outputText
const userId = 'test-hairmap-user'
const accountId = crypto.createHash('sha256').update(userId).digest('hex')
const future = new Date(Date.now()+86400000).toISOString()
const past = new Date(Date.now()-86400000).toISOString()
async function verify(state, expiry=future, options={}) {
  const module = {exports:{}}
  let acknowledged = false
  const fetch = async url => {
    if(url.includes('sts.googleapis.com')) return {ok:true,json:async()=>({access_token:'federated-test'})}
    if(url.includes('iamcredentials.googleapis.com')) return {ok:true,json:async()=>({accessToken:'google-test'})}
    if(url.endsWith(':acknowledge')) { acknowledged=true; return {ok:!options.ackFails,status:options.ackFails?500:200} }
    return {ok:true,json:async()=>({
      subscriptionState:state,
      acknowledgementState:options.pendingAck?'ACKNOWLEDGEMENT_STATE_PENDING':'ACKNOWLEDGEMENT_STATE_ACKNOWLEDGED',
      externalAccountIdentifiers:{obfuscatedExternalAccountId:options.wrongOwner?'wrong':accountId},
      lineItems:[{productId:options.wrongProduct?'other_product':options.productId||'hairmap_pro_monthly',expiryTime:expiry}],
    })}
  }
  vm.runInNewContext(source,{
    exports:module.exports,module,
    require:name=>name==='server-only'?{}:require(name),
    process:{env:{GCP_PROJECT_NUMBER:'123',GCP_WORKLOAD_IDENTITY_POOL_ID:'pool',GCP_WORKLOAD_IDENTITY_POOL_PROVIDER_ID:'provider',GCP_SERVICE_ACCOUNT_EMAIL:'test@example.invalid'}},
    fetch,URLSearchParams,Date,AbortSignal,
  })
  const result=await module.exports.verifyGooglePlaySubscription('test-purchase-token-1234567890',options.productId||'hairmap_pro_monthly',userId,'test-oidc')
  return {...result,acknowledged}
}
async function main() {
  assert.equal((await verify('SUBSCRIPTION_STATE_ACTIVE',future,{productId:'hairmap_pro_weekly'})).active,true)
  for(const state of ['ACTIVE','IN_GRACE_PERIOD','CANCELED']) {
    const result=await verify('SUBSCRIPTION_STATE_'+state)
    assert.equal(result.active,true,state+' should retain paid access')
  }
  for(const [state,status] of [['ON_HOLD','on_hold'],['PAUSED','paused'],['PENDING','pending'],['EXPIRED','expired']]) {
    const result=await verify('SUBSCRIPTION_STATE_'+state)
    assert.equal(result.active,false)
    assert.equal(result.status,status)
  }
  assert.equal((await verify('SUBSCRIPTION_STATE_CANCELED',past)).active,false)
  assert.equal((await verify('SUBSCRIPTION_STATE_ACTIVE',past)).active,false)
  assert.equal((await verify('SUBSCRIPTION_STATE_ACTIVE',future,{pendingAck:true})).acknowledged,true)
  await assert.rejects(verify('SUBSCRIPTION_STATE_ACTIVE',future,{wrongOwner:true}),/not linked/)
  await assert.rejects(verify('SUBSCRIPTION_STATE_ACTIVE',future,{wrongProduct:true}),/does not match/)
  await assert.rejects(verify('SUBSCRIPTION_STATE_ACTIVE',future,{pendingAck:true,ackFails:true}),/acknowledgement failed/)
  console.log('Passed 13 Google Play entitlement, cancellation, ownership, product, and acknowledgement cases.')
}
main().catch(error=>{console.error(error);process.exitCode=1})
