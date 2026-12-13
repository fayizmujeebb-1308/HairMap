// Isolated synthetic PostgreSQL only; never inserts stress records in production.
const fs=require('node:fs'),vm=require('node:vm'),ts=require('typescript'),assert=require('node:assert/strict')
const {PGlite}=require('../audit-verification/sql-runtime/node_modules/@electric-sql/pglite')
function load(file){const m={exports:{}};vm.runInNewContext(ts.transpileModule(fs.readFileSync(file,'utf8'),{compilerOptions:{module:ts.ModuleKind.CommonJS,target:ts.ScriptTarget.ES2022}}).outputText,{module:m,exports:m.exports,Intl,Date,Map,Set,Number,console});return m.exports}
const {calendarDay,currentStreak,recentDays}=load('lib/calendar.ts')
const {readActivityOverview}=load('lib/activity-overview.ts')
async function main(){
 const db=new PGlite(),owner='11111111-2222-4333-8444-555555555555',other='22222222-2222-4333-8444-555555555555',long='33333333-2222-4333-8444-555555555555'
 try {
  await db.exec(`create role anon;create role authenticated;create schema auth;
   create function auth.uid() returns uuid language sql as $$select nullif(current_setting('test.uid',true),'')::uuid$$;
   create table treatment_logs(id uuid primary key default gen_random_uuid(),user_id uuid not null,taken_at timestamptz,skipped boolean default false,entry_kind text default 'completed');
   alter table treatment_logs enable row level security;
   create policy "Users can manage own treatments" on treatment_logs for all using(auth.uid()=user_id);
   grant usage on schema auth to authenticated;grant select on treatment_logs to authenticated;
   insert into treatment_logs(user_id,taken_at,skipped,entry_kind)
   select '${owner}',case when i%101=0 then null else '2020-01-01'::timestamptz+(i%5000)*interval '1 day'+(i%24)*interval '1 hour' end,
    case when i%29=0 then null else i%17=0 end,case when i%19=0 then 'note' else 'completed' end
   from generate_series(1,100000) i where i%5000%13<>0;
   insert into treatment_logs(user_id,taken_at) values('${other}',current_timestamp);
   insert into treatment_logs(user_id,taken_at)
   select '${long}',date_trunc('day',current_timestamp)-i*interval '1 day' from generate_series(-2,400) i;
   analyze treatment_logs;`)
  const sql=fs.readFileSync('supabase/activity_overview.sql','utf8');await db.exec(sql);await db.exec(sql)
  const clock=(await db.query('select current_timestamp as clock')).rows[0].clock
  const rows=(await db.query('select taken_at,skipped,entry_kind from treatment_logs where user_id=$1',[owner])).rows
  const completed=rows.filter(r=>r.skipped===false&&r.entry_kind==='completed')
  const timings=[]
  await db.query("select set_config('test.uid',$1,false)",[owner]);await db.exec('set role authenticated')
  for(const zone of ['UTC','Asia/Kolkata','Asia/Calcutta','America/Los_Angeles','Pacific/Chatham']){
   const today=calendarDay(clock,zone),days=new Set(completed.filter(r=>r.taken_at!==null).map(r=>calendarDay(r.taken_at,zone))),ordered=[...days].sort()
   let longest=0,run=0,last;for(const day of ordered){run=last&&Date.parse(day)-Date.parse(last)===86400000?run+1:1;longest=Math.max(longest,run);last=day}
   const start=performance.now(),actual=(await db.query('select * from hairmap_activity_overview($1)',[zone])).rows[0]
   actual.today=actual.today.toISOString().slice(0,10);actual.recent_days=actual.recent_days.map(day=>day.toISOString().slice(0,10));
   timings.push({zone,durationMs:Math.round(performance.now()-start),bytes:Buffer.byteLength(JSON.stringify(actual))})
   assert.equal(actual.today,today);assert.equal(Number(actual.total_entries),completed.length);assert.equal(Number(actual.total_days),days.size)
   assert.equal(Number(actual.current_streak),currentStreak(days,today));assert.equal(Number(actual.longest_streak),longest)
   assert.deepEqual(actual.recent_days,Array.from(recentDays(today,63)).filter(day=>days.has(day)));assert.ok(actual.recent_days.length<=63)
  }
  await db.query("select set_config('test.uid',$1,false)",[long]);const longResult=(await db.query("select * from hairmap_activity_overview('UTC')")).rows[0]
  assert.equal(Number(longResult.current_streak),401,'Future records must not erase or extend current streak');assert.equal(Number(longResult.longest_streak),403);assert.equal(longResult.recent_days.length,63)
  await db.query("select set_config('test.uid',$1,false)",[other]);assert.equal(Number((await db.query("select * from hairmap_activity_overview('UTC')")).rows[0].total_entries),1)
  await db.query("select set_config('test.uid',$1,false)",['44444444-2222-4333-8444-555555555555']);const empty=(await db.query("select * from hairmap_activity_overview('UTC')")).rows[0]
  for(const field of ['total_entries','total_days','current_streak','longest_streak'])assert.equal(Number(empty[field]),0);assert.equal(empty.recent_days.length,0)
  for(const zone of [null,'','not/a/zone',"UTC';drop table treatment_logs;--",'x'.repeat(101)])await assert.rejects(db.query('select * from hairmap_activity_overview($1)',[zone]),/Invalid tracking timezone/)
  await db.exec('reset role;set role anon');await assert.rejects(db.query("select * from hairmap_activity_overview('UTC')"),/permission denied/);await db.exec('reset role')
  const plan=(await db.query(`explain (format json) select taken_at from treatment_logs where user_id=$1 and skipped=false and entry_kind='completed' and taken_at>=current_timestamp-interval '2 days'`,[owner])).rows
  assert.match(JSON.stringify(plan),/treatment_logs_owner_completed_time/)
  const row={today:'2026-12-13',total_entries:'1501',total_days:400,current_streak:70,longest_streak:80,recent_days:['2026-12-12','2026-12-13']}
  let calls=0;const client={rpc:async(name,args)=>{calls++;assert.equal(name,'hairmap_activity_overview');assert.equal(args.p_timezone,'UTC');return {data:[row],error:null}}}
  assert.equal((await readActivityOverview(client,'UTC')).totalEntries,1501);assert.equal(calls,1)
  for(const invalid of [null,[],[{...row,total_entries:null}],[{...row,total_days:'-1'}],[{...row,current_streak:Infinity}],[{...row,recent_days:Array(64).fill('2026-12-13')}],[{...row,recent_days:[null]}]])await assert.rejects(readActivityOverview({rpc:async()=>({data:invalid,error:null})},'UTC'),/could not be loaded/)
  await assert.rejects(readActivityOverview({rpc:async()=>({data:[row],error:{}})},'UTC'),/could not be loaded/)
  fs.writeFileSync('audit-verification/activity-overview-stress-2026-12-13.json',JSON.stringify({syntheticRows:rows.length,completedRows:completed.length,timings,checks:['independent full-history reference','five timezones','DST and non-hour offsets','401-day current streak','future records','null dates','notes and skips excluded','owner isolation','anonymous denial','invalid timezone rejection','indexed recent query','bounded and validated application mapping']},null,2)+'\n')
  console.log('Passed large-history exact activity summaries, five timezones, long/future streaks, null-date handling, owner isolation, anonymous denial, index use and application validation.',timings)
 } finally {await db.close()}
}
main().catch(e=>{console.error(e);process.exitCode=1})
