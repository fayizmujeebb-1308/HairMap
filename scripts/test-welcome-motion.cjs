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
  const values=[],refs=[],timers=[],storage=new Map([['hairmap-welcome-seen','yes']]);let hook=0,refHook=0,effects=[],nameRequests=0,now=0,fade=null
  const rates=[],animations=[{updatePlaybackRate:rate=>rates.push(rate)}]
  const element={getAnimations:()=>animations,animate:(frames,options)=>{assert.equal(options.duration,900);assert.equal(frames[1].opacity,0);fade={updatePlaybackRate:rate=>rates.push(rate),cancel:()=>{},onfinish:null};animations.push(fade);return fade}}
  const location={href:'https://fixture.invalid/dashboard?intro='+mode},history={state:{},replaceState:(_state,_unused,path)=>{location.href='https://fixture.invalid'+path}}
  const welcome=load('app/components/AuthWelcome.tsx',{'react':{...React,useRef:initial=>{const index=refHook++;return refs[index]||(refs[index]={current:initial})},useState:initial=>{const index=hook++;if(!(index in values))values[index]=initial;return [values[index],value=>{values[index]=typeof value==='function'?value(values[index]):value}]},useEffect:effect=>effects.push(effect)},'next/navigation':{usePathname:()=>'/dashboard'},'next/image':{__esModule:true,default:()=>null},'@/lib/welcome-name':names,'@/lib/supabase/client':{createClient:()=>({auth:{getSession:async()=>({data:{session:{user:{user_metadata:{first_name:'Alex'}}}}})}})}},{performance:{now:()=>now},sessionStorage:{getItem:key=>storage.get(key),setItem:(key,value)=>storage.set(key,value)},window:{location,history,matchMedia:()=>({matches:reduced})},fetch:async()=>{nameRequests++;return {ok:true,json:async()=>({name:'Alex'})}},setTimeout:(fn,delay)=>{timers.push({fn,delay});return timers.length},clearTimeout:()=>{}}).default
  function render(){hook=0;refHook=0;effects=[];return welcome()}
  render();effects[0]();await new Promise(resolve=>setTimeout(resolve,0));assert.equal(new URL(location.href).searchParams.has('intro'),false)
  let tree=render();refs[0].current=element;assert.ok(tree,'each sign-in or signup shows welcome even if seen before');effects[1]();const cleanup=effects[2]()
  assert.equal(timers.at(-1).delay,reduced?1600:5535)
  if(mode==='1'){assert.match(text(tree.props.children),/Welcome back/);assert.match(text(tree.props.children),/Alex/);assert.equal(nameRequests,1)}
  else{assert.match(text(tree.props.children),/Welcome/);assert.doesNotMatch(text(tree.props.children),/Alex/);assert.equal(nameRequests,0)}
  assert.match(text(tree.props.children),/Hair care/);assert.doesNotMatch(text(tree.props.children),/Tap anywhere|skip/i)
  now=500;tree.props.onClick();cleanup();tree=render();effects[1]();effects[2]();assert.ok(rates.includes(1.65));assert.ok(timers.at(-1).delay>500,'tap accelerates remaining time instead of dismissing abruptly')
  timers.at(-1).fn();tree=render();assert.ok(tree);effects[3]();if(!reduced){assert.ok(fade);assert.ok(render(),'welcome remains mounted throughout its graceful fade');fade.onfinish()};assert.equal(render(),null)
 }
 console.log('Passed single-page personalized/generic welcome, no skip prompt, 65% slower timeline, smooth tap acceleration, complete exit fade, reduced motion and private name lookup.')
})().catch(error=>{console.error(error);process.exitCode=1})
