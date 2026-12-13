const fs = require('node:fs'), assert = require('node:assert/strict')
const vm = require('node:vm'), ts = require('typescript')
function loadPure(file){const m={exports:{}};vm.runInNewContext(ts.transpileModule(fs.readFileSync(file,'utf8'),{compilerOptions:{module:ts.ModuleKind.CommonJS,target:ts.ScriptTarget.ES2022}}).outputText,{module:m,exports:m.exports,Number,Date,Map,Set});return m.exports}
const { PGlite } = require('../audit-verification/sql-runtime/node_modules/@electric-sql/pglite')

;(async () => {
  const db = new PGlite()
  const owner = '11111111-2222-4333-8444-555555555555'
  const other = '22222222-2222-4333-8444-555555555555'
  try {
    await db.exec(`create role anon; create role authenticated; create schema auth;
      create function auth.uid() returns uuid language sql as
      $$select nullif(current_setting('test.uid',true),'')::uuid$$;
      create table progress_photos(id uuid primary key,user_id uuid not null,angle text not null,
        taken_at timestamptz,storage_path text not null);
      alter table progress_photos enable row level security;
      create policy "Users can manage own photos" on progress_photos for all using(auth.uid()=user_id);
      grant usage on schema auth to authenticated;
      grant select on progress_photos to authenticated;
      insert into progress_photos
      select md5(i::text)::uuid, '${owner}',
        (array['front','top','crown','hairline','left','right','donor'])[1+(i%7)],
        case when i%101=0 then null else '2020-01-01'::timestamptz + (i%5000)*interval '1 minute' end,
        '${owner}/synthetic-'||i||'.jpg' from generate_series(1,100000) i;
      insert into progress_photos values(gen_random_uuid(),'${other}','front',now(),'OTHER-USER');`)
    const sql = fs.readFileSync('supabase/photo_overview.sql', 'utf8')
    await db.exec(sql); await db.exec(sql)
    await db.exec('analyze progress_photos')
    // Independent full-history reference includes ties, null dates and legacy donor.
    const expected = (await db.query(`select angle,count(*)::int as count,
      (array_agg(id order by taken_at asc nulls last,id asc))[1] as first_id,
      (array_agg(id order by taken_at desc nulls last,id asc))[1] as latest_id
      from progress_photos where user_id=$1 group by angle order by angle`, [owner])).rows
    await db.query("select set_config('test.uid',$1,false)", [owner])
    await db.exec('set role authenticated')
    const start = performance.now()
    const overview = (await db.query('select * from hairmap_photo_overview()')).rows
    const durationMs = Math.round(performance.now() - start)
    assert.equal(overview.length, 7)
    assert.equal(overview.reduce((n, r) => n + Number(r.photo_count), 0), 100000)
    assert.deepEqual(overview.map(r => ({angle:r.angle,count:Number(r.photo_count),first_id:r.first_id,latest_id:r.latest_id})).sort((a,b)=>a.angle.localeCompare(b.angle)), expected)
    assert(overview.every(r => r.first_storage_path.startsWith(owner) && r.latest_storage_path.startsWith(owner)))
    // Connect the actual SQL summary to the actual application selection/signing helpers.
    let overviewCalls=0,signCalls=0
    const compact=await loadPure('lib/photo-overview.ts').readPhotoOverview({rpc:async name=>{assert.equal(name,'hairmap_photo_overview');overviewCalls++;return {data:JSON.parse(JSON.stringify(overview)),error:null}}})
    const selected=loadPure('lib/analysis-photos.ts').selectAnalysisPhotos(compact)
    assert.equal(overviewCalls,1);assert.equal(selected.length,6);assert.equal(new Set(selected.map(p=>p.id)).size,6)
    assert.equal(compact.reduce((n,r)=>n+r.count,0),100000)
    const signed=await loadPure('lib/photos.ts').signedPhotoUrls({storage:{from:bucket=>{assert.equal(bucket,'progress-photos');return {createSignedUrls:async(paths,seconds)=>{signCalls++;assert.equal(paths.length,6);assert.equal(seconds,300);assert(paths.every(p=>p.startsWith(owner+'/')));return {data:paths.map(p=>({path:p,signedUrl:'https://fixture.invalid/owned-preview'})),error:null}}}}}},owner,selected.map(p=>p.storage_path),300)
    assert.equal(signCalls,1);assert.equal(signed.size,6)
    const plan = (await db.query(`explain (analyze,buffers,format json) select id from progress_photos
      where user_id=(select auth.uid()) and angle='front'
      order by taken_at desc nulls last,id asc limit 1`)).rows
    assert.match(JSON.stringify(plan), /progress_photos_owner_angle_latest/)
    await db.query("select set_config('test.uid',$1,false)", [other])
    const isolated = (await db.query('select * from hairmap_photo_overview()')).rows
    assert.equal(isolated.length, 1); assert.equal(Number(isolated[0].photo_count), 1)
    assert.equal(isolated[0].latest_storage_path, 'OTHER-USER')
    await db.query("select set_config('test.uid',$1,false)", ['33333333-2222-4333-8444-555555555555'])
    assert.equal((await db.query('select * from hairmap_photo_overview()')).rows.length, 0)
    await db.query("select set_config('test.uid','',false)")
    assert.equal((await db.query('select * from hairmap_photo_overview()')).rows.length, 0)
    await db.exec('reset role;set role anon')
    await assert.rejects(db.query('select * from hairmap_photo_overview()'), /permission denied/)
    await db.exec('reset role')
    const security=(await db.query("select prosecdef,proconfig from pg_proc where proname='hairmap_photo_overview'")).rows[0]
    assert.equal(security.prosecdef,false)
    const result = { syntheticRows:100000, returnedRows:overview.length, payloadBytes:Buffer.byteLength(JSON.stringify(overview)), localQueryMs:durationMs, boundedAnalysisCandidates:selected.length, signingBatches:signCalls, ownerIsolation:true, nullDatesAndTies:true, indexedLatestLookup:true, note:'In-memory PostgreSQL test; not a real-device latency benchmark.' }
    fs.writeFileSync('audit-verification/photo-overview-stress-'+new Date().toISOString().slice(0,10)+'.json', JSON.stringify(result,null,2))
    console.log(result)
  } finally { await db.close() }
})().catch(e => { console.error(e); process.exitCode=1 })
