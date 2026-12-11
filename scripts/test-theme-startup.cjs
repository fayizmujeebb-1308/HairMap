const fs=require('node:fs'),vm=require('node:vm'),ts=require('typescript'),assert=require('node:assert/strict')
const source=ts.transpileModule(fs.readFileSync('app/components/ThemeSync.tsx','utf8'),{compilerOptions:{module:ts.ModuleKind.CommonJS}}).outputText
async function run(cached,blocked=false){
  let auth=0,queries=0,applied=null,listener
  const client={auth:{getUser:async()=>{auth++;return {data:{user:{id:'owner'}}}},onAuthStateChange:fn=>{listener=fn;return {data:{listener:null,subscription:{unsubscribe(){}}}}}},from:()=>{queries++;return {select:()=>({eq:()=>({single:async()=>({data:{theme:'warm'}})})})}}}
  const module={exports:{}}
  vm.runInNewContext(source,{module,exports:module.exports,require:name=>name==='react'?{useEffect:fn=>fn()}:name==='@/lib/supabase/client'?{createClient:()=>client}:{normalizeTheme:value=>value},window:{addEventListener(){},removeEventListener(){},dispatchEvent(){}},document:{documentElement:{setAttribute:(_key,value)=>{applied=value}}},localStorage:{getItem(){if(blocked)throw Error('blocked');return cached},setItem(){}},Event:class{},setTimeout:fn=>{fn();return 1},clearTimeout(){}})
  module.exports.default();await new Promise(resolve=>setImmediate(resolve))
  if(cached&&!blocked){assert.equal(auth,0);assert.equal(queries,0);assert.equal(applied,null)}
  else{assert.equal(auth,1);assert.equal(queries,1);assert.equal(applied,'warm')}
  listener('SIGNED_IN',{user:{id:'owner'}});await new Promise(resolve=>setImmediate(resolve))
  if(cached&&!blocked)assert.equal(queries,0)
}
;(async()=>{await run('botanical');await run(null);await run(null,true);console.log('Passed theme startup: cached device choice avoids auth/profile requests; missing or blocked storage restores account theme. No real account accessed.')})().catch(error=>{console.error(error);process.exitCode=1})
