-- Optional cleanup after deploying the three-theme update. Safe to rerun.
-- The app can also save equivalent legacy IDs before this migration is applied.
begin;
alter table public.profiles add column if not exists theme text default 'botanical';
alter table public.profiles drop constraint if exists profiles_theme_check;
update public.profiles set theme = case
  when theme in ('botanical','editorial','midnight') then theme
  when theme in ('blossom','lavender','sand') then 'editorial'
  when theme = 'dark' then 'midnight'
  else 'botanical'
end;
alter table public.profiles alter column theme set default 'botanical';
alter table public.profiles add constraint profiles_theme_check
  check (theme in ('botanical','editorial','midnight'));
commit;
