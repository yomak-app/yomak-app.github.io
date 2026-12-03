-- Owner panel: aggregate counts + newest accounts. Server-enforced: only the account id in app_owner can call it.
create table if not exists public.app_owner(user_id uuid primary key);
alter table public.app_owner enable row level security;
-- no policies: nobody can read or write this table through the API
insert into public.app_owner(user_id) values ('c7e3ec84-4b45-421c-ae57-c3ec9161cda9') on conflict do nothing;
create or replace function public.is_owner() returns boolean language sql stable security definer set search_path = public as $$
  select exists(select 1 from public.app_owner where user_id = auth.uid()) $$;
revoke all on function public.is_owner() from public, anon;
grant execute on function public.is_owner() to authenticated;
create or replace function public.owner_panel() returns jsonb language plpgsql stable security definer set search_path = public, auth as $$
declare r jsonb;
begin
  if not public.is_owner() then raise exception 'not allowed'; end if;
  select jsonb_build_object(
    'users', (select count(*) from public.profiles),
    'online_now', (select count(*) from public.user_presence where last_seen > now() - interval '150 seconds'),
    'active_24h', (select count(*) from public.user_presence where last_seen > now() - interval '1 day'),
    'new_24h', (select count(*) from public.profiles where created_at > now() - interval '1 day'),
    'new_7d', (select count(*) from public.profiles where created_at > now() - interval '7 days'),
    'signups', (select coalesce(jsonb_agg(jsonb_build_object('d', d::text, 'n', (select count(*) from public.profiles p where (p.created_at at time zone 'Asia/Riyadh')::date = d))  order by d), '[]'::jsonb) from generate_series((now() at time zone 'Asia/Riyadh')::date - 13, (now() at time zone 'Asia/Riyadh')::date, interval '1 day') g(d)),
    'signins', (select coalesce(jsonb_agg(jsonb_build_object('d', d::text, 'n', (select count(*) from auth.users u where (u.last_sign_in_at at time zone 'Asia/Riyadh')::date = d)) order by d), '[]'::jsonb) from generate_series((now() at time zone 'Asia/Riyadh')::date - 13, (now() at time zone 'Asia/Riyadh')::date, interval '1 day') g(d)),
    'newest', (select coalesce(jsonb_agg(x), '[]'::jsonb) from (select jsonb_build_object('name', name, 'username', username, 'country', country, 'city', city, 'at', created_at) x from public.profiles order by created_at desc limit 25) s)
  ) into r;
  return r;
end $$;
revoke all on function public.owner_panel() from public, anon;
grant execute on function public.owner_panel() to authenticated;
