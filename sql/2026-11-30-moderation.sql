-- Moderation within standard UGC rules: every admin action goes through a server function that checks the role, requires a category and a written reason, writes to the admin log (insert-only), and notifies the user. Bans can be appealed and reversed. Private data is not touched.
create or replace function public.user_friends(u uuid) returns setof uuid language plpgsql stable security definer set search_path=public as $$
begin
  if auth.uid() is null then return; end if;
  if auth.uid() = u or public.are_friends(auth.uid(), u) then
    return query select case when requester = u then addressee else requester end from public.friendships where status='accepted' and (requester=u or addressee=u) limit 300;
  end if;
end $$;
revoke all on function public.user_friends(uuid) from public, anon;
grant execute on function public.user_friends(uuid) to authenticated;

create table if not exists public.appeals (
  id bigint generated always as identity primary key,
  user_id uuid not null default auth.uid() references auth.users(id) on delete cascade,
  message text not null check (char_length(message) between 5 and 500),
  status text not null default 'open' check (status in ('open','upheld','reinstated')),
  admin_note text, resolved_by uuid, resolved_at timestamptz,
  created_at timestamptz not null default now()
);
create unique index if not exists appeals_one_open on public.appeals(user_id) where status='open';
alter table public.appeals enable row level security;
drop policy if exists appeals_insert on public.appeals;
drop policy if exists appeals_read on public.appeals;
create policy appeals_insert on public.appeals for insert to authenticated with check (user_id = auth.uid() and status='open' and exists (select 1 from public.bans b where b.user_id = auth.uid()));
create policy appeals_read on public.appeals for select to authenticated using (user_id = auth.uid() or public.is_admin());

create or replace function public.mod_check(cat text, reason text) returns void language plpgsql immutable as $$
begin
  if cat is null or cat not in ('spam','hate','harassment','violence','sexual','scam','impersonation','illegal','other') then raise exception 'invalid category'; end if;
  if reason is null or char_length(trim(reason)) < 10 or char_length(reason) > 250 then raise exception 'reason must be 10-250 characters'; end if;
end $$;

create or replace function public.mod_note(u uuid, ref text, txt text) returns void language plpgsql security definer set search_path=public as $$
begin
  begin perform public.notify_user(u, null, 'moderation', ref, txt); exception when others then null; end;
end $$;
revoke all on function public.mod_note(uuid,text,text) from public, anon, authenticated;

create or replace function public.mod_ban(u uuid, days int, cat text, reason text) returns void language plpgsql security definer set search_path=public as $$
declare bid bigint;
begin
  if not public.is_admin() then raise exception 'not allowed'; end if;
  perform public.mod_check(cat, reason);
  if u = auth.uid() then raise exception 'cannot act on yourself'; end if;
  if days is null or days < 0 or days > 365 then raise exception 'invalid duration'; end if;
  insert into public.bans(user_id, until, reason, created_by) values (u, case when days=0 then null else now() + make_interval(days=>days) end, cat||': '||trim(reason), auth.uid()) returning id into bid;
  insert into public.admin_log(admin, action, target_user, details) values (auth.uid(), 'mod_ban', u, left(cat||' | '||days||'d | '||trim(reason),300));
  perform public.mod_note(u, bid::text, 'تم تقييد حسابك بسبب مخالفة سياسة المحتوى ('||left(trim(reason),80)||'). تقدر تقدّم اعتراض من حسابي.');
end $$;

create or replace function public.mod_unban(bid bigint, note text) returns void language plpgsql security definer set search_path=public as $$
declare u uuid;
begin
  if not public.is_admin() then raise exception 'not allowed'; end if;
  if note is null or char_length(trim(note)) < 5 then raise exception 'note required'; end if;
  update public.bans set until = now() where id = bid and (until is null or until > now()) returning user_id into u;
  if not found then raise exception 'not found'; end if;
  update public.appeals set status='reinstated', admin_note=left(trim(note),250), resolved_by=auth.uid(), resolved_at=now() where user_id=u and status='open';
  insert into public.admin_log(admin, action, target_user, details) values (auth.uid(), 'mod_unban', u, left(trim(note),300));
  perform public.mod_note(u, bid::text, 'تم رفع التقييد عن حسابك.');
end $$;

create or replace function public.mod_appeal_reject(aid bigint, note text) returns void language plpgsql security definer set search_path=public as $$
declare u uuid;
begin
  if not public.is_admin() then raise exception 'not allowed'; end if;
  if note is null or char_length(trim(note)) < 5 then raise exception 'note required'; end if;
  update public.appeals set status='upheld', admin_note=left(trim(note),250), resolved_by=auth.uid(), resolved_at=now() where id=aid and status='open' returning user_id into u;
  if not found then raise exception 'not found'; end if;
  insert into public.admin_log(admin, action, target_user, details) values (auth.uid(), 'mod_appeal_rejected', u, left(trim(note),300));
  perform public.mod_note(u, aid::text, 'تمت مراجعة اعتراضك وتم تأكيد القرار: '||left(trim(note),100));
end $$;

create or replace function public.mod_delete(kind text, target text, cat text, reason text) returns void language plpgsql security definer set search_path=public as $$
declare tbl text; o text; n int;
begin
  if not public.is_admin() then raise exception 'not allowed'; end if;
  perform public.mod_check(cat, reason);
  tbl := case kind when 'post' then 'posts' when 'comment' then 'post_comments' when 'reel' then 'reels' when 'reel_comment' then 'reel_comments' when 'listing' then 'market_listings' when 'service' then 'service_posts' when 'job' then 'job_posts' when 'event' then 'events' when 'property' then 'properties' when 'office' then 'offices' when 'review' then 'office_reviews' else null end;
  if tbl is null then raise exception 'invalid kind'; end if;
  execute format('select to_jsonb(t)->>%L from public.%I t where t.id::text = $1', 'user_id', tbl) into o using target;
  perform set_config('app.mod_reason', left(trim(reason),200), true);
  execute format('delete from public.%I where id::text = $1', tbl) using target;
  get diagnostics n = row_count;
  if n = 0 then raise exception 'not found'; end if;
  insert into public.admin_log(admin, action, target_user, details) values (auth.uid(), 'mod_delete', nullif(o,'')::uuid, left(kind||' '||left(target,40)||' | '||cat||' | '||trim(reason),300));
  if o is not null then perform public.mod_note(o::uuid, null, 'تم حذف محتوى لك بسبب مخالفة السياسة ('||left(trim(reason),80)||').'); end if;
end $$;

create or replace function public.trg_mod_guard() returns trigger language plpgsql security definer set search_path=public as $$
declare o text;
begin
  if pg_trigger_depth() > 1 then return old; end if;
  o := to_jsonb(old)->>'user_id';
  if auth.uid() is not null and o is not null and o <> auth.uid()::text and public.is_admin() and coalesce(current_setting('app.mod_reason', true),'') = '' then
    raise exception 'moderation reason required: use mod_delete';
  end if;
  return old;
end $$;
revoke all on function public.trg_mod_guard() from public, anon, authenticated;
do $$ declare t text; begin
  foreach t in array array['posts','post_comments','reels','reel_comments','market_listings','service_posts','job_posts','events','properties','offices','office_reviews'] loop
    if to_regclass('public.'||t) is not null then
      execute format('drop trigger if exists mod_guard on public.%I', t);
      execute format('create trigger mod_guard before delete on public.%I for each row execute function public.trg_mod_guard()', t);
    end if;
  end loop;
end $$;

drop policy if exists "bans admin insert" on public.bans;
drop policy if exists "bans admin delete" on public.bans;

drop function if exists public.admin_hide_post(uuid, boolean);
create or replace function public.admin_hide_post(pid uuid, hide boolean, cat text default 'other', reason text default null) returns void language plpgsql security definer set search_path=public as $$
declare o uuid; r text;
begin
  if not public.is_admin() then raise exception 'not allowed'; end if;
  r := coalesce(nullif(trim(reason),''), (select rp.reason from public.reports rp where rp.target = pid::text order by rp.id desc limit 1));
  perform public.mod_check(cat, r);
  update public.posts set status = case when hide then 'hidden' else 'published' end where id = pid returning user_id into o;
  if not found then raise exception 'not found'; end if;
  insert into public.admin_log(admin, action, target_user, details) values (auth.uid(), case when hide then 'hide_post' else 'unhide_post' end, o, left(pid::text||' | '||cat||' | '||r,300));
  if hide then perform public.mod_note(o, pid::text, 'تم إخفاء منشور لك بسبب مخالفة السياسة.'); end if;
end $$;
revoke all on function public.admin_hide_post(uuid, boolean, text, text) from public, anon;
grant execute on function public.admin_hide_post(uuid, boolean, text, text) to authenticated;
revoke all on function public.mod_ban(uuid,int,text,text), public.mod_unban(bigint,text), public.mod_appeal_reject(bigint,text), public.mod_delete(text,text,text,text) from public, anon;
grant execute on function public.mod_ban(uuid,int,text,text), public.mod_unban(bigint,text), public.mod_appeal_reject(bigint,text), public.mod_delete(text,text,text,text) to authenticated;
select 'ok' as r, (select count(*) from pg_trigger where tgname='mod_guard') as guards;
