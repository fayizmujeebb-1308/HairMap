const fs=require('node:fs'),vm=require('node:vm'),ts=require('typescript'),assert=require('node:assert/strict')
const compile=p=>ts.transpileModule(fs.readFileSync(p,'utf8'),{compilerOptions:{module:ts.ModuleKind.CommonJS,jsx:ts.JsxEmit.React,esModuleInterop:true}}).outputText
;(async()=>{
  const module={exports:{}},logs=[];let clock=0,fail=false,lastInput,lastInit
  const response=new Response('fixture',{status:200})
  vm.runInNewContext(compile('lib/supabase/performance.ts'),{module,exports:module.exports,URL,Date:{now:()=>clock},console:{info:(...args)=>logs.push(args)},fetch:async(input,init)=>{lastInput=input;lastInit=init;clock+=750;if(fail)throw Error('SECRET_URL');return response}})
  const timed=module.exports.timedSupabaseFetch('render')
  const url='https://synthetic.invalid/rest/v1/profiles?user_id=eq.PRIVATE_OWNER&secret=PRIVATE_QUERY',init={headers:{authorization:'PRIVATE_TOKEN'}}
  assert.equal(await timed(url,init),response);assert.equal(lastInput,url);assert.equal(lastInit,init)
  const event=JSON.parse(logs[0][1]);assert.deepEqual(event,{source:'render',operation:'profile',durationMs:750,status:200})
  fail=true;await assert.rejects(timed(url,init),/SECRET_URL/)
  assert(!/PRIVATE_|SECRET_URL/.test(JSON.stringify(logs)))
  const React=require('react');let reads=0
  const panel={exports:{}}
  vm.runInNewContext(compile('app/components/PhotoAnalysisPanel.tsx'),{module:panel,exports:panel.exports,React,require:name=>name==='react'?React:name==='@/lib/supabase/server'?{getRequestUser:async()=>({data:{user:{id:'owner'}}}),createClient:async()=>({from:table=>{assert.equal(table,'ai_analyses');return {select:()=>({eq:(key,value)=>{assert.equal(key,'user_id');assert.equal(value,'owner');return {order:()=>({limit:()=>({maybeSingle:async()=>{reads++;return {data:null,error:new Error('fixture')}}})})}}})}}})}:{__esModule:true,default:()=>null}})
  const fallback=await panel.exports.default({isPro:true});assert.equal(reads,1);assert.equal(fallback.props.role,'status')
  console.log('Passed slow-read timing, unchanged fetch inputs/responses/errors, sensitive-data exclusion and isolated owner-scoped analysis failure.')
})().catch(e=>{console.error(e);process.exitCode=1})
