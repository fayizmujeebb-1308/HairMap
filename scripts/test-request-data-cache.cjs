const fs=require('node:fs'),vm=require('node:vm'),ts=require('typescript'),assert=require('node:assert/strict')
// Exercise Next's actual bundled React cache with a fresh render dispatcher
// per synthetic request, not a process-wide memoization substitute.
const React=require('next/dist/compiled/react/react.react-server')
const internals=React.__SERVER_INTERNALS_DO_NOT_USE_OR_WARN_USERS_THEY_CANNOT_UPGRADE
let current,clients=0,authCalls=0,profileCalls=0
const moduleObject={exports:{}}
const mocks={
  react:React,
  '@/lib/supabase/performance':{timedSupabaseFetch:()=>()=>{throw Error('Unexpected network in cache test')}},
  'next/headers':{cookies:async()=>({getAll:()=>[{name:'fixture-owner',value:current.owner}],set(){}})},
  '@/lib/supabase/config':{AUTH_STORAGE_KEY:'fixture'},
  '@supabase/ssr':{createServerClient:(_url,_key,options)=>{
    clients++;const owner=options.cookies.getAll()[0].value
    return {auth:{getSession:async()=>({data:{session:owner==='guest'?null:{user:{id:owner}}},error:null}),getUser:async()=>{authCalls++;if(current.overlap)await new Promise(resolve=>{current.finishVerification=resolve});return {data:{user:owner==='guest'?null:{id:current.mismatch?'other-owner':owner}},error:current.authFail?new Error('Synthetic rejected identity'):null}}},from:table=>{
      assert.equal(table,'profiles');return {select:columns=>{
        assert.ok(!columns.includes('purchase_token'));assert.ok(!columns.includes('customer_id'));assert.ok(!columns.includes('*'))
        return {eq:(column,id)=>{
          assert.equal(column,'user_id');assert.equal(id,owner)
          return {single:async()=>{
            profileCalls++;if(current.overlap){assert.equal(typeof current.finishVerification,'function');current.finishVerification()}
            return {data:current.fail?null:{user_id:owner,subscription_status:current.pro?'pro':'free'},error:current.fail?new Error('fixture error'):null}
          }}
        }}
      }}
    }}
  }},
}
vm.runInNewContext(ts.transpileModule(fs.readFileSync('lib/supabase/server.ts','utf8'),{compilerOptions:{module:ts.ModuleKind.CommonJS}}).outputText,{module:moduleObject,exports:moduleObject.exports,process:{env:{}},require:name=>mocks[name]||require(name)})
async function request(owner,pro=false,fail=false,identity={}){
  current={owner,pro,fail,...identity};const roots=new Map();internals.A={getCacheForType:type=>{if(!roots.has(type))roots.set(type,type());return roots.get(type)}}
  try{return await Promise.all([moduleObject.exports.getRequestUser(),moduleObject.exports.getRequestUser(),moduleObject.exports.getRequestProfile(),moduleObject.exports.getRequestProfile(),moduleObject.exports.createClient()])}finally{internals.A=null}
}
;(async()=>{
  const first=await request('owner-A',true);assert.equal(first[2].data.user_id,'owner-A');assert.equal(first[2].data.subscription_status,'pro');assert.equal(authCalls,1);assert.equal(profileCalls,1);assert.equal(clients,1)
  const second=await request('owner-B');assert.equal(second[2].data.user_id,'owner-B');assert.equal(second[2].data.subscription_status,'free');assert.equal(authCalls,2);assert.equal(profileCalls,2);assert.equal(clients,2)
  const revoked=await request('owner-A');assert.equal(revoked[2].data.subscription_status,'free','New request must see changed entitlement')
  const guest=await request('guest');assert.equal(guest[0].data.user,null);assert.equal(guest[2].data,null);assert.equal(profileCalls,3)
  const failed=await request('owner-A',false,true);assert.ok(failed[2].error);assert.equal(failed[2].data,null)
  const overlapped = await request('owner-C', true, false, { overlap: true })
  assert.equal(overlapped[2].data.user_id, 'owner-C', 'Profile read must start before identity verification finishes')
  const rejected = await request('owner-C', true, false, { authFail: true })
  assert.equal(rejected[2].data, null, 'An unverified identity must never receive the candidate profile')
  const changed = await request('owner-C', true, false, { mismatch: true })
  assert.equal(changed[2].data, null, 'Account changes must fail closed')
  for(const pathname of ['/','/login','/signup','/dashboard','/log/setup','/progress','/streak']){
    let refreshes=0;const timezoneModule={exports:{}}
    vm.runInNewContext(ts.transpileModule(fs.readFileSync('app/components/TrackingTimezone.tsx','utf8'),{compilerOptions:{module:ts.ModuleKind.CommonJS}}).outputText,{module:timezoneModule,exports:timezoneModule.exports,Intl,document:{cookie:''},location:{protocol:'https:',pathname},require:name=>name==='react'?{useEffect:fn=>fn()}:name==='next/navigation'?{useRouter:()=>({refresh:()=>refreshes++})}:require(name)})
    timezoneModule.exports.default()
    assert.equal(refreshes,/^\/(dashboard|log|progress|streak)(\/|$)/.test(pathname)?1:0)
  }
  for(const isPro of [true,false]) for(const currentPath of ['/photos','/upgrade']){
    const navModule={exports:{}}
    const history=[]
    vm.runInNewContext(ts.transpileModule(fs.readFileSync('app/components/BottomNav.tsx','utf8'),{compilerOptions:{module:ts.ModuleKind.CommonJS,jsx:ts.JsxEmit.React,esModuleInterop:true}}).outputText,{module:navModule,exports:navModule.exports,React:require('react'),encodeURIComponent,window:{history:{pushState:(_state,_title,url)=>history.push(url)}},require:name=>name==='next/navigation'?{usePathname:()=>currentPath,useSearchParams:()=>new URLSearchParams('from=/photos')}:name==='./PlanContext'?{usePlan:()=>({isPro})}:{__esModule:true,default:()=>null}})
    const links=navModule.exports.default().props.children.props.children
    assert.equal(links.length,5)
    for(let i=0;i<links.length;i++){
      const path=['/dashboard','/photos','/log','/coach','/account'][i]
      assert.equal(links[i].props.href,isPro||path==='/account'?path:'/upgrade?from='+encodeURIComponent(path))
      const expectedPrefetch = path === '/photos' || (!isPro && path !== '/account') ? false : isPro ? true : undefined
      assert.equal(links[i].props.prefetch, expectedPrefetch, 'Only inactive, accessible Pro tabs should request full preloading')
      let prevented=false
      links[i].props.onNavigate({preventDefault(){prevented=true}})
      assert.equal(prevented,!isPro&&currentPath==='/upgrade'&&path!=='/account')
    }
    assert.equal(links[1].props['aria-current'],'page')
    assert.deepEqual(history,!isPro&&currentPath==='/upgrade'?['/upgrade?from=%2Fdashboard','/upgrade?from=%2Flog','/upgrade?from=%2Fcoach']:[])
  }
  console.log('Passed actual React request-cache deduplication: one verified user and profile read per render; owner isolation, fresh entitlements, guest/error handling and exclusion of billing credentials. Synthetic requests only.')
})().catch(error=>{console.error(error);process.exitCode=1})
