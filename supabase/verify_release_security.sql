-- Read-only metadata audit. No account rows, photos, tokens or secret values.
begin read only;

select c.relname as table_name, c.relrowsecurity as rls_enabled
from pg_catalog.pg_class c join pg_catalog.pg_namespace n on n.oid=c.relnamespace
where n.nspname='public' and c.relname in
  ('profiles','treatment_stack','treatment_logs','progress_photos','ai_analyses','reminder_settings','push_subscriptions','ai_feature_usage','reminder_dispatches')
order by c.relname;

select schemaname, tablename, policyname, roles, cmd, qual, with_check
from pg_catalog.pg_policies
where (schemaname='public' and tablename in ('profiles','treatment_stack','treatment_logs','progress_photos','ai_analyses','reminder_settings','push_subscriptions'))
   or (schemaname='storage' and tablename='objects')
order by schemaname,tablename,policyname;

select p.proname as function_name, p.prosecdef as security_definer, p.proconfig,
  has_function_privilege('anon',p.oid,'EXECUTE') as anon_execute,
  has_function_privilege('authenticated',p.oid,'EXECUTE') as user_execute,
  has_function_privilege('service_role',p.oid,'EXECUTE') as service_execute
from pg_catalog.pg_proc p join pg_catalog.pg_namespace n on n.oid=p.pronamespace
where n.nspname='public' and p.proname in ('finish_hairmap_onboarding','record_routine_entry','claim_ai_request','release_ai_analysis_request','claim_reminder_dispatch','finish_reminder_dispatch')
order by p.proname;

select table_name,column_name,data_type from information_schema.columns
where table_schema='public' and ((table_name='treatment_stack' and column_name in ('frequency','times_of_day','weekly_day','started_at'))
or (table_name='treatment_logs' and column_name='entry_kind') or (table_name='push_subscriptions' and column_name='endpoint'))
order by table_name,column_name;

select id, public, file_size_limit, allowed_mime_types from storage.buckets where id='progress-photos';
rollback;
-- Expected: every listed application table has RLS; progress-photos public=false;
-- user policies scope to auth.uid(); service-only RPCs must deny anon/authenticated.
-- This is evidence to review, not an automatic certification of every policy.
