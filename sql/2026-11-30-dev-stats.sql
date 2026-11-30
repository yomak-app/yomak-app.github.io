-- aggregate-only usage counters (no user ids) + admin-only developer stats. Additive.
create table if not exists public.app_events(
  day date not null default current_date,
  kind text not null check (kind in ('open','installed')),
  mode text not null check (mode in ('standalone','browser','pwa')),
  n integer not null default 0,
  primary key (day, kind, mode));
alter table public.app_events enable row level security;
-- no policies: nobody reads or writes the table directly
create or replace function public.track_event(p_kind text, p_mode text) returns void language plpgsql security definer set search_path = public as $$
begin
  if p_kind not in ('open','installed') or p_mode not in ('standalone','browser','pwa') then return; end if;
  insert into app_events(day,kind,mode,n) values (current_date,p_kind,p_mode,1)
  on conflict (day,kind,mode) do update set n = app_events.n + 1;
end $$;
revoke all on function public.track_event(text,text) from public;
grant execute on function public.track_event(text,text) to anon, authenticated;
create or replace function public.dev_stats() returns jsonb language plpgsql stable security definer set search_path = public as $$
declare r jsonb;
begin
  if not public.is_admin() then raise exception 'not allowed'; end if;
  select jsonb_build_object(
    'users', (select count(*) from profiles),
    'signups_7d', (select count(*) from profiles where created_at > now() - interval '7 days'),
    'signups_30d', (select count(*) from profiles where created_at > now() - interval '30 days'),
    'active_1d', (select count(*) from user_presence where last_seen > now() - interval '1 day'),
    'active_7d', (select count(*) from user_presence where last_seen > now() - interval '7 days'),
    'active_30d', (select count(*) from user_presence where last_seen > now() - interval '30 days'),
    'opens_7d', (select coalesce(sum(n),0) from app_events where kind='open' and day > current_date - 7),
    'opens_7d_standalone', (select coalesce(sum(n),0) from app_events where kind='open' and mode='standalone' and day > current_date - 7),
    'opens_total', (select coalesce(sum(n),0) from app_events where kind='open'),
    'installed_total', (select coalesce(sum(n),0) from app_events where kind='installed'),
    'installed_7d', (select coalesce(sum(n),0) from app_events where kind='installed' and day > current_date - 7),
    'tracking_since', (select min(day) from app_events)
  ) into r;
  return r;
end $$;
revoke all on function public.dev_stats() from public, anon;
grant execute on function public.dev_stats() to authenticated;
