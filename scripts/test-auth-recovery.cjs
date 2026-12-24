// Actual auth components with synthetic SDK results; never sends email or changes an account.
const fs=require('node:fs'),vm=require('node:vm'),assert=require('node:assert/strict'),ts=require('typescript'),React=require('react')
const compile=file=>ts.transpileModule(fs.readFileSync(file,'utf8'),{compilerOptions:{module:ts.ModuleKind.CommonJS,target:ts.ScriptTarget.ES2022,jsx:ts.JsxEmit.React,esModuleInterop:true}}).outputText
function find(node,predicate){if(!React.isValidElement(node))return null;if(predicate(node))return node;for(const child of React.Children.toArray(node.props.children)){const result=find(child,predicate);if(result)return result}return null}
function setup(page,mode){
 let cursor=0,refCursor=0,calls=0,destination='',options,resolvePending,bridgeCalls=0,cookieReads=0;const values=[],refs=[]
 const operation=async(...args)=>{calls++;options=args;if(mode==='throw')throw Error('synthetic network failure');if(mode==='pending')await new Promise(resolve=>{resolvePending=resolve});return {data:{session:mode.startsWith('bridge')?{access_token:'synthetic-access',refresh_token:'synthetic-refresh'}:null},error:mode==='error'?{code:'invalid_credentials',message:'fixture rejection'}:null}}
 const imports={react:{...React,useEffect:()=>{},useState:initial=>{const i=cursor++;if(!(i in values))values[i]=initial;return [values[i],value=>{values[i]=typeof value==='function'?value(values[i]):value}]},useRef:initial=>{const i=refCursor++;return refs[i]||(refs[i]={current:initial})}},'@/lib/supabase/client':{createClient:()=>({auth:{signInWithPassword:operation,resetPasswordForEmail:operation,updateUser:operation,resend:operation}})},'@/lib/session-cookie':{sessionCookieSnapshot:()=>mode==='bridge-cookie-updated'?(cookieReads++?'new-session':'old-session'):''},'@/lib/password-strength':{MIN_PASSWORD_LENGTH:8},'@/lib/google-sign-in':{beginGoogleSignIn:operation},'next/navigation':{useRouter:()=>({push:value=>{destination=value},refresh(){}}),useSearchParams:()=>new URLSearchParams('email=synthetic%40example.invalid')},'next/link':{__esModule:true,default:()=>null}}
 const m={exports:{}};vm.runInNewContext(compile('app/(auth)/'+page+'/page.tsx'),{module:m,exports:m.exports,React,URLSearchParams,AbortSignal,fetch:async(url,options)=>{bridgeCalls++;assert.equal(url,'/api/set-session');assert(options.signal instanceof AbortSignal);assert.equal(JSON.parse(options.body).access_token,'synthetic-access');if(mode==='bridge-failure')throw Error('synthetic bridge timeout');return {ok:true}},window:{location:{origin:'https://fixture.invalid',search:''}},require:name=>{assert(name in imports,name);return imports[name]}})
 const render=()=>{cursor=0;refCursor=0;let tree=m.exports.default();if(tree.type===React.Suspense)tree=tree.props.children.type();return tree}
 const change=(id,value)=>{const field=find(render(),node=>node.props.id===id);assert(field,id);field.props.onChange({target:{value}})}
 const submit=()=>page==='verify-email'?find(render(),node=>node.type==='button').props.onClick():find(render(),node=>node.type==='form').props.onSubmit({preventDefault(){}})
 return {render,change,submit,get bridgeCalls(){return bridgeCalls},get calls(){return calls},get destination(){return destination},get options(){return options},release:()=>resolvePending?.()}
}
async function main(){
 for(const page of ['login','forgot-password','reset-password','verify-email'])for(const mode of ['error','throw','ok']){
  const h=setup(page,mode)
  if(page==='login'){h.change('login-email','synthetic@example.invalid');h.change('login-password','SyntheticPass123')}
  if(page==='forgot-password')h.change('recovery-email',' synthetic@example.invalid ')
  if(page==='reset-password'){h.change('reset-password','SyntheticPass123');h.change('reset-confirm','SyntheticPass123')}
  await h.submit();assert.equal(h.calls,1,page)
  const tree=h.render()
  if(mode!=='ok'){assert(find(tree,node=>node.props.role==='alert'),page+': failures must be visible');assert(!h.destination);const button=find(tree,node=>node.type==='button'&&(node.props.type==='submit'||page==='verify-email'));assert(button&&!button.props.disabled,page+': failure must allow retry')}
  if(page==='forgot-password'&&mode==='ok'){assert.equal(h.options[0],'synthetic@example.invalid');assert.equal(h.options[1].redirectTo,'https://fixture.invalid/auth/callback?next=/reset-password')}
  if(page==='verify-email'&&mode!=='ok')assert(!find(tree,node=>node.type==='p'&&node.props.children==='Email resent successfully!'))
 }
 for(const page of ['login','forgot-password','reset-password','verify-email']){
  const h=setup(page,'pending');if(page==='reset-password'){h.change('reset-password','SyntheticPass123');h.change('reset-confirm','SyntheticPass123')}
  const first=h.submit();await Promise.resolve();await h.submit();assert.equal(h.calls,1,page+': repeated tap must not duplicate request');h.release();await first
 }
 for(const mode of ['bridge-ok','bridge-failure','bridge-cookie-updated']){const h=setup('login',mode);await h.submit();assert.equal(h.bridgeCalls,mode==='bridge-cookie-updated'?0:1);assert.equal(h.destination,mode==='bridge-failure'?'':'/dashboard?intro=1','A failed cookie handoff must allow retry before entering a private route')}
 let profileReads=0,user={id:'fixture-owner'};const m={exports:{}},client={auth:{exchangeCodeForSession:async()=>({error:null}),getUser:async()=>({data:{user}})},from:()=>{profileReads++;throw Error('Recovery must not depend on onboarding')}}
 vm.runInNewContext(compile('app/auth/callback/route.ts'),{module:m,exports:m.exports,URL,Date,require:name=>name==='next/server'?{NextResponse:{redirect:url=>new URL(url)}}:{createClient:async()=>client}})
 const response=await m.exports.GET(new Request('https://fixture.invalid/auth/callback?code=synthetic&next=/reset-password'));assert.equal(response.href,'https://fixture.invalid/reset-password');assert.equal(profileReads,0)
 user=null;const denied=await m.exports.GET(new Request('https://fixture.invalid/auth/callback?code=synthetic&next=/reset-password'));assert.equal(denied.pathname,'/login')
 console.log('Passed actual login/recovery/reset/resend components: rejected/thrown SDK errors recover, no false resend success, duplicate taps blocked, correct PKCE recovery destination, recovery bypasses onboarding only after verified session. No real mail, credentials or account changes.')
}
main().catch(e=>{console.error(e);process.exitCode=1})
