const fs = require('node:fs')
const vm = require('node:vm')
const assert = require('node:assert/strict')
const ts = require('typescript')
const {createBrowserClient,createServerClient} = require('@supabase/ssr')
function load(file, imports={}, globals={}) {
  const module={exports:{}}
  vm.runInNewContext(ts.transpileModule(fs.readFileSync(file,'utf8'),{compilerOptions:{module:ts.ModuleKind.CommonJS}}).outputText,{
    module,exports:module.exports,URL,...globals,require:name=>imports[name]||require(name),
  })
  return module.exports
}
const {AUTH_STORAGE_KEY}=load('lib/supabase/config.ts')
async function main() {
  const document = { cookie: 'hairmap-session-code-verifier=synthetic; unrelated=example' }
  const snapshot = load('lib/session-cookie.ts', {
    '@/lib/supabase/config': { AUTH_STORAGE_KEY },
  }, { document }).sessionCookieSnapshot
  assert.equal(snapshot(), '', 'A PKCE verifier must not count as a persisted session')
  document.cookie += '; hairmap-session.1=chunk-b; hairmap-session.0=chunk-a'
  assert.equal(snapshot(), 'hairmap-session.0=chunk-a;hairmap-session.1=chunk-b')
  document.cookie = 'hairmap-session=session'
  assert.equal(snapshot(), 'hairmap-session=session')
  const jar=new Map()
  const cookieOptions=[]
  const cookies={getAll:()=>[...jar].map(([name,value])=>({name,value})),setAll:changes=>changes.forEach(({name,value,options})=>{cookieOptions.push(options);if(options?.maxAge===0)jar.delete(name);else jar.set(name,value)})}
  const user={id:'11111111-2222-4333-8444-555555555555',email:'fixture@example.invalid',aud:'authenticated',role:'authenticated',app_metadata:{},user_metadata:{},created_at:new Date().toISOString()}
  const enc=value=>Buffer.from(JSON.stringify(value)).toString('base64url')
  const accessToken=`${enc({alg:'HS256',typ:'JWT'})}.${enc({sub:user.id,role:'authenticated',exp:Math.floor(Date.now()/1000)+3600})}.fixture`
  let receivedVerifier
  const fakeFetch=async(url,options)=>{
    if(String(url).includes('/token')) {
      receivedVerifier=JSON.parse(options.body).code_verifier
      return new Response(JSON.stringify({access_token:accessToken,refresh_token:'fixture-refresh-token',token_type:'bearer',expires_in:3600,user}),{status:200,headers:{'content-type':'application/json'}})
    }
    if(String(url).endsWith('/user'))return new Response(JSON.stringify(user),{status:200,headers:{'content-type':'application/json'}})
    throw Error('Unexpected network request in fixture')
  }
  const options={isSingleton:false,auth:{storageKey:AUTH_STORAGE_KEY,autoRefreshToken:false},cookies,global:{fetch:fakeFetch}}
  const browser=createBrowserClient('https://fixture.supabase.co','fixture-public-key',options)
  const login=await browser.auth.signInWithOAuth({provider:'google',options:{skipBrowserRedirect:true,redirectTo:'https://hair-map.vercel.app/auth/callback'}})
  assert.equal(login.error,null)
  assert.ok([...jar.keys()].some(name=>name.startsWith(AUTH_STORAGE_KEY)&&name.includes('code-verifier')),'browser writes verifier in shared cookie namespace')
  const server=createServerClient('https://fixture.supabase.co','fixture-public-key',options)
  const exchange=await server.auth.exchangeCodeForSession('fixture-code')
  assert.equal(exchange.error,null)
  assert.ok(receivedVerifier,'server reads browser verifier')
  assert.equal((await server.auth.getUser()).data.user.id,user.id)
  const freshBrowser=createBrowserClient('https://fixture.supabase.co','fixture-public-key',options)
  assert.equal((await freshBrowser.auth.getUser()).data.user.id,user.id,'new browser client reads server session')
  assert.ok(cookieOptions.every(option=>option.httpOnly!==true),'SDK cookies remain readable by its browser client')
  const nativeStart=await freshBrowser.auth.signInWithOAuth({provider:'google',options:{skipBrowserRedirect:true,redirectTo:'com.hairmap.app2://auth/callback'}})
  assert.equal(new URL(nativeStart.data.url).searchParams.get('redirect_to'),'com.hairmap.app2://auth/callback')
  const nativeReturn=createServerClient('https://fixture.supabase.co','fixture-public-key',options)
  assert.equal((await nativeReturn.auth.exchangeCodeForSession('native-return-code')).error,null,'native WebView callback retains PKCE verifier')

  let client={auth:{exchangeCodeForSession:async()=>({error:null}),getUser:async()=>({data:{user}})},from:()=>({select:()=>({eq:()=>({single:async()=>({data:{onboarding_completed:true}})})})})}
  const callback=load('app/auth/callback/route.ts',{'@/lib/supabase/server':{createClient:async()=>client},'next/server':{NextResponse:{redirect:url=>new URL(url)}}}).GET
  let redirect=await callback(new Request('https://hair-map.vercel.app/auth/callback'))
  assert.equal(redirect.pathname,'/login','failed callback must not lead to a 404')
  assert.equal(redirect.searchParams.get('error'),'auth_error')
  redirect=await callback(new Request('https://hair-map.vercel.app/auth/callback?code=fixture&next=/account'))
  assert.equal(redirect.pathname,'/account')
  for(const next of ['@evil.example','//evil.example','/\\evil.example','/\n/evil.example','/\t/evil.example','https://evil.example']) {
    redirect=await callback(new Request('https://hair-map.vercel.app/auth/callback?code=fixture&next='+encodeURIComponent(next)))
    assert.equal(redirect.origin,'https://hair-map.vercel.app','callback cannot leave the app')
    assert.equal(redirect.pathname,'/dashboard')
  }
  client.auth.exchangeCodeForSession=async()=>({error:{message:'fixture expired code'}})
  redirect=await callback(new Request('https://hair-map.vercel.app/auth/callback?code=expired&next=/account'))
  assert.equal(redirect.pathname,'/login')
  assert.equal(redirect.searchParams.get('next'),'/account')
  console.log('Passed actual Supabase SDK browser/server PKCE exchange, shared-cookie session restoration, failed callback recovery, and redirect safety checks.')
}
main().catch(error=>{console.error(error);process.exitCode=1})
