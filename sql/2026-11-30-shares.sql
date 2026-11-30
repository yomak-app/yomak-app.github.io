-- v106: reference-only shares, separate comment, server-enforced audiences.
begin;
alter table public.service_posts add column if not exists shared_post_id uuid references public.service_posts(id) on delete cascade;
alter table public.service_posts add column if not exists share_reference boolean not null default false;
alter table public.service_posts add column if not exists share_note text not null default '' check (char_length(share_note)<=1000);
alter table public.service_posts add column if not exists share_audience_ids uuid[] not null default '{}';

-- No snapshot of the source is kept in a new share. Each ancestor's current
-- audience and block rules are checked, so changing/deleting the source applies
-- immediately to every reference. A depth bound also prevents cycles.
create or replace function public.can_view_service_post(pid uuid) returns boolean
language plpgsql stable security definer set search_path=public as $fn$
declare r public.service_posts; me uuid:=auth.uid(); k uuid:=pid; n int:=0; ok boolean;
begin
 loop
  n:=n+1; if n>12 then return false; end if;
  select * into r from public.service_posts where id=k;
  if not found then return false; end if;
  if public.block_pair(me,r.user_id) then return false; end if;
  ok:=r.visibility='public' or r.user_id=me
   or (r.visibility='friends' and public.are_friends(me,r.user_id))
   or (r.visibility='close' and me=any(r.share_audience_ids) and public.are_friends(me,r.user_id))
   or (r.visibility='except' and public.are_friends(me,r.user_id) and not(me=any(r.share_audience_ids)));
  if not coalesce(ok,false) then return false; end if;
  if not r.share_reference then return true; end if;
  if r.shared_post_id is null then return false; end if;
  k:=r.shared_post_id;
 end loop;
end $fn$;
revoke all on function public.can_view_service_post(uuid) from public;
grant execute on function public.can_view_service_post(uuid) to authenticated,anon;
drop policy if exists svc_audience on public.service_posts;
create policy svc_audience on public.service_posts as restrictive for select using(public.can_view_service_post(id));

create or replace function public.guard_share_reference() returns trigger
language plpgsql set search_path=public as $fn$
declare other uuid;
begin
 if new.visibility not in ('public','friends','me','close','except') then raise exception 'Invalid audience'; end if;
 if cardinality(new.share_audience_ids)>500 then raise exception 'Too many audience members'; end if;
 -- This check applies to reference shares, not legacy posts.
 if new.share_reference then
  if new.shared_post_id is null or new.shared_post_id=new.id then raise exception 'Source unavailable'; end if;
  if not public.can_view_service_post(new.shared_post_id) then raise exception 'Source unavailable'; end if;
  if tg_op='UPDATE' and old.share_reference and new.shared_post_id is distinct from old.shared_post_id then raise exception 'Cannot change share source'; end if;
  new.body:='';new.title:='';new.phone:='';new.whatsapp:=false;new.price:='';new.image:=null;
  new.images:='[]'::jsonb;new.menu:='[]'::jsonb;new.video_url:=null;new.poll:=null;
 end if;
 return new;
end $fn$;
drop trigger if exists guard_share_reference on public.service_posts;
create trigger guard_share_reference before insert or update on public.service_posts for each row execute function public.guard_share_reference();
commit;
