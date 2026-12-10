const fs=require('fs'),vm=require('vm'),ts=require('typescript'),assert=require('node:assert/strict'),React=require('react')
const compile=file=>ts.transpileModule(fs.readFileSync(file,'utf8'),{compilerOptions:{module:ts.ModuleKind.CommonJS,jsx:ts.JsxEmit.React,esModuleInterop:true}}).outputText
function load(file,mocks={},extra={}){const module={exports:{}};vm.runInNewContext(compile(file),{module,exports:module.exports,React,URL,Response,AbortController,require:name=>mocks[name]||require(name),...extra});return module.exports}
const text=node=>React.Children.toArray(node).map(child=>React.isValidElement(child)?text(child.props.children):String(child)).join(' ')
;(async()=>{
 const names=load('lib/welcome-name.ts')
 assert.equal(names.welcomeName('Fayiz',{first_name:'Other'}),'Fayiz');assert.equal(names.welcomeName(null,{first_name:'Alex'}),'Alex');assert.equal(names.welcomeName('Your name',{email:'private@example.invalid'}),null);assert.equal(names.welcomeName('private@example.invalid'),null)
 let owner='',queried=0,user=null
 const client={auth:{getUser:async()=>({data:{user}})},from:()=>{queried++;return {select:()=>({eq:(_key,id)=>{owner=id;return {single:async()=>({data:{first_name:'Fayiz'}})}}})}}}
 const api=load('app/api/welcome/route.ts',{'@/lib/supabase/server':{createClient:async()=>client},'@/lib/welcome-name':names,'next/server':{NextResponse:{json:(body,options)=>Response.json(body,options)}}}).GET
 assert.equal((await api()).status,401);assert.equal(queried,0);user={id:'synthetic-owner',user_metadata:{}};const response=await api();assert.equal(owner,user.id);assert.equal((await response.json()).name,'Fayiz');assert.match(response.headers.get('cache-control'),/no-store/)
 for(const reduced of [false,true])for(const mode of ['1','2']){
  const values=[],timers=[],storage=new Map([['hairmap-welcome-seen','yes']]);let hook=0,effects=[],nameRequests=0
  const location={href:'https://fixture.invalid/dashboard?intro='+mode},history={state:{},replaceState:(_state,_unused,path)=>{location.href='https://fixture.invalid'+path}}
  const welcome=load('app/components/AuthWelcome.tsx',{'react':{...React,useState:initial=>{const index=hook++;if(!(index in values))values[index]=initial;return [values[index],value=>{values[index]=typeof value==='function'?value(values[index]):value}]},useEffect:effect=>effects.push(effect)},'next/navigation':{usePathname:()=>'/dashboard'},'next/image':{__esModule:true,default:()=>null},'@/lib/welcome-name':names,'@/lib/supabase/client':{createClient:()=>({auth:{getSession:async()=>({data:{session:{user:{user_metadata:{first_name:'Alex'}}}}})}})}},{sessionStorage:{getItem:key=>storage.get(key),setItem:(key,value)=>storage.set(key,value)},window:{location,history,matchMedia:()=>({matches:reduced})},fetch:async()=>{nameRequests++;return {ok:true,json:async()=>({name:'Alex'})}},setTimeout:(fn,delay)=>{timers.push({fn,delay});return timers.length},clearTimeout:()=>{}}).default
  function render(){hook=0;effects=[];return welcome()}
  render();effects[0]();await new Promise(resolve=>setTimeout(resolve,0));assert.equal(new URL(location.href).searchParams.has('intro'),false)
  let tree=render();assert.ok(tree,'each sign-in or signup shows welcome even if seen before');effects[1]()
  if(!reduced){assert.equal(timers.at(-1).delay,2300);timers.at(-1).fn();tree=render();effects[1]()}
  if(mode==='1'){assert.match(text(tree.props.children),/Welcome back/);assert.match(text(tree.props.children),/Alex/);assert.equal(nameRequests,1)}
  else{assert.match(text(tree.props.children),/Welcome to HairMap/);assert.doesNotMatch(text(tree.props.children),/Alex/);assert.equal(nameRequests,0)}
  assert.equal(timers.at(-1).delay,1600);tree.props.onClick();tree=render();effects[1]();assert.equal(timers.at(-1).delay,reduced?0:120);timers.at(-1).fn();assert.equal(render(),null)
 }
 console.log('Passed repeated sign-in named welcome, generic signup welcome with no name lookup, fast-forward, static reduced-motion greeting and owner-only private name lookup.')
})().catch(error=>{console.error(error);process.exitCode=1})
