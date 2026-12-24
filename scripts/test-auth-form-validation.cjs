const fs=require('node:fs'),vm=require('node:vm'),ts=require('typescript'),assert=require('node:assert/strict'),React=require('react')
const compile=file=>ts.transpileModule(fs.readFileSync(file,'utf8'),{compilerOptions:{module:ts.ModuleKind.CommonJS,target:ts.ScriptTarget.ES2022,jsx:ts.JsxEmit.React,esModuleInterop:true}}).outputText
const policy={exports:{}};vm.runInNewContext(compile('lib/password-strength.ts'),{module:policy,exports:policy.exports})
function find(tree,predicate){if(!React.isValidElement(tree))return null;if(predicate(tree))return tree;for(const child of React.Children.toArray(tree.props.children)){const match=find(child,predicate);if(match)return match}return null}
async function main(){
 for(const password of ['A1!','Ab1!xy','A1!xyz7'])assert.equal(policy.exports.getPasswordStrength(password).score,0)
 const values=[],refs=[];let cursor=0,refCursor=0,submitted=0,destination='',captured,outcome='verify',bridgeCalls=0
 const module={exports:{}},imports={react:{...React,useRef:initial=>{const i=refCursor++;return refs[i]||(refs[i]={current:initial})},useState:initial=>{const i=cursor++;if(!(i in values))values[i]=initial;return [values[i],value=>{values[i]=typeof value==='function'?value(values[i]):value}]}},'@/lib/session-cookie':{sessionCookieSnapshot:()=>''},'@/lib/password-strength':policy.exports,'@/lib/supabase/client':{createClient:()=>({auth:{signUp:async body=>{submitted++;captured=body;if(outcome==='throw')throw Error('Synthetic network failure');return {data:{session:outcome==='verify'?null:{access_token:'synthetic-access',refresh_token:'synthetic-refresh'}},error:null}}}})},'next/navigation':{useRouter:()=>({push:path=>{destination=path}})},'next/link':{__esModule:true,default:()=>null},'@/lib/google-sign-in':{beginGoogleSignIn:()=>{}}}
 vm.runInNewContext(compile('app/(auth)/signup/page.tsx'),{module,exports:module.exports,React,AbortSignal,fetch:async()=>{bridgeCalls++;return {ok:outcome!=='bridge-rejected'}},window:{sessionStorage:{setItem(){}},location:{origin:'https://fixture.invalid'}},require:name=>imports[name]})
 const render=()=>{cursor=0;refCursor=0;return module.exports.default()}
 const set=(id,value)=>{find(render(),node=>node.props.id===id).props.onChange({target:{value}})}
 set('first-name','  Alex  ');set('last-name','  Example  ');set('signup-email','fixture@example.invalid')
 find(render(),node=>node.type==='input'&&node.props.type==='checkbox').props.onChange({target:{checked:true}})
 for(const password of ['A1!','Ab1!xy','A1!xyz7']){set('signup-password',password);set('signup-confirm',password);await find(render(),node=>node.type==='form').props.onSubmit({preventDefault(){}});assert.equal(submitted,0);assert(values.some(value=>typeof value==='string'&&value.includes('at least 8')))}
 set('signup-password','SyntheticPass123');set('signup-confirm','SyntheticPass123');await find(render(),node=>node.type==='form').props.onSubmit({preventDefault(){}})
 assert.equal(submitted,1);assert.equal(captured.options.data.first_name,'Alex');assert.equal(captured.options.data.last_name,'Example');assert.equal(destination,'/verify-email?intro=2')
 assert.equal(find(render(),node=>node.props.id==='signup-password').props.minLength,8)
 assert.equal(find(render(),node=>node.props.id==='first-name').props.maxLength,80)
 for (const nextOutcome of ['bridge-rejected', 'throw', 'session-ok']) {
  outcome = nextOutcome
  destination = ''
  await find(render(), node => node.type === 'form').props.onSubmit({ preventDefault() {} })
  if (outcome === 'session-ok') assert.equal(destination, '/onboarding?intro=2')
  else {
   assert.equal(destination, '')
   assert(find(render(), node => node.props.role === 'alert'), 'Failed signup must display a recoverable error')
  }
 }
 assert.equal(bridgeCalls, 2)
 console.log('Passed actual signup form short-password denial, matching HTML constraints, bounded/trimmed names and valid synthetic submission. No account was created.')
}
main().catch(e=>{console.error(e);process.exitCode=1})
