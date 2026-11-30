-- v99: per-field profile privacy (public / friends / only me). Already applied on the live database.
alter table public.profile_info add column if not exists privacy jsonb not null default '{}'::jsonb;
drop policy if exists pi_read on public.profile_info;
drop policy if exists pi_own_read on public.profile_info;
create policy pi_own_read on public.profile_info for select to authenticated using (user_id = auth.uid());
create or replace function public.get_profile_info(u uuid) returns jsonb language plpgsql stable security definer set search_path to 'public' as $f$
declare r public.profile_info; me uuid := auth.uid(); out jsonb := '{}'::jsonb; f text; aud text; ok boolean;
begin
  select * into r from public.profile_info where user_id = u;
  if not found then return out; end if;
  foreach f in array array['work','study','hometown','relationship','website'] loop
    aud := coalesce(r.privacy->>f,'friends');
    ok := (me is not null and me = u) or aud = 'public' or (aud = 'friends' and me is not null and public.are_friends(me,u));
    if ok then out := out || jsonb_build_object(f, to_jsonb(r)->f); end if;
  end loop;
  if me is not null and me = u then out := out || jsonb_build_object('privacy', r.privacy); end if;
  return out;
end $f$;
grant execute on function public.get_profile_info(uuid) to anon, authenticated;
drop policy if exists "follows read" on public.follows;
drop policy if exists follows_involved on public.follows;
create policy follows_involved on public.follows for select to authenticated using (follower = auth.uid() or following = auth.uid() or public.is_admin());
