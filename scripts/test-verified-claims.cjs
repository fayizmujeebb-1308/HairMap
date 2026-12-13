const {createClient}=require('@supabase/supabase-js'),crypto=require('node:crypto'),assert=require('node:assert/strict')
;(async()=>{
  const {privateKey,publicKey}=crypto.generateKeyPairSync('ec',{namedCurve:'P-256'})
  const jwk={...publicKey.export({format:'jwk'}),kid:'synthetic-performance-key',alg:'ES256',use:'sig'}
  const now=Math.floor(Date.now()/1000),owner='11111111-2222-4333-8444-555555555555'
  const encode=x=>Buffer.from(JSON.stringify(x)).toString('base64url')
  function token(changes={}) {
    const content=encode({alg:'ES256',kid:jwk.kid,typ:'JWT'})+'.'+encode({sub:owner,aud:'authenticated',role:'authenticated',iss:'https://claims-fixture.invalid/auth/v1',iat:now,exp:now+3600,...changes})
    return content+'.'+crypto.sign('sha256',Buffer.from(content),{key:privateKey,dsaEncoding:'ieee-p1363'}).toString('base64url')
  }
  let keys=0,users=0
  const client=createClient('https://claims-fixture.invalid','synthetic-anon-key',{auth:{persistSession:false,autoRefreshToken:false,detectSessionInUrl:false},global:{fetch:async input=>{
    const url=String(input)
    if(url.includes('/.well-known/jwks.json')){keys++;return Response.json({keys:[jwk]})}
    if(url.includes('/user')){users++;return Response.json({message:'Invalid token'},{status:401})}
    throw Error('Unexpected synthetic network request')
  }}})
  const valid=token();const first=await client.auth.getClaims(valid)
  assert.equal(first.error,null);assert.equal(first.data.claims.sub,owner)
  const repeat=await client.auth.getClaims(valid);assert.equal(repeat.data.claims.sub,owner)
  assert.equal(keys,1,'Signing keys are cached');assert.equal(users,0,'ES256 verification avoids the remote user lookup')
  const parts=valid.split('.');parts[1]=encode({sub:'attacker',exp:now+3600})
  const forged=await client.auth.getClaims(parts.join('.'));assert(forged.error);assert.equal(forged.data,null)
  const expired=await client.auth.getClaims(token({exp:now-1}));assert(expired.error);assert.equal(expired.data,null)
  const legacy=encode({alg:'HS256',typ:'JWT'})+'.'+encode({sub:owner,exp:now+3600})+'.'+Buffer.alloc(32).toString('base64url')
  const denied=await client.auth.getClaims(legacy);assert(denied.error);assert.equal(users,1,'Legacy tokens still require server verification')
  const storageKey='synthetic-refresh-session';let saved=JSON.stringify({access_token:token({exp:now-1}),refresh_token:'synthetic-refresh',expires_at:now-1,expires_in:3600,token_type:'bearer',user:{id:owner}}),refreshes=0
  const renewing=createClient('https://claims-fixture.invalid','synthetic-anon-key',{auth:{storageKey,persistSession:true,autoRefreshToken:false,detectSessionInUrl:false,storage:{getItem:()=>saved,setItem:(_key,value)=>{saved=value},removeItem:()=>{saved=null}}},global:{fetch:async input=>{
    if(String(input).includes('/token')){refreshes++;return Response.json({access_token:token(),refresh_token:'synthetic-rotated-refresh',expires_in:3600,token_type:'bearer',user:{id:owner}})}
    if(String(input).includes('/.well-known/jwks.json'))return Response.json({keys:[jwk]})
    throw Error('Unexpected refresh verification request')
  }}})
  const refreshed=await renewing.auth.getSession();assert.equal(refreshed.error,null);assert.equal(refreshed.data.session.user.id,owner);assert.equal(refreshes,1);assert.match(saved,/synthetic-rotated-refresh/)
  await renewing.auth.stopAutoRefresh()
  console.log('Passed actual SDK ES256 verification, cached JWKS, zero remote user lookups for valid asymmetric tokens, forged/expired rejection, legacy server fallback and expired-session refresh/persistence. Synthetic keys and accounts only.')
})().catch(e=>{console.error(e);process.exitCode=1})
