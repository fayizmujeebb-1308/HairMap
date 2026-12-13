// Run after npm run build. Uses only local synthetic auth and an isolated server.
require('node:dns').setDefaultResultOrder('ipv4first')
const http=require('node:http'),net=require('node:net'),{spawn}=require('node:child_process'),assert=require('node:assert/strict')
async function freePort(){const s=net.createServer();await new Promise(r=>s.listen(0,'127.0.0.1',r));const port=s.address().port;await new Promise(r=>s.close(r));return port}
;(async()=>{
  let child;const firstAuthDelay=Number(process.env.HAIRMAP_TEST_FIRST_AUTH_DELAY_MS||0);assert(Number.isFinite(firstAuthDelay)&&firstAuthDelay>=0&&firstAuthDelay<=5000);const owner='11111111-2222-4333-8444-555555555555';let authReads=0,profileReads=0,unexpectedReads=0,privateReads=0,logoutCalls=0,plan='free',rejectAuth=false
  const auth=http.createServer((req,res)=>{
    if(req.url==='/auth/v1/user'){authReads++;if(rejectAuth){res.statusCode=401;res.setHeader('content-type','application/json');res.end(JSON.stringify({message:'Invalid token'}));return}res.setHeader('content-type','application/json');{const send=()=>res.end(JSON.stringify({id:owner,aud:'authenticated',role:'authenticated',email:'fixture@example.invalid',app_metadata:{},user_metadata:{},created_at:'2026-01-01T00:00:00Z'}));if(authReads===1&&firstAuthDelay) setTimeout(send,firstAuthDelay);else send()}}
    else if(req.url.startsWith('/auth/v1/logout')){logoutCalls++;res.statusCode=204;res.end()}
    else if(req.url.startsWith('/rest/v1/profiles?')){profileReads++;res.setHeader('content-type','application/json');res.end(JSON.stringify({user_id:owner,subscription_status:plan,onboarding_completed:true,first_name:'Fixture',created_at:'2026-01-01'}))}
    else if(req.url.startsWith('/rest/v1/')){privateReads++;res.setHeader('content-type','application/json');
      if(req.url.includes('/rpc/hairmap_activity_overview'))res.end(JSON.stringify([{today:new Date().toISOString().slice(0,10),total_entries:150001,total_days:401,current_streak:401,longest_streak:403,recent_days:[]}]));
      else if(req.url.includes('/ai_analyses'))res.end('null');
      else res.end('[]');
    }
    else {unexpectedReads++;res.statusCode=404;res.end()}
  })
  try {
    await new Promise(r=>auth.listen(0,'127.0.0.1',r));const port=await freePort()
    child=spawn(process.execPath,['node_modules/next/dist/bin/next','start','-H','127.0.0.1','-p',String(port)],{cwd:process.cwd(),env:{...process.env,NODE_ENV:'production',NEXT_PUBLIC_SUPABASE_URL:'http://127.0.0.1:'+auth.address().port,NEXT_PUBLIC_SUPABASE_ANON_KEY:'synthetic-local-anon'},stdio:'ignore',windowsHide:true})
    // Next's local route handlers use localhost as their canonical origin.
    const base='http://localhost:'+port;let ready=false
    for(let i=0;i<60;i++){try{if((await fetch(base+'/offline')).ok){ready=true;break}}catch{}await new Promise(r=>setTimeout(r,100))}
    assert(ready,'Local production server did not start')
    const now=Math.floor(Date.now()/1000),encode=x=>Buffer.from(JSON.stringify(x)).toString('base64url')
    const access=encode({alg:'HS256',typ:'JWT'})+'.'+encode({sub:owner,exp:now+3600,iat:now,role:'authenticated',aud:'authenticated'})+'.'+Buffer.alloc(32).toString('base64url')
    const session={access_token:access,refresh_token:'synthetic-refresh',expires_at:now+3600,expires_in:3600,token_type:'bearer',user:{id:owner}}
    const cookie='hairmap-session=base64-'+encode(session)
    const response=await fetch(base+'/',{headers:{cookie},redirect:'manual'})
    assert.equal(response.status,307,'Launch must use an HTTP redirect, not a streamed 200 document; local diagnostic '+JSON.stringify({authReads,profileReads,unexpectedReads,privateReads,location:response.headers.get('location')}))
    assert.equal(response.headers.get('location'),'/dashboard');assert.equal(authReads,1)
    const hinted=await fetch(base+'/',{headers:{cookie:'hairmap-app-launch=1'},redirect:'manual'})
    assert.equal(hinted.status,307);assert.equal(new URL(hinted.headers.get('location'),base).pathname,'/dashboard');assert.equal(authReads,1,'Native launch hint skips landing-page auth work')
    const freeHint=await fetch(base+'/',{headers:{cookie:'hairmap-app-launch=paywall'},redirect:'manual'});assert.equal(freeHint.status,307);assert.equal(new URL(freeHint.headers.get('location'),base).pathname,'/upgrade');
    const freeHintGuest=await fetch(base+'/upgrade?launch=1',{redirect:'manual'});assert.ok(freeHintGuest.headers.get('location')?.includes('/login')||(await freeHintGuest.text()).includes('/login?next='),'Paywall hint cannot bypass authentication');
    const guarded=await fetch(base+'/dashboard',{headers:{cookie:'hairmap-app-launch=1'},redirect:'manual'})
    assert.equal(guarded.status,307);assert.equal(new URL(guarded.headers.get('location'),base).pathname,'/login','A routing hint must not grant access without a valid session')
    for(const path of ['/dashboard','/photos','/log','/log/setup','/coach','/progress','/learn','/learn/minoxidil-explained','/streak']) {
      const before=profileReads,unknownBefore=unexpectedReads,privateBefore=privateReads,authBefore=authReads;
      const guarded=await fetch(base+path,{headers:{cookie},redirect:'manual'}),body=await guarded.text();
      assert.ok(guarded.headers.get('location')?.includes('/upgrade')||body.includes('/upgrade?'),'Unpaid page must redirect: '+path);
      assert.equal(profileReads-before,1,'Exactly one fresh regional profile lookup for '+path);
      assert.equal(authReads-authBefore,1,'Exactly one verified account request, without middleware key/user calls');
      assert.equal(unexpectedReads,unknownBefore,'Unpaid page must not start its private data queries');assert.equal(privateReads,privateBefore,'No private page query before entitlement verification');
    }
    plan='pro';
    for(const path of ['/learn','/dashboard','/photos','/log','/progress','/streak']){
      const before=profileReads,authBefore=authReads,paid=await fetch(base+path,{headers:{cookie}}),body=await paid.text();
      assert.equal(paid.status,200);assert(!body.includes('NEXT_HTTP_ERROR_FALLBACK;500'), 'Paid screen must not fail: '+path);
      assert.equal(profileReads-before,1);assert.equal(authReads-authBefore,1);
      if(['/dashboard','/log','/progress','/streak'].includes(path))assert(body.includes('401'),'Large-history summary must reach actual paid HTML: '+path);
    }
    const staleHint=await fetch(base+'/upgrade?launch=1',{headers:{cookie},redirect:'manual'});assert.ok(staleHint.headers.get('location')?.includes('/dashboard')||(await staleHint.text()).includes('/dashboard'),'New Pro membership overrides stale free routing hint');
    plan='free';const revoked=await fetch(base+'/learn',{headers:{cookie},redirect:'manual'});assert.ok(revoked.headers.get('location')?.includes('/upgrade')||(await revoked.text()).includes('/upgrade?'),'New request must see plan revocation');
    rejectAuth=true;
    for(const path of ['/dashboard','/photos','/log/setup','/account','/onboarding','/upgrade']) {
      const before=profileReads,r=await fetch(base+path,{headers:{cookie},redirect:'manual'}),body=await r.text();
      assert.ok(r.headers.get('location')?.includes('/login')||body.includes('/login'),'Stored session must not authorize a rejected token: '+path);
      assert.equal(profileReads,before,'Rejected identity must not read profiles');
    }
    rejectAuth=false;
    const guest=await fetch(base+'/');assert.equal(guest.status,200);assert.match(await guest.text(),/Sign in/)
    const foreignSignout=await fetch(base+'/auth/signout',{method:'POST',headers:{cookie,origin:'https://untrusted.invalid'},redirect:'manual'});assert.equal(foreignSignout.status,403);assert.equal(logoutCalls,0);
    const signout=await fetch(base+'/auth/signout',{method:'POST',headers:{cookie,origin:base},redirect:'manual'});assert.equal(signout.status,303,'Sign-out response: '+await signout.text());assert.equal(logoutCalls,1);assert(signout.headers.get('set-cookie')?.includes('hairmap-session='));
    console.log('Passed real Next production HTTP checks: native launch hints, stale-plan recovery, all nine paid gates with one verified user/profile read, revocation, forged-session rejection, and guest landing. No production credentials or data used.')
  } finally {if(child && child.exitCode===null){child.kill();await new Promise(r=>child.once('exit',r))}await new Promise(r=>auth.close(r))}
})().catch(e=>{console.error(e);process.exitCode=1})
