-- v104: cover photo and birth date on profile_info. Cover is public (storage URL only); birth date follows its own audience, default only me.
alter table public.profile_info add column if not exists cover text;
alter table public.profile_info add column if not exists birthdate date;
alter table public.profile_info drop constraint if exists pi_cover_chk;
alter table public.profile_info add constraint pi_cover_chk check (cover is null or cover ~ '^https://[a-z0-9.-]+\.supabase\.co/storage/v1/object/public/post-images/[0-9a-f-]{36}/[a-z0-9]+\.jpg$');
alter table public.profile_info drop constraint if exists pi_bd_chk;
alter table public.profile_info add constraint pi_bd_chk check (birthdate is null or (birthdate >= date '1900-01-01' and birthdate <= current_date));
create or replace function public.get_profile_info(u uuid) returns jsonb language plpgsql stable security definer set search_path to 'public' as $f$
declare r public.profile_info; me uuid := auth.uid(); out jsonb := '{}'::jsonb; f text; aud text; ok boolean;
begin
  select * into r from public.profile_info where user_id = u;
  if not found then return out; end if;
  out := jsonb_build_object('cover', r.cover);
  foreach f in array array['work','study','hometown','relationship','website','birthdate'] loop
    aud := coalesce(r.privacy->>f, case when f='birthdate' then 'me' else 'friends' end);
    ok := (me is not null and me = u) or aud = 'public' or (aud = 'friends' and me is not null and public.are_friends(me,u));
    if ok then out := out || jsonb_build_object(f, to_jsonb(r)->f); end if;
  end loop;
  if me is not null and me = u then out := out || jsonb_build_object('privacy', r.privacy); end if;
  return out;
end $f$;
grant execute on function public.get_profile_info(uuid) to anon, authenticated;
select 'ok' as r;
