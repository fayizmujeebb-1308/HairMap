// Uses an isolated in-memory PostgreSQL database, never production credentials.
const fs = require('fs'), assert = require('node:assert/strict')
const { PGlite } = require('../audit-verification/sql-runtime/node_modules/@electric-sql/pglite')
async function main() {
  const db = new PGlite()
  const user = '11111111-2222-4333-8444-555555555555'
  await db.exec(`
    create role anon; create role authenticated; create role service_role;
    create schema auth;
    create function auth.uid() returns uuid language sql as $$select nullif(current_setting('test.user',true),'')::uuid$$;
    create function auth.role() returns text language sql as $$select current_setting('test.role',true)$$;
    create table auth.users(id uuid primary key, email text, raw_user_meta_data jsonb default '{}');
    create table public.profiles(user_id uuid primary key references auth.users(id) on delete cascade, email text,
      first_name text,last_name text,hairmap_id text unique,is_admin boolean default false,
      subscription_status text default 'free',onboarding_completed boolean default false,updated_at timestamptz);
    create table public.treatment_stack(id uuid primary key default gen_random_uuid(),user_id uuid references auth.users(id),
      treatment_name text,treatment_type text,frequency text,times_of_day text[],is_active boolean default true,created_at timestamptz default now());
    create table public.progress_photos(id uuid primary key default gen_random_uuid(),user_id uuid references auth.users(id));
    create table public.treatment_logs(id uuid primary key default gen_random_uuid(), user_id uuid references auth.users(id),
      stack_item_id uuid, treatment_name text, notes text, taken_at timestamptz default now(), skipped boolean default false, side_effects text, skip_reason text);
    create table public.reminder_settings(id uuid primary key default gen_random_uuid(),user_id uuid,stack_item_id uuid,treatment_name text,
      reminder_time time,timezone text,email_enabled boolean,push_enabled boolean,unique(user_id,stack_item_id,reminder_time));
    create table public.push_subscriptions(user_id uuid,subscription jsonb);
    create schema storage;
    create table storage.buckets(id text primary key, public boolean, file_size_limit bigint, allowed_mime_types text[]);
    insert into storage.buckets(id,public) values('progress-photos',true),('avatars',true);
  `)
  await db.exec(fs.readFileSync('supabase/release_safety.sql', 'utf8'))
  assert.equal((await db.query("select public from storage.buckets where id='progress-photos'")).rows[0].public,false)
  assert.equal((await db.query("select public from storage.buckets where id='avatars'")).rows[0].public,true)
  await db.exec(`create trigger new_profile after insert on auth.users for each row execute function public.handle_new_user();
    insert into auth.users(id,email) values('${user}','fixture@example.invalid');
    select set_config('test.user','${user}',false),set_config('test.role','authenticated',false);`)
  await db.query('select public.finish_hairmap_onboarding($1)', [JSON.stringify({ routine_name: 'Evening care' })])
  await db.query('select public.finish_hairmap_onboarding($1)', [JSON.stringify({ routine_name: 'Evening care' })])
  assert.equal((await db.query('select count(*)::int as n from treatment_stack')).rows[0].n, 1)
  const routineId = (await db.query('select id from treatment_stack where user_id=$1', [user])).rows[0].id
  const entry = (await db.query('select public.record_routine_entry($1,$2,$3) as id', [routineId, 'once', 'Asia/Kolkata'])).rows[0].id
  const retry = (await db.query('select public.record_routine_entry($1,$2,$3) as id', [routineId, 'once', 'Asia/Kolkata'])).rows[0].id
  assert.equal(entry, retry)
  assert.equal((await db.query('select treatment_name from treatment_logs where id=$1', [entry])).rows[0].treatment_name, 'Evening care')
  await assert.rejects(db.query('select public.record_routine_entry($1,$2,$3)', [routineId, 'evening', 'Asia/Kolkata']), /does not match/)
  await assert.rejects(db.query('select public.record_routine_entry($1,$2,$3)', [routineId, 'once', 'invalid/timezone']), /Invalid routine time/)
  await assert.rejects(db.query('select public.record_routine_entry($1,$2,$3)', [routineId, null, 'UTC']), /Invalid routine time/)
  await db.query("insert into treatment_logs(user_id,stack_item_id,treatment_name,entry_kind,skipped) values($1,$2,'Note','note',false)", [user, routineId])
  assert.equal((await db.query("select count(*)::int as n from treatment_logs where entry_kind='completed' and skipped=false")).rows[0].n, 1)
  await db.query("update treatment_stack set frequency='three_times_daily',times_of_day=array['morning'] where id=$1", [routineId])
  for (const slot of ['morning','midday','evening']) await db.query('select public.record_routine_entry($1,$2,$3)', [routineId,slot,'Asia/Kolkata'])
  await db.query("update treatment_stack set frequency='weekly',times_of_day=array['once'],weekly_day=(extract(dow from now() at time zone 'Asia/Kolkata')::integer+1)%7 where id=$1", [routineId])
  await assert.rejects(db.query('select public.record_routine_entry($1,$2,$3)', [routineId,'once','Asia/Kolkata']), /not scheduled today/)
  await db.query("update treatment_stack set weekly_day=extract(dow from now() at time zone 'Asia/Kolkata')::integer where id=$1", [routineId])
  assert.equal((await db.query('select public.record_routine_entry($1,$2,$3) as id', [routineId,'once','Asia/Kolkata'])).rows[0].id,entry)
  await db.query("update treatment_stack set started_at=(now() at time zone 'Asia/Kolkata')::date+1 where id=$1", [routineId])
  await assert.rejects(db.query('select public.record_routine_entry($1,$2,$3)', [routineId,'once','Asia/Kolkata']), /not scheduled today/)
  await db.query("update treatment_stack set started_at=null,frequency='as_needed' where id=$1", [routineId])
  await assert.rejects(db.query('select public.record_routine_entry($1,$2,$3)', [routineId,'midday','Asia/Kolkata']), /does not match/)
  await assert.rejects(db.query(`insert into treatment_stack(user_id,treatment_name) values($1,'Second routine')`, [user]), /UPGRADE_REQUIRED/)
  for (let n = 0; n < 10; n++) await db.query('insert into progress_photos(user_id) values($1)', [user])
  await assert.rejects(db.query('insert into progress_photos(user_id) values($1)', [user]), /UPGRADE_REQUIRED/)
  const claim = (await db.query("select public.claim_ai_request('analysis') as id")).rows[0].id
  await assert.rejects(db.query("select public.claim_ai_request('analysis')"), /limit reached/)
  await db.query('select public.release_ai_analysis_request($1,$2)', [claim, user])
  await db.query("select public.claim_ai_request('analysis')")
  for (let n = 0; n < 50; n++) await db.query("select public.claim_ai_request('coach')")
  await assert.rejects(db.query("select public.claim_ai_request('coach')"), /limit reached/)
  // Deletion and a subsequent signup do not reuse the old profile number.
  const before = (await db.query('select hairmap_id from profiles where user_id=$1', [user])).rows[0].hairmap_id
  await db.query('delete from profiles where user_id=$1', [user])
  const second = '22222222-2222-4333-8444-555555555555'
  await db.query('insert into auth.users(id,email) values($1,$2)', [second, 'second@example.invalid'])
  assert.notEqual((await db.query('select hairmap_id from profiles where user_id=$1', [second])).rows[0].hairmap_id, before)
  await assert.rejects(db.query("insert into treatment_logs(user_id,stack_item_id,treatment_name) values($1,$2,'Foreign routine')", [second, routineId]), /Routine not found/)
  await db.query("select set_config('test.user',$1,false)", [second])
  await assert.rejects(db.query('select public.record_routine_entry($1,$2,$3)', [routineId, 'once', 'UTC']), /Routine not found/)
  // The endpoint column supports the exact conflict target used by the API.
  await db.query(`insert into push_subscriptions(user_id,subscription) values($1,$2)
    on conflict(user_id,endpoint) do update set subscription=excluded.subscription`, [second, JSON.stringify({ endpoint: 'https://fcm.googleapis.com/fixture' })])
  await db.query(`insert into push_subscriptions(user_id,subscription) values($1,$2)
    on conflict(user_id,endpoint) do update set subscription=excluded.subscription`, [second, JSON.stringify({ endpoint: 'https://fcm.googleapis.com/fixture' })])
  assert.equal((await db.query('select count(*)::int as n from push_subscriptions')).rows[0].n, 1)
  await db.exec(`grant usage on schema auth to authenticated; grant select,insert,update on profiles to authenticated;
    select set_config('test.user','${second}',false); set role authenticated;`)
  await assert.rejects(db.query('update profiles set is_admin=true where user_id=$1', [second]), /Administrator access/)
  await assert.rejects(db.query('select public.release_ai_analysis_request($1,$2)', [claim, second]), /permission denied/)
  await db.exec('reset role')
  const dispatchKey = 'fixture-reminder:2026-12-06:20:00:email:fixture'
  assert.equal((await db.query('select public.claim_reminder_dispatch($1,$2) as claimed', [second, dispatchKey])).rows[0].claimed, true)
  assert.equal((await db.query('select public.claim_reminder_dispatch($1,$2) as claimed', [second, dispatchKey])).rows[0].claimed, false)
  await db.query('select public.finish_reminder_dispatch($1,$2,$3)', [second, dispatchKey, 'accepted'])
  assert.equal((await db.query('select outcome from reminder_dispatches where user_id=$1', [second])).rows[0].outcome, 'accepted')
  await db.exec('set role authenticated')
  await assert.rejects(db.query('select public.claim_reminder_dispatch($1,$2)', [second, 'private']), /permission denied/)
  await db.exec('reset role')
  await db.exec(fs.readFileSync('supabase/release_safety.sql', 'utf8'))
  await db.exec(fs.readFileSync('supabase/verify_release_security.sql', 'utf8'))
  await db.close()
  console.log('Passed PostgreSQL migration/rerun, onboarding, quotas, AI reservations, signup IDs, push upserts and authenticated privilege guards. No production database accessed.')
}
main().catch(error => { console.error(error); process.exitCode = 1 })
