-- Applied through the migration connector on 16 December 2026.
-- Existing ownership RLS and paid-write triggers remain authoritative.
alter table public.progress_photos add column if not exists captured_on date;
alter table public.progress_photos add column if not exists photo_conditions jsonb not null default '{}'::jsonb;
do $$ begin
  if not exists(select 1 from pg_constraint where conrelid='public.progress_photos'::regclass and conname='photo_conditions_object') then
    alter table public.progress_photos add constraint photo_conditions_object
      check(jsonb_typeof(photo_conditions)='object' and octet_length(photo_conditions::text)<=1000);
  end if;
end $$;
