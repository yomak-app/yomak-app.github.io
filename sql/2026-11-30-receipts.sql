-- v116: read-receipts off switch, enforced in RLS (both sides must have them on). Delivered state is derived from the recipient last_seen heartbeat.
alter table public.user_presence add column if not exists show_receipts boolean not null default true;
create or replace function public.receipts_ok(a uuid, b uuid) returns boolean language sql stable security definer set search_path to 'public' as $f$
  select coalesce((select show_receipts from public.user_presence where user_id=a),true) and coalesce((select show_receipts from public.user_presence where user_id=b),true)
$f$;
revoke all on function public.receipts_ok(uuid,uuid) from public, anon;
grant execute on function public.receipts_ok(uuid,uuid) to authenticated;
drop policy if exists "reads see" on public.dm_reads;
create policy "reads see" on public.dm_reads for select to authenticated using (public.is_dm_member(chat_id, auth.uid()) and (user_id = auth.uid() or public.receipts_ok(user_id, auth.uid())));
drop policy if exists gr_members_read on public.group_reads;
create policy gr_members_read on public.group_reads for select using (user_id = auth.uid() or (exists(select 1 from public.group_members gm where gm.group_id::text=group_reads.chat_id and gm.user_id=auth.uid()) and public.receipts_ok(user_id, auth.uid())));
select policyname from pg_policies where tablename in ('dm_reads','group_reads');
