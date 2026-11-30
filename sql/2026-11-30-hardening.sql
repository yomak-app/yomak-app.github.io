update storage.buckets set file_size_limit=10485760, allowed_mime_types=array['image/jpeg','image/png','image/webp','image/gif'] where id='post-images';
create table if not exists public.view_seen(user_id uuid not null, kind text not null, ref text not null, primary key(user_id,kind,ref));
alter table public.view_seen enable row level security;
create or replace function public.mk_view(lid uuid) returns void language plpgsql security definer set search_path to 'public' as $f$
begin
  if auth.uid() is null then return; end if;
  insert into public.view_seen(user_id,kind,ref) values (auth.uid(),'mk',lid::text) on conflict do nothing;
  if found then update public.market_listings set views=views+1 where id=lid and user_id<>auth.uid(); end if;
end $f$;
create or replace function public.reel_view(rid bigint) returns void language plpgsql security definer set search_path to 'public' as $f$
begin
  if auth.uid() is null then return; end if;
  insert into public.view_seen(user_id,kind,ref) values (auth.uid(),'reel',rid::text) on conflict do nothing;
  if found then update public.reels set views=views+1 where id=rid; end if;
end $f$;
