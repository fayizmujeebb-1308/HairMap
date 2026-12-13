-- Small, exact tracking summaries instead of downloading every historical log.
-- Owner identity comes from Auth, never a caller-supplied user ID. RLS applies.
alter policy "Users can manage own treatments" on public.treatment_logs
  using ((select auth.uid()) = user_id)
  with check ((select auth.uid()) = user_id);

create index if not exists treatment_logs_owner_completed_time
  on public.treatment_logs (user_id, taken_at)
  where skipped = false and entry_kind = 'completed';

create or replace function public.hairmap_activity_overview(p_timezone text default 'UTC')
returns table (
  today date, total_entries bigint, total_days bigint,
  current_streak bigint, longest_streak bigint, recent_days date[]
)
language plpgsql stable security invoker set search_path = ''
as $$
begin
  if p_timezone is null or length(p_timezone) not between 1 and 100
    or not exists (select 1 from pg_catalog.pg_timezone_names z where z.name = p_timezone)
  then raise exception 'Invalid tracking timezone' using errcode = '22023'; end if;

  return query
  with context as (
    select (current_timestamp at time zone p_timezone)::date as local_today
  ), entries as materialized (
    select l.taken_at from public.treatment_logs l
    where l.user_id = (select auth.uid())
      and l.skipped = false and l.entry_kind = 'completed'
  ), days as materialized (
    select distinct (e.taken_at at time zone p_timezone)::date as day
    from entries e where e.taken_at is not null
  ), grouped as (
    select d.day, d.day - (row_number() over (order by d.day))::integer as run
    from days d
  ), runs as (
    select count(*) as run_length,
      count(*) filter (where g.day <= c.local_today) as past_length,
      max(g.day) filter (where g.day <= c.local_today) as last_recorded_day
    from grouped g cross join context c group by g.run
  )
  select c.local_today,
    (select count(*) from entries),
    (select count(*) from days),
    coalesce((select r.past_length from runs r where r.last_recorded_day =
      case when exists(select 1 from days d where d.day = c.local_today)
        then c.local_today else c.local_today - 1 end), 0),
    coalesce((select max(r.run_length) from runs r), 0),
    coalesce((select array_agg(d.day order by d.day) from days d
      where d.day between c.local_today - 62 and c.local_today), '{}'::date[])
  from context c;
end;
$$;
revoke all on function public.hairmap_activity_overview(text) from public, anon;
grant execute on function public.hairmap_activity_overview(text) to authenticated;
