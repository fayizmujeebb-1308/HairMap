// Run after npm run build. Uses only local synthetic auth and an isolated server.
const http=require('node:http'),net=require('node:net'),{spawn}=require('node:child_process'),assert=require('node:assert/strict')
async function freePort(){const s=net.createServer();await new Promise(r=>s.listen(0,'127.0.0.1',r));const port=s.address().port;await new Promise(r=>s.close(r));return port}
;(async()=>{
  let child;const owner='11111111-2222-4333-8444-555555555555';let authReads=0
  const auth=http.createServer((req,res)=>{
    if(req.url==='/auth/v1/user'){authReads++;res.setHeader('content-type','application/json');res.end(JSON.stringify({id:owner,aud:'authenticated',role:'authenticated',email:'fixture@example.invalid',app_metadata:{},user_metadata:{},created_at:'2026-01-01T00:00:00Z'}))}
    else {res.statusCode=404;res.end()}
  })
  try {
    await new Promise(r=>auth.listen(0,'127.0.0.1',r));const port=await freePort()
    child=spawn(process.execPath,['node_modules/next/dist/bin/next','start','-H','127.0.0.1','-p',String(port)],{cwd:process.cwd(),env:{...process.env,NODE_ENV:'production',NEXT_PUBLIC_SUPABASE_URL:'http://127.0.0.1:'+auth.address().port,NEXT_PUBLIC_SUPABASE_ANON_KEY:'synthetic-local-anon'},stdio:'ignore',windowsHide:true})
    const base='http://127.0.0.1:'+port;let ready=false
    for(let i=0;i<60;i++){try{if((await fetch(base+'/offline')).ok){ready=true;break}}catch{}await new Promise(r=>setTimeout(r,100))}
    assert(ready,'Local production server did not start')
    const now=Math.floor(Date.now()/1000),encode=x=>Buffer.from(JSON.stringify(x)).toString('base64url')
    const access=encode({alg:'HS256',typ:'JWT'})+'.'+encode({sub:owner,exp:now+3600,iat:now,role:'authenticated',aud:'authenticated'})+'.'+Buffer.alloc(32).toString('base64url')
    const session={access_token:access,refresh_token:'synthetic-refresh',expires_at:now+3600,expires_in:3600,token_type:'bearer',user:{id:owner}}
    const cookie='hairmap-session=base64-'+encode(session)
    const response=await fetch(base+'/',{headers:{cookie},redirect:'manual'})
    assert.equal(response.status,307,'Launch must use an HTTP redirect, not a streamed 200 document')
    assert.equal(response.headers.get('location'),'/dashboard');assert.equal(authReads,1)
    const hinted=await fetch(base+'/',{headers:{cookie:'hairmap-app-launch=1'},redirect:'manual'})
    assert.equal(hinted.status,307);assert.equal(new URL(hinted.headers.get('location'),base).pathname,'/dashboard');assert.equal(authReads,1,'Native launch hint skips landing-page auth work')
    const guarded=await fetch(base+'/dashboard',{headers:{cookie:'hairmap-app-launch=1'},redirect:'manual'})
    assert.equal(guarded.status,307);assert.equal(new URL(guarded.headers.get('location'),base).pathname,'/login','A routing hint must not grant access without a valid session')
    const guest=await fetch(base+'/');assert.equal(guest.status,200);assert.match(await guest.text(),/Sign in/)
    console.log('Passed real Next production HTTP launch: one synthetic auth read, 307 redirect to dashboard before rendering, and guest landing. No production credentials or data used.')
  } finally {if(child){child.kill();await new Promise(r=>child.once('exit',r))}await new Promise(r=>auth.close(r))}
})().catch(e=>{console.error(e);process.exitCode=1})
