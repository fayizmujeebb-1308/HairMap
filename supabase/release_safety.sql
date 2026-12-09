-- Apply to a staging database first, after schema.sql, treatment_stack.sql,
-- reminders.sql and google_play_billing.sql. Transactional: failure rolls back.
-- No user records, purchases, photos or signing material are deleted.
begin;
set local lock_timeout = '5s';
set local statement_timeout = '60s';

lock table public.profiles in share row exclusive mode;
create sequence if not exists public.hairmap_profile_number;
select setval('public.hairmap_profile_number', greatest(coalesce(max(substring(hairmap_id from '^HM-([0-9]+)$')::bigint), 0),
  (select last_value from public.hairmap_profile_number), 1), true)
from public.profiles;
revoke all on sequence public.hairmap_profile_number from public, anon, authenticated;

create or replace function public.handle_new_user()
returns trigger language plpgsql security definer set search_path = '' as $$
declare n bigint;
begin
  n := nextval('public.hairmap_profile_number');
  insert into public.profiles(user_id, email, first_name, last_name, hairmap_id)
  values(new.id, new.email, coalesce(new.raw_user_meta_data->>'first_name', ''),
    coalesce(new.raw_user_meta_data->>'last_name', ''),
    'HM-' || lpad(n::text, greatest(6, length(n::text)), '0'));
  return new;
end;
$$;

create or replace function public.guard_profile_privileges()
returns trigger language plpgsql set search_path = '' as $$
begin
  if current_user in ('postgres', 'service_role', 'supabase_admin') or auth.role() = 'service_role' then return new; end if;
  if (tg_op = 'INSERT' and coalesce(new.is_admin, false))
    or (tg_op = 'UPDATE' and new.is_admin is distinct from old.is_admin) then
    raise exception 'Administrator access is managed by the service' using errcode = '42501';
  end if;
  return new;
end;
$$;
drop trigger if exists guard_profile_privileges on public.profiles;
create trigger guard_profile_privileges before insert or update on public.profiles
  for each row execute function public.guard_profile_privileges();

-- A real column supports PostgREST's on_conflict parameter.
alter table public.push_subscriptions add column if not exists endpoint text
  generated always as (subscription->>'endpoint') stored;
create unique index if not exists push_subscriptions_user_endpoint
  on public.push_subscriptions(user_id, endpoint);

-- Serialize owner writes so parallel tabs and direct Supabase requests cannot
-- bypass the free limits. Trusted billing/admin maintenance is unaffected.
create or replace function public.guard_free_plan_limits()
returns trigger language plpgsql security definer set search_path = '' as $$
declare paid boolean; total bigint;
begin
  if coalesce(auth.role(), '') <> 'authenticated' then return new; end if;
  if auth.uid() is distinct from new.user_id then raise exception 'Invalid owner' using errcode = '42501'; end if;
  perform pg_advisory_xact_lock(hashtextextended(new.user_id::text, 0));
  select subscription_status in ('pro', 'trialing') into paid from public.profiles where user_id = new.user_id;
  if coalesce(paid, false) then return new; end if;
  if tg_table_name = 'treatment_stack' then
    if new.is_active then
      select count(*) into total from public.treatment_stack where user_id = new.user_id and is_active and id <> new.id;
      if total >= 1 then raise exception 'UPGRADE_REQUIRED' using errcode = 'P0001'; end if;
    end if;
  elsif tg_table_name = 'progress_photos' then
    select count(*) into total from public.progress_photos where user_id = new.user_id and id <> new.id;
    if total >= 10 then raise exception 'UPGRADE_REQUIRED' using errcode = 'P0001'; end if;
  end if;
  return new;
end;
$$;
drop trigger if exists guard_free_plan_limits on public.treatment_stack;
create trigger guard_free_plan_limits before insert or update on public.treatment_stack
  for each row execute function public.guard_free_plan_limits();
drop trigger if exists guard_free_plan_limits on public.progress_photos;
create trigger guard_free_plan_limits before insert or update on public.progress_photos
  for each row execute function public.guard_free_plan_limits();

-- Atomic and retry-safe onboarding, with no inferred health classification.
create or replace function public.finish_hairmap_onboarding(settings jsonb)
returns void language plpgsql security invoker set search_path = '' as $$
declare uid uuid := auth.uid(); item_id uuid; item_name text; completed boolean;
begin
  if uid is null then raise exception 'Sign in to continue' using errcode = '42501'; end if;
  perform pg_advisory_xact_lock(hashtextextended(uid::text, 0));
  select onboarding_completed into completed from public.profiles where user_id = uid for update;
  if not found then raise exception 'Profile not found'; end if;
  if completed then return; end if;
  item_name := btrim(coalesce(settings->>'routine_name', ''));
  if length(item_name) > 120 then raise exception 'Routine name is too long'; end if;
  if item_name <> '' then
    select id, treatment_name into item_id, item_name from public.treatment_stack
      where user_id = uid and is_active order by created_at limit 1;
    if item_id is null then
      item_name := btrim(settings->>'routine_name');
      insert into public.treatment_stack(user_id, treatment_name, treatment_type, frequency, times_of_day)
      values(uid, item_name, 'other', 'once_daily', array['once']) returning id into item_id;
    end if;
    if coalesce((settings->>'email_enabled')::boolean, false) then
      if coalesce(settings->>'reminder_time', '') !~ '^([01][0-9]|2[0-3]):[0-5][0-9]$' then raise exception 'Invalid reminder time'; end if;
      if not exists(select 1 from pg_catalog.pg_timezone_names where name = settings->>'timezone') then raise exception 'Invalid timezone'; end if;
      insert into public.reminder_settings(user_id, stack_item_id, treatment_name, reminder_time, timezone, email_enabled, push_enabled)
      values(uid, item_id, item_name, (settings->>'reminder_time')::time, settings->>'timezone', true, false)
      on conflict(user_id, stack_item_id, reminder_time) do nothing;
    end if;
  end if;
  update public.profiles set onboarding_completed = true, updated_at = now() where user_id = uid;
end;
$$;
revoke all on function public.finish_hairmap_onboarding(jsonb) from public, anon;
grant execute on function public.finish_hairmap_onboarding(jsonb) to authenticated;
create table if not exists public.ai_feature_usage (
  user_id uuid references auth.users(id) on delete cascade not null,
  feature text check(feature in ('coach', 'analysis')) not null,
  window_started timestamptz not null default now(),
  request_count integer not null default 0,
  last_request uuid,
  primary key(user_id, feature)
);
alter table public.ai_feature_usage enable row level security;
revoke all on public.ai_feature_usage from public, anon, authenticated;

create or replace function public.claim_ai_request(p_feature text)
returns uuid language plpgsql security definer set search_path = '' as $$
declare uid uuid := auth.uid(); usage public.ai_feature_usage%rowtype; reservation uuid := gen_random_uuid();
  period interval; maximum integer;
begin
  if uid is null then raise exception 'Not authenticated' using errcode = '42501'; end if;
  if p_feature not in ('coach', 'analysis') then raise exception 'Invalid feature'; end if;
  perform pg_advisory_xact_lock(hashtextextended('ai:' || uid::text || ':' || p_feature, 0));
  period := case when p_feature = 'coach' then interval '1 day' else interval '30 days' end;
  maximum := case when p_feature = 'coach' then 50 else 1 end;
  insert into public.ai_feature_usage(user_id, feature) values(uid, p_feature) on conflict do nothing;
  select u.* into usage from public.ai_feature_usage u where u.user_id = uid and u.feature = p_feature for update;
  if usage.window_started <= now() - period then usage.request_count := 0; usage.window_started := now(); end if;
  if usage.request_count >= maximum then raise exception 'Request limit reached' using errcode = 'P0001'; end if;
  update public.ai_feature_usage u set request_count = usage.request_count + 1, window_started = usage.window_started, last_request = reservation
    where u.user_id = uid and u.feature = p_feature;
  return reservation;
end;
$$;
revoke all on function public.claim_ai_request(text) from public, anon;
grant execute on function public.claim_ai_request(text) to authenticated;

create or replace function public.release_ai_analysis_request(request_id uuid, owner_id uuid)
returns void language sql security definer set search_path = '' as $$
  update public.ai_feature_usage set request_count = 0, last_request = null
    where user_id = owner_id and feature = 'analysis' and last_request = request_id;
$$;
revoke all on function public.release_ai_analysis_request(uuid, uuid) from public, anon, authenticated;
grant execute on function public.release_ai_analysis_request(uuid, uuid) to service_role;
create table if not exists public.reminder_dispatches (
  user_id uuid references auth.users(id) on delete cascade not null,
  dispatch_key text not null check(length(dispatch_key) between 1 and 220),
  attempted_at timestamptz not null default now(),
  outcome text not null default 'attempted' check(outcome in ('attempted', 'accepted', 'failed')),
  primary key(user_id, dispatch_key)
);
alter table public.reminder_dispatches enable row level security;
revoke all on public.reminder_dispatches from public, anon, authenticated;

create or replace function public.claim_reminder_dispatch(owner_id uuid, dispatch_key text)
returns boolean language plpgsql security definer set search_path = '' as $$
declare claimed boolean;
begin
  delete from public.reminder_dispatches d where d.user_id = owner_id and d.attempted_at < now() - interval '30 days';
  insert into public.reminder_dispatches(user_id, dispatch_key) values(owner_id, dispatch_key)
    on conflict do nothing returning true into claimed;
  return coalesce(claimed, false);
end;
$$;
revoke all on function public.claim_reminder_dispatch(uuid, text) from public, anon, authenticated;
grant execute on function public.claim_reminder_dispatch(uuid, text) to service_role;

create or replace function public.finish_reminder_dispatch(owner_id uuid, dispatch_key text, result text)
returns void language sql security definer set search_path = '' as $$
  update public.reminder_dispatches d set outcome = result where d.user_id = owner_id and d.dispatch_key = finish_reminder_dispatch.dispatch_key;
$$;
revoke all on function public.finish_reminder_dispatch(uuid, text, text) from public, anon, authenticated;
grant execute on function public.finish_reminder_dispatch(uuid, text, text) to service_role;
-- Notes must not be represented as skipped or completed routine entries.
alter table public.treatment_logs add column if not exists entry_kind text not null default 'completed'
  check(entry_kind in ('completed', 'note', 'skipped'));
update public.treatment_logs set entry_kind = case when side_effects is not null and skip_reason = 'side_effect' then 'note' else 'skipped' end
  where skipped = true and entry_kind = 'completed';

create or replace function public.guard_routine_record_owner()
returns trigger language plpgsql security definer set search_path = '' as $$
begin
  if new.stack_item_id is not null and not exists(
    select 1 from public.treatment_stack s where s.id = new.stack_item_id and s.user_id = new.user_id
  ) then raise exception 'Routine not found' using errcode = '42501'; end if;
  return new;
end;
$$;
drop trigger if exists guard_routine_record_owner on public.treatment_logs;
create trigger guard_routine_record_owner before insert or update on public.treatment_logs
  for each row execute function public.guard_routine_record_owner();
drop trigger if exists guard_routine_record_owner on public.reminder_settings;
create trigger guard_routine_record_owner before insert or update on public.reminder_settings
  for each row execute function public.guard_routine_record_owner();

alter table public.treatment_stack add column if not exists weekly_day integer check(weekly_day between 0 and 6);
alter table public.treatment_stack add column if not exists started_at date;
update public.treatment_stack set weekly_day = extract(dow from coalesce(started_at, (created_at at time zone 'UTC')::date))::integer
  where frequency = 'weekly' and weekly_day is null;

create or replace function public.record_routine_entry(p_stack_id uuid, p_slot text, p_timezone text)
returns uuid language plpgsql security invoker set search_path = '' as $$
declare uid uuid := auth.uid(); item public.treatment_stack%rowtype; entry_id uuid; local_day date; slots text[];
begin
  if uid is null then raise exception 'Sign in to continue' using errcode = '42501'; end if;
  if p_slot is null or p_slot not in ('morning', 'midday', 'evening', 'once') or not exists(select 1 from pg_catalog.pg_timezone_names where name = p_timezone) then
    raise exception 'Invalid routine time';
  end if;
  select * into item from public.treatment_stack where id = p_stack_id and user_id = uid and is_active;
  if not found then raise exception 'Routine not found' using errcode = '42501'; end if;
  slots := case when item.frequency = 'three_times_daily' then array['morning','midday','evening']
    when item.frequency = 'twice_daily' then array['morning','evening']
    when item.frequency = 'as_needed' then array['once']
    when cardinality(item.times_of_day) > 0 then item.times_of_day else array['once'] end;
  if not (p_slot = any(slots)) then
    raise exception 'Time does not match your routine';
  end if;
  local_day := (now() at time zone p_timezone)::date;
  if item.started_at > local_day or (item.frequency = 'weekly' and
    extract(dow from local_day)::integer <> coalesce(item.weekly_day, extract(dow from coalesce(item.started_at, (item.created_at at time zone 'UTC')::date))::integer)) then
    raise exception 'Routine is not scheduled today';
  end if;
  perform pg_advisory_xact_lock(hashtextextended('entry:' || uid::text || ':' || p_stack_id::text || ':' || local_day::text || ':' || p_slot, 0));
  select id into entry_id from public.treatment_logs where user_id = uid and stack_item_id = p_stack_id
    and notes = p_slot and entry_kind = 'completed' and skipped = false
    and taken_at >= (local_day::timestamp at time zone p_timezone)
    and taken_at < ((local_day + 1)::timestamp at time zone p_timezone)
    order by taken_at limit 1;
  if entry_id is not null then return entry_id; end if;
  entry_id := gen_random_uuid();
  insert into public.treatment_logs(id, user_id, stack_item_id, treatment_name, notes, taken_at, skipped, entry_kind)
    values(entry_id, uid, p_stack_id, item.treatment_name, p_slot, now(), false, 'completed');
  return entry_id;
end;
$$;
revoke all on function public.record_routine_entry(uuid, text, text) from public, anon;
grant execute on function public.record_routine_entry(uuid, text, text) to authenticated;
-- The app uses signed links. Stored progress photos must never be a public bucket.
-- Keep the isolated application-schema test runtime compatible when storage is absent.
do $$ begin
  if to_regclass('storage.buckets') is not null then
    update storage.buckets set public=false where id='progress-photos';
  end if;
end $$;
-- Trigger entry points are not client RPCs. Preserve trigger execution while
-- removing direct API invocation and fix the existing billing guard's path.
revoke execute on function public.handle_new_user() from public, anon, authenticated;
revoke execute on function public.guard_profile_privileges() from public, anon, authenticated;
revoke execute on function public.guard_free_plan_limits() from public, anon, authenticated;
revoke execute on function public.guard_routine_record_owner() from public, anon, authenticated;
do $$ begin
  if to_regprocedure('public.rls_auto_enable()') is not null then
    revoke execute on function public.rls_auto_enable() from public, anon, authenticated;
  end if;
  if to_regprocedure('public.guard_profile_billing_fields()') is not null then
    alter function public.guard_profile_billing_fields() set search_path = '';
  end if;
end $$;
-- A legacy SELECT policy made private progress photos readable through the
-- Storage API. Existing owner-scoped policies continue to permit access.
do $$ begin
  if to_regclass('storage.objects') is not null then
    drop policy if exists "Public read progress photos" on storage.objects;
  end if;
end $$;
-- The old UPDATE check recursively queried profiles. Admin changes are
-- guarded by the trigger above; ownership must remain the policy boundary.
drop policy if exists "Users can update own profile" on public.profiles;
create policy "Users can update own profile" on public.profiles for update
  to authenticated using ((select auth.uid()) = user_id)
  with check ((select auth.uid()) = user_id);
commit;
