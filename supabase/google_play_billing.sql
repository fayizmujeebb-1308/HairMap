-- Run in Supabase SQL Editor before enabling Google Play purchases.
alter table public.profiles
  add column if not exists complimentary_pro boolean not null default false,
  add column if not exists paddle_subscription_status text default 'free',
  add column if not exists paddle_subscription_event_at timestamptz,
  add column if not exists google_play_subscription_status text default 'free',
  add column if not exists google_play_purchase_token text,
  add column if not exists google_play_product_id text,
  add column if not exists google_play_expiry timestamptz;

update public.profiles
set paddle_subscription_status = case
  when subscription_status in ('pro', 'trialing', 'past_due') then subscription_status
  else 'free'
end
where paddle_subscription_id is not null and coalesce(paddle_subscription_status, 'free') = 'free';

-- Treat the migration time as the watermark so an old Paddle retry cannot
-- reactivate an already-cancelled subscription after this migration.
update public.profiles
set paddle_subscription_event_at = now()
where paddle_subscription_id is not null and paddle_subscription_event_at is null;

create unique index if not exists profiles_google_play_purchase_token_unique
  on public.profiles (google_play_purchase_token)
  where google_play_purchase_token is not null;

-- Profile RLS allows a user to update their own row, so block client-side
-- entitlement edits even when they bypass the HairMap UI and call Supabase directly.
create or replace function public.guard_profile_billing_fields()
returns trigger
language plpgsql
set search_path = ''
as $$
declare
  is_privileged boolean := current_user in ('postgres', 'service_role')
    or coalesce(current_setting('request.jwt.claim.role', true), '') = 'service_role';
begin
  if is_privileged then
    if new.complimentary_pro
      or coalesce(new.google_play_subscription_status, 'free') = 'active'
      or coalesce(new.paddle_subscription_status, 'free') in ('pro', 'active', 'trialing') then
      new.subscription_status := 'pro';
    else
      new.subscription_status := 'free';
    end if;
    return new;
  end if;

  if tg_op = 'INSERT' then
    if new.complimentary_pro
      or coalesce(new.subscription_status, 'free') <> 'free'
      or coalesce(new.paddle_subscription_status, 'free') <> 'free'
      or coalesce(new.google_play_subscription_status, 'free') <> 'free'
      or new.paddle_customer_id is not null
      or new.paddle_subscription_id is not null
      or new.paddle_subscription_event_at is not null
      or new.google_play_purchase_token is not null
      or new.google_play_product_id is not null
      or new.google_play_expiry is not null then
      raise exception 'Billing fields can only be changed by verified billing services' using errcode = '42501';
    end if;
  elsif new.complimentary_pro is distinct from old.complimentary_pro
    or new.subscription_status is distinct from old.subscription_status
    or new.paddle_subscription_status is distinct from old.paddle_subscription_status
    or new.paddle_customer_id is distinct from old.paddle_customer_id
    or new.paddle_subscription_id is distinct from old.paddle_subscription_id
    or new.paddle_subscription_event_at is distinct from old.paddle_subscription_event_at
    or new.google_play_subscription_status is distinct from old.google_play_subscription_status
    or new.google_play_purchase_token is distinct from old.google_play_purchase_token
    or new.google_play_product_id is distinct from old.google_play_product_id
    or new.google_play_expiry is distinct from old.google_play_expiry then
    raise exception 'Billing fields can only be changed by verified billing services' using errcode = '42501';
  end if;

  return new;
end;
$$;

drop trigger if exists guard_profile_billing_fields on public.profiles;
create trigger guard_profile_billing_fields
  before insert or update on public.profiles
  for each row execute function public.guard_profile_billing_fields();
