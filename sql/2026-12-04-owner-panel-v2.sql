-- owner panel: include account id (needed for owner-only restore)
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
    'newest', (select coalesce(jsonb_agg(x), '[]'::jsonb) from (select jsonb_build_object('id', id, 'name', name, 'username', username, 'country', country, 'city', city, 'at', created_at) x from public.profiles order by created_at desc limit 25) s)
  ) into r;
  return r;
end $$;
revoke all on function public.owner_panel() from public, anon;
grant execute on function public.owner_panel() to authenticated;
