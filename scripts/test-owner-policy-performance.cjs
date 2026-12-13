const fs=require('node:fs'),assert=require('node:assert/strict')
const {PGlite}=require('../audit-verification/sql-runtime/node_modules/@electric-sql/pglite')
const owner='11111111-2222-4333-8444-555555555555',other='22222222-2222-4333-8444-555555555555'
async function main(){
 const db=new PGlite(),tables=['treatment_stack','ai_analyses','hair_analyses','reminder_settings','push_subscriptions','profiles']
 try {
  await db.exec(`create role anon;create role authenticated;create role service_role bypassrls;create schema auth;
   create function auth.uid() returns uuid language sql as $$select nullif(current_setting('test.uid',true),'')::uuid$$;grant usage on schema auth to anon,authenticated,service_role;`)
  for(const table of tables)await db.exec(`create table ${table}(id uuid primary key default gen_random_uuid(),user_id uuid not null,created_at timestamptz default now(),is_active boolean default true,note text);alter table ${table} enable row level security;grant select,insert,update,delete on ${table} to anon,authenticated,service_role;insert into ${table}(user_id,note) values('${owner}','owner'),('${other}','other');`)
  await db.exec(`create policy "Users can manage own stack" on treatment_stack for all using(auth.uid()=user_id);
   create policy "Users manage own stack" on treatment_stack for all using(auth.uid()=user_id);
   create policy "Users manage own treatment stack" on treatment_stack for all using(auth.uid()=user_id);
   create policy "Users see own analyses" on ai_analyses for all using(auth.uid()=user_id);
   create policy "Users can read own analyses" on ai_analyses for select using(auth.uid()=user_id);
   create policy "Users can insert own analyses" on ai_analyses for insert with check(auth.uid()=user_id);
   create policy "Users can manage own analyses" on hair_analyses for all using(auth.uid()=user_id);
   create policy "Users manage own reminders" on reminder_settings for all using(auth.uid()=user_id);
   create policy "Users manage own push subscriptions" on push_subscriptions for all using(auth.uid()=user_id);
   create policy "Users can view own profile" on profiles for select using(auth.uid()=user_id);
   create policy "Users can insert own profile" on profiles for insert with check(auth.uid()=user_id);
   create policy "Users can update own profile" on profiles for update to authenticated using((select auth.uid())=user_id) with check((select auth.uid())=user_id);`)
  async function matrix(){
   await db.query("select set_config('test.uid',$1,false)",[owner]);await db.exec('set role authenticated')
   for(const table of tables){
    const rows=(await db.query(`select user_id from ${table}`)).rows;assert.equal(rows.length,1);assert.equal(rows[0].user_id,owner)
    await assert.rejects(db.query(`insert into ${table}(user_id) values($1)`,[other]),/row.level security/)
    await assert.rejects(db.query(`update ${table} set user_id=$1 where user_id=$2`,[other,owner]),/row.level security/)
    assert.equal((await db.query(`update ${table} set note='not-owned' where user_id=$1 returning id`,[other])).rows.length,0)
    assert.equal((await db.query(`delete from ${table} where user_id=$1 returning id`,[other])).rows.length,0)
    assert.equal((await db.query(`update ${table} set note='updated' where user_id=$1 returning id`,[owner])).rows.length,1)
   }
   await db.exec('reset role');await db.query("select set_config('test.uid','',false)");await db.exec('set role anon')
   for(const table of tables){assert.equal((await db.query(`select * from ${table}`)).rows.length,0);await assert.rejects(db.query(`insert into ${table}(user_id) values($1)`,[owner]),/row.level security/)}
   await db.exec('reset role;set role service_role');for(const table of tables)assert.equal((await db.query(`select * from ${table}`)).rows.length,2);await db.exec('reset role')
  }
  await matrix();const sql=fs.readFileSync('supabase/owner_policy_performance.sql','utf8');await db.exec(sql);await db.exec(sql);await matrix()
  const duplicates=(await db.query("select tablename,count(*)::int as n from pg_policies where schemaname='public' and tablename in ('ai_analyses','treatment_stack') group by tablename")).rows
  assert(duplicates.every(row=>row.n===1))
  await db.exec(`create policy "Users manage own stack" on treatment_stack for all using(auth.uid()=user_id and false);`)
  await assert.rejects(db.exec(sql),/Ownership policy changed/,'Unexpected policy changes must stop cleanup')
  console.log('Passed before/after owner access matrix across six tables: anonymous denial, cross-user read/write/reassignment/deletion denial, owned updates, service access, rerun safety and schema-drift guard. Synthetic database only.')
 }finally{await db.close()}
}
main().catch(e=>{console.error(e);process.exitCode=1})
