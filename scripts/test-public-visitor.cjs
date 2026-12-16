const assert=require('node:assert/strict')
const origin=process.argv[2]||'http://localhost:3102'
;(async()=>{
 for(const route of ['/try','/']){
  const response=await fetch(origin+route,{redirect:'manual',signal:AbortSignal.timeout(15000)})
  assert.equal(response.status,200)
  const html=await response.text()
  assert(html.includes(route==='/try'?'NO ACCOUNT NEEDED':'href="/try"'))
  if(route==='/try'){assert(html.includes('Pro is required'));assert(!html.includes('YOUR RESULT · PRO UNLOCKED'))}
  console.log(route+' public production render passed')
 }
})().catch(error=>{console.error(error);process.exitCode=1})
