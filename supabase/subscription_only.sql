begin;
set local lock_timeout='5s';
alter table public.profiles add column if not exists onboarding_answers jsonb not null default '{}'::jsonb;

create or replace function public.complete_hairmap_intro(answers jsonb)
returns void language plpgsql security invoker set search_path='' as $$
begin
  if auth.uid() is null then raise exception 'Sign in to continue' using errcode='42501'; end if;
  if answers is null or jsonb_typeof(answers)<>'object' or octet_length(answers::text)>2048 then raise exception 'Invalid answers'; end if;
  if exists(select 1 from jsonb_each(answers) a where a.key not in ('goal','focus','experience','photo_cadence','reminder_preference','time_budget','priority') or jsonb_typeof(a.value)<>'string') then raise exception 'Invalid answers'; end if;
  update public.profiles set onboarding_answers=answers,onboarding_completed=true,updated_at=now() where user_id=auth.uid();
  if not found then raise exception 'Profile not found'; end if;
end; $$;
revoke all on function public.complete_hairmap_intro(jsonb) from public,anon;
grant execute on function public.complete_hairmap_intro(jsonb) to authenticated;

-- Block new unpaid tracking writes even through direct Data API requests.
-- Service maintenance and account deletions keep their existing permissions.
create or replace function public.guard_paid_tracking_writes()
returns trigger language plpgsql security definer set search_path='' as $$
declare paid boolean;
begin
  if coalesce(auth.role(),'')<>'authenticated' then return new; end if;
  if auth.uid() is distinct from new.user_id then raise exception 'Invalid owner' using errcode='42501'; end if;
  -- Allow users to turn off old routines/reminders after a subscription ends.
  if tg_op='UPDATE' and tg_table_name in ('treatment_stack','reminder_settings') then
    if (to_jsonb(new)->>'is_active')::boolean=false then return new; end if;
  end if;
  select subscription_status in ('pro','trialing') into paid from public.profiles where user_id=auth.uid();
  if not coalesce(paid,false) then raise exception 'UPGRADE_REQUIRED' using errcode='P0001'; end if;
  return new;
end; $$;
revoke all on function public.guard_paid_tracking_writes() from public,anon,authenticated;
drop trigger if exists require_paid_tracking on public.treatment_stack;
create trigger require_paid_tracking before insert or update on public.treatment_stack for each row execute function public.guard_paid_tracking_writes();
drop trigger if exists require_paid_tracking on public.progress_photos;
create trigger require_paid_tracking before insert or update on public.progress_photos for each row execute function public.guard_paid_tracking_writes();
drop trigger if exists require_paid_tracking on public.treatment_logs;
create trigger require_paid_tracking before insert or update on public.treatment_logs for each row execute function public.guard_paid_tracking_writes();
drop trigger if exists require_paid_tracking on public.reminder_settings;
create trigger require_paid_tracking before insert or update on public.reminder_settings for each row execute function public.guard_paid_tracking_writes();
drop trigger if exists require_paid_tracking on public.push_subscriptions;
create trigger require_paid_tracking before insert or update on public.push_subscriptions for each row execute function public.guard_paid_tracking_writes();

drop policy if exists "Paid photo inserts" on storage.objects;
create policy "Paid photo inserts" on storage.objects as restrictive for insert to authenticated
with check(bucket_id<>'progress-photos' or exists(select 1 from public.profiles p where p.user_id=auth.uid() and p.subscription_status in ('pro','trialing')));
drop policy if exists "Paid photo updates" on storage.objects;
create policy "Paid photo updates" on storage.objects as restrictive for update to authenticated
using(true) with check(bucket_id<>'progress-photos' or exists(select 1 from public.profiles p where p.user_id=auth.uid() and p.subscription_status in ('pro','trialing')));
commit;
