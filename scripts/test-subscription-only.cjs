const fs=require('node:fs'),vm=require('node:vm'),ts=require('typescript'),assert=require('node:assert/strict')
const {PGlite}=require('../audit-verification/sql-runtime/node_modules/@electric-sql/pglite')
;(async()=>{
 const db=new PGlite(),owner='11111111-2222-4333-8444-555555555555'
 await db.exec(`create role anon;create role authenticated;create schema auth;create schema storage;
 create function auth.uid() returns uuid language sql as $$select nullif(current_setting('test.uid',true),'')::uuid$$;
 create function auth.role() returns text language sql as $$select current_setting('test.role',true)$$;
 create table profiles(user_id uuid primary key,subscription_status text default 'free',onboarding_completed boolean default false,updated_at timestamptz);
 create table storage.objects(id uuid default gen_random_uuid(),bucket_id text,name text);alter table storage.objects enable row level security;
 create policy base_upload on storage.objects for insert to authenticated with check(true);
 insert into profiles(user_id) values('${owner}');
 grant usage on schema auth,storage to authenticated;grant select,update on profiles to authenticated;grant insert on storage.objects to authenticated;`)
 for(const table of ['treatment_stack','progress_photos','treatment_logs','reminder_settings','push_subscriptions']) await db.exec(`create table ${table}(id uuid default gen_random_uuid(),user_id uuid,is_active boolean default true);grant select,insert,update on ${table} to authenticated;`)
 const sql=fs.readFileSync('supabase/subscription_only.sql','utf8');await db.exec(sql);await db.exec(sql)
 await db.exec(`select set_config('test.uid','${owner}',false),set_config('test.role','authenticated',false);set role authenticated;`)
 await db.query('select complete_hairmap_intro($1)',[JSON.stringify({goal:'Build a consistent routine'})])
 assert.equal((await db.query('select onboarding_completed from profiles')).rows[0].onboarding_completed,true)
 await assert.rejects(db.query('select complete_hairmap_intro($1)',[JSON.stringify({is_admin:'true'})]),/Invalid answers/)
 for(const table of ['treatment_stack','progress_photos','treatment_logs','reminder_settings','push_subscriptions']) await assert.rejects(db.query(`insert into ${table}(user_id) values($1)`,[owner]),/UPGRADE_REQUIRED/)
 await assert.rejects(db.exec("insert into storage.objects(bucket_id,name) values('progress-photos','fixture.jpg')"),/row-level security/)
 await db.exec('reset role');await db.query("update profiles set subscription_status='pro' where user_id=$1",[owner]);await db.exec('set role authenticated')
 for(const table of ['treatment_stack','progress_photos','treatment_logs','reminder_settings','push_subscriptions']) await db.query(`insert into ${table}(user_id) values($1)`,[owner])
 await db.exec("insert into storage.objects(bucket_id,name) values('progress-photos','fixture.jpg')")
 await db.exec('reset role');await db.query("update profiles set subscription_status='free' where user_id=$1",[owner]);await db.exec('set role authenticated')
 await db.exec('update reminder_settings set is_active=false;update treatment_stack set is_active=false;')
 await db.exec('reset role');await db.close()
 require('./test-tracking-page.cjs')
 console.log('Passed subscription-only tab routing, optional intro storage, direct unpaid-write rejection, paid writes, Storage enforcement and reminder/routine shutoff. Synthetic data only.')
})().catch(e=>{console.error(e);process.exitCode=1})
