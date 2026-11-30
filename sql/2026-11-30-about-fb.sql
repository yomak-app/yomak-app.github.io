-- v115: Facebook-style About. Audiences: public, fof (friends of friends), friends, close, except (hide from), only (only show to), me. Lists live in privacy_ids. Masked on the server.
alter table public.profile_info add column if not exists city text;
alter table public.profile_info add column if not exists about jsonb not null default '{}'::jsonb;
alter table public.profile_info add column if not exists privacy_ids jsonb not null default '{}'::jsonb;
alter table public.profile_info drop constraint if exists pi_city_chk;
alter table public.profile_info add constraint pi_city_chk check (city is null or char_length(city)<=80);
create or replace function public.guard_profile_privacy() returns trigger language plpgsql as $f$
declare k text; v text; a jsonb;
begin
  for k,v in select key, value #>> '{}' from jsonb_each(coalesce(new.privacy,'{}'::jsonb)) loop
    if v not in ('public','fof','friends','close','except','only','me') then raise exception 'Invalid audience'; end if;
  end loop;
  for k,a in select key, value from jsonb_each(coalesce(new.privacy_ids,'{}'::jsonb)) loop
    if jsonb_typeof(a)<>'array' or jsonb_array_length(a)>500 then raise exception 'Invalid audience list'; end if;
  end loop;
  if pg_column_size(new.about)>6000 then raise exception 'About too large'; end if;
  return new;
end $f$;
drop trigger if exists trg_guard_profile_privacy on public.profile_info;
create trigger trg_guard_profile_privacy before insert or update on public.profile_info for each row execute function public.guard_profile_privacy();
create or replace function public.pi_visible(aud text, ids jsonb, me uuid, u uuid) returns boolean language plpgsql stable security definer set search_path to 'public' as $f$
declare inl boolean := false;
begin
  if me is not null and me = u then return true; end if;
  if aud = 'public' then return true; end if;
  if me is null then return false; end if;
  inl := coalesce(ids,'[]'::jsonb) ? me::text;
  if aud = 'friends' then return public.are_friends(me,u); end if;
  if aud = 'fof' then
    return public.are_friends(me,u) or exists (select 1 from public.friendships f where f.status='accepted' and (f.requester=u or f.addressee=u) and public.are_friends(me, case when f.requester=u then f.addressee else f.requester end));
  end if;
  if aud = 'close' then return inl and public.are_friends(me,u); end if;
  if aud = 'except' then return public.are_friends(me,u) and not inl; end if;
  if aud = 'only' then return inl; end if;
  return false;
end $f$;
create or replace function public.get_profile_info(u uuid) returns jsonb language plpgsql stable security definer set search_path to 'public' as $f$
declare r public.profile_info; me uuid := auth.uid(); out jsonb := '{}'::jsonb; f text; aud text; ab jsonb := '{}'::jsonb;
begin
  select * into r from public.profile_info where user_id = u;
  if not found then return out; end if;
  out := jsonb_build_object('cover', r.cover);
  foreach f in array array['work','study','city','hometown','relationship','website','birthdate'] loop
    aud := coalesce(r.privacy->>f, case when f='birthdate' then 'fof' else 'public' end);
    if public.pi_visible(aud, r.privacy_ids->f, me, u) then
      out := out || jsonb_build_object(f, to_jsonb(r)->f);
      if r.about ? f then ab := ab || jsonb_build_object(f, r.about->f); end if;
    end if;
  end loop;
  out := out || jsonb_build_object('about', ab);
  if me is not null and me = u then out := out || jsonb_build_object('privacy', r.privacy, 'privacy_ids', r.privacy_ids, 'about', r.about); end if;
  return out;
end $f$;
grant execute on function public.get_profile_info(uuid) to anon, authenticated;
revoke all on function public.pi_visible(text,jsonb,uuid,uuid) from public, anon, authenticated;
select 'ok' as r;
