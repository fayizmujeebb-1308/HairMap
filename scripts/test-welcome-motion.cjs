const fs=require('fs'),vm=require('vm'),ts=require('typescript'),assert=require('node:assert/strict'),React=require('react')
const source=ts.transpileModule(fs.readFileSync('app/components/AuthWelcome.tsx','utf8'),{compilerOptions:{module:ts.ModuleKind.CommonJS,jsx:ts.JsxEmit.React,esModuleInterop:true}}).outputText
for(const reduced of [false,true]){
 const values=[],timers=[],storage=new Map(),module={exports:{}};let hook=0,effects=[]
 const mocks={'react':{...React,useState:initial=>{const index=hook++;if(!(index in values))values[index]=initial;return [values[index],value=>{values[index]=value} ]},useEffect:effect=>effects.push(effect)},'next/navigation':{usePathname:()=>'/onboarding'},'next/image':{__esModule:true,default:()=>null}}
 const location={href:'https://fixture.invalid/onboarding?intro=1'},history={state:{},replaceState:(_state,_unused,path)=>{location.href='https://fixture.invalid'+path}}
 vm.runInNewContext(source,{module,exports:module.exports,React,URL,sessionStorage:{getItem:key=>storage.get(key),setItem:(key,value)=>storage.set(key,value)},window:{location,history,matchMedia:()=>({matches:reduced})},setTimeout:(fn,delay)=>{timers.push({fn,delay});return timers.length},clearTimeout:()=>{},require:name=>mocks[name]||require(name)})
 function render(){hook=0;effects=[];return module.exports.default()}
 render();effects[0]();assert.equal(new URL(location.href).searchParams.has('intro'),false)
 if(reduced){assert.equal(render(),null);assert.equal(storage.get('hairmap-welcome-seen'),'yes');continue}
 let tree=render();effects[1]();assert.equal(timers.at(-1).delay,2300);assert.equal(tree.props['aria-label'],'Continue to HairMap')
 tree.props.onClick();tree=render();assert.match(tree.props.className,/is-finishing/);effects[1]();assert.equal(timers.at(-1).delay,120);timers.at(-1).fn();assert.equal(render(),null);assert.equal(storage.get('hairmap-welcome-seen'),'yes')
}
console.log('Passed automatic welcome timing, tap-to-fast-forward, intro URL consumption and reduced-motion bypass.')
