-- Preserve existing owner access while removing proven duplicate checks.
-- Abort rather than dropping a policy whose meaning has changed since review.
do $$
declare candidate record; existing record;
begin
  for candidate in select * from (values
    ('treatment_stack','Users manage own stack','ALL'),
    ('treatment_stack','Users manage own treatment stack','ALL'),
    ('ai_analyses','Users can read own analyses','SELECT'),
    ('ai_analyses','Users can insert own analyses','INSERT')
  ) as duplicates(table_name, policy_name, command)
  loop
    select * into existing from pg_catalog.pg_policies
      where schemaname='public' and tablename=candidate.table_name and policyname=candidate.policy_name;
    if found and (existing.permissive <> 'PERMISSIVE' or existing.cmd <> candidate.command
      or existing.roles::text <> '{public}'
      or (candidate.command <> 'INSERT' and existing.qual is distinct from '(auth.uid() = user_id)')
      or (candidate.command = 'INSERT' and existing.with_check is distinct from '(auth.uid() = user_id)')
      or (candidate.command <> 'INSERT' and existing.with_check is not null))
    then raise exception 'Ownership policy changed; review before removing duplicates'; end if;
  end loop;
  for candidate in select * from (values
    ('treatment_stack','Users can manage own stack','ALL'),
    ('ai_analyses','Users see own analyses','ALL'),
    ('hair_analyses','Users can manage own analyses','ALL'),
    ('reminder_settings','Users manage own reminders','ALL'),
    ('push_subscriptions','Users manage own push subscriptions','ALL'),
    ('profiles','Users can view own profile','SELECT'),
    ('profiles','Users can insert own profile','INSERT')
  ) as retained(table_name, policy_name, command)
  loop
    select * into existing from pg_catalog.pg_policies
      where schemaname='public' and tablename=candidate.table_name and policyname=candidate.policy_name;
    if not found or existing.permissive <> 'PERMISSIVE' or existing.cmd <> candidate.command
      or existing.roles::text <> '{public}'
    then raise exception 'Ownership policy changed; review before optimizing'; end if;
    if candidate.command <> 'INSERT' and lower(regexp_replace(existing.qual, '\s', '', 'g')) not in
      ('(auth.uid()=user_id)','((selectauth.uid()asuid)=user_id)')
    then raise exception 'Ownership policy changed; review before optimizing'; end if;
    if (candidate.command = 'INSERT' or existing.with_check is not null)
      and coalesce(lower(regexp_replace(existing.with_check, '\s', '', 'g')), '') not in
      ('(auth.uid()=user_id)','((selectauth.uid()asuid)=user_id)')
    then raise exception 'Ownership policy changed; review before optimizing'; end if;
  end loop;
end;
$$;

drop policy if exists "Users manage own stack" on public.treatment_stack;
drop policy if exists "Users manage own treatment stack" on public.treatment_stack;
drop policy if exists "Users can read own analyses" on public.ai_analyses;
drop policy if exists "Users can insert own analyses" on public.ai_analyses;

alter policy "Users can manage own stack" on public.treatment_stack
  using ((select auth.uid()) = user_id) with check ((select auth.uid()) = user_id);
alter policy "Users see own analyses" on public.ai_analyses
  using ((select auth.uid()) = user_id) with check ((select auth.uid()) = user_id);
alter policy "Users can manage own analyses" on public.hair_analyses
  using ((select auth.uid()) = user_id) with check ((select auth.uid()) = user_id);
alter policy "Users manage own reminders" on public.reminder_settings
  using ((select auth.uid()) = user_id) with check ((select auth.uid()) = user_id);
alter policy "Users manage own push subscriptions" on public.push_subscriptions
  using ((select auth.uid()) = user_id) with check ((select auth.uid()) = user_id);
alter policy "Users can view own profile" on public.profiles using ((select auth.uid()) = user_id);
alter policy "Users can insert own profile" on public.profiles with check ((select auth.uid()) = user_id);

create index if not exists ai_analyses_owner_created
  on public.ai_analyses (user_id, created_at desc);
create index if not exists treatment_stack_owner_active_created
  on public.treatment_stack (user_id, is_active, created_at);
