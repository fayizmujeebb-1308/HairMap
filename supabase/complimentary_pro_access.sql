begin;
set local lock_timeout = '5s';
alter table public.profiles add column if not exists complimentary_pro boolean not null default false;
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


revoke execute on function public.guard_profile_billing_fields() from public, anon, authenticated;
commit;
