const fs=require('node:fs'),vm=require('node:vm'),ts=require('typescript'),assert=require('node:assert/strict'),React=require('react')
const compile=p=>ts.transpileModule(fs.readFileSync(p,'utf8'),{compilerOptions:{module:ts.ModuleKind.CommonJS,jsx:ts.JsxEmit.React,esModuleInterop:true}}).outputText
;(async()=>{
  for(const user of [null,{id:'synthetic-owner'}]) {
    const module={exports:{}}
    vm.runInNewContext(compile('app/page.tsx'),{module,exports:module.exports,React,require:name=>{
      if(name==='react')return React
      if(name==='next/navigation')return {redirect:path=>{throw Error('REDIRECT:'+path)}}
      if(name==='@/lib/supabase/server')return {createClient:async()=>({auth:{getUser:async()=>({data:{user}})},from:()=>{throw Error('REDUNDANT_PROFILE_READ')}})}
      return {__esModule:true,default:()=>null}
    }})
    if(user)await assert.rejects(module.exports.default(),/REDIRECT:\/dashboard/)
    else assert.equal((await module.exports.default()).type,'main')
  }
  const module={exports:{}}
  vm.runInNewContext(compile('lib/photo-overview.ts'),{module,exports:module.exports,require:()=>{throw Error('Unexpected runtime dependency')}})
  let calls=0
  const result=await module.exports.readPhotoOverview({rpc:async(...args)=>{
    calls++;assert.deepEqual(args,['hairmap_photo_overview'])
    return {data:[{angle:'front',photo_count:100000,first_id:'a',first_taken_at:null,first_storage_path:'owner/a',latest_id:'b',latest_taken_at:'2026-12-11',latest_storage_path:'owner/b'}],error:null}
  }})
  assert.equal(calls,1);assert.equal(result[0].count,100000);assert.equal(result[0].first.taken_at,null);assert.equal(result[0].latest.id,'b')
  await assert.rejects(module.exports.readPhotoOverview({rpc:async()=>({data:null,error:{message:'failure'}})}),/could not be loaded/)
  console.log('Passed verified-user entry redirect without redundant profile read, guest landing, bounded overview mapping and query-error handling.')
})().catch(e=>{console.error(e);process.exitCode=1})
