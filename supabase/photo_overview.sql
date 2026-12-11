-- Bounded photo metadata for overview screens. Existing RLS still applies.
-- Evaluate the authenticated owner once per statement, rather than per photo.
alter policy "Users can manage own photos" on public.progress_photos
  using ((select auth.uid()) = user_id)
  with check ((select auth.uid()) = user_id);

create index if not exists progress_photos_owner_angle_latest
  on public.progress_photos (user_id, angle, taken_at desc nulls last, id asc);
create index if not exists progress_photos_owner_angle_first
  on public.progress_photos (user_id, angle, taken_at asc nulls last, id asc);

create or replace function public.hairmap_photo_overview()
returns table (
  angle text, photo_count bigint,
  first_id uuid, first_taken_at timestamptz, first_storage_path text,
  latest_id uuid, latest_taken_at timestamptz, latest_storage_path text
)
language sql stable security invoker set search_path = ''
as $$
  select a.angle, c.total, f.id, f.taken_at, f.storage_path,
         l.id, l.taken_at, l.storage_path
  from (values ('front'), ('top'), ('crown'), ('hairline'), ('left'), ('right'), ('donor')) a(angle)
  cross join lateral (
    select p.id, p.taken_at, p.storage_path from public.progress_photos p
    where p.user_id = (select auth.uid()) and p.angle = a.angle
    order by p.taken_at desc nulls last, p.id asc limit 1
  ) l
  cross join lateral (
    select p.id, p.taken_at, p.storage_path from public.progress_photos p
    where p.user_id = (select auth.uid()) and p.angle = a.angle
    order by p.taken_at asc nulls last, p.id asc limit 1
  ) f
  cross join lateral (
    select count(*) as total from public.progress_photos p
    where p.user_id = (select auth.uid()) and p.angle = a.angle
  ) c
  order by l.taken_at desc nulls last, l.id asc;
$$;
revoke all on function public.hairmap_photo_overview() from public, anon;
grant execute on function public.hairmap_photo_overview() to authenticated;
