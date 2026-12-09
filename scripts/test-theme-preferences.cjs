const fs = require('node:fs')
const vm = require('node:vm')
const assert = require('node:assert/strict')
const ts = require('typescript')
const React = require('react')
function load(file, imports={}, globals={}) {
  const module={exports:{}}
  vm.runInNewContext(ts.transpileModule(fs.readFileSync(file,'utf8'),{compilerOptions:{module:ts.ModuleKind.CommonJS,jsx:ts.JsxEmit.React,esModuleInterop:true}}).outputText,{
    module,exports:module.exports,require:name=>imports[name]||require(name),...globals,
  })
  return module.exports
}
const theme=load('lib/themes.ts')
const persistence=load('lib/theme-preferences.ts')
const checkError={code:'23514',message:'new row violates check constraint "profiles_theme_check"'}
function clientWith(write) {
  return {auth:{getUser:async()=>({data:{user:{id:'fixture-user'}},error:null})},from:()=>({update:value=>({eq:(_key,userId)=>write(value.theme,userId)})})}
}
async function main() {
  for(const [id,legacy] of [['botanical','clinical'],['editorial','blossom'],['midnight','dark']]) {
    let writes=[]
    const client=clientWith(async(value,user)=>{writes.push(value);assert.equal(user,'fixture-user');return {error:value===id?checkError:null}})
    assert.equal((await persistence.saveThemePreference(client,'fixture-user',id)).error,null)
    assert.deepEqual(writes,[id,legacy])
    assert.equal(theme.normalizeTheme(legacy),id)
    writes=[]
    const modern=clientWith(async value=>{writes.push(value);return {error:null}})
    await persistence.saveThemePreference(modern,'fixture-user',id)
    assert.deepEqual(writes,[id],'modern schema should save canonical ID once')
  }
  for(const error of [{code:'42501',message:'permission denied'},{code:'23514',message:'another_check'},{code:'42703',message:'column missing'}]) {
    let writes=0
    const result=await persistence.saveThemePreference(clientWith(async()=>{writes++;return {error}}),'fixture-user','botanical')
    assert.equal(result.error,error)
    assert.equal(writes,1,'unrelated failures must not be retried as legacy themes')
  }
  await assert.rejects(persistence.saveThemePreference(clientWith(async()=>{throw Error('offline')}),'fixture-user','botanical'),/offline/)

  // Drive the actual picker's rapid-click handlers while its first save waits.
  const writes=[]
  let finishFirst
  const first=new Promise(resolve=>{finishFirst=resolve})
  const client=clientWith(async value=>{writes.push(value);if(writes.length===1)await first;return {error:null}})
  let stateIndex=0
  const hooks={...React,useEffect:()=>{},useRef:value=>({current:value}),useState:()=>[["botanical",'',true][stateIndex++],()=>{}]}
  const picker=load('app/components/ThemePicker.tsx',{
    react:hooks,'@/lib/supabase/client':{createClient:()=>client},'@/lib/themes':theme,'@/lib/theme-preferences':persistence,
  },{React,document:{documentElement:{setAttribute:()=>{}}},window:{dispatchEvent:()=>{}},Event:class{},localStorage:{setItem:()=>{}}}).default
  const tree=picker()
  const buttons=[]
  function walk(node) {if(Array.isArray(node))return node.forEach(walk);if(!React.isValidElement(node))return;if(node.type==='button')buttons.push(node);walk(node.props.children)}
  walk(tree)
  const flush=()=>new Promise(resolve=>setImmediate(resolve))
  buttons[0].props.onClick()
  await flush()
  assert.deepEqual(writes,['botanical'])
  buttons[1].props.onClick()
  await flush()
  assert.deepEqual(writes,['botanical'],'second save waits for the older request')
  finishFirst()
  await flush()
  assert.deepEqual(writes,['botanical','editorial'],'latest account choice wins')
  console.log('Passed legacy/current theme persistence, unrelated-error handling, offline rejection, and rapid-choice save ordering checks.')
}
main().catch(error=>{console.error(error);process.exit(1)})
