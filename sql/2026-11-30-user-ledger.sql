-- v96: private office accounting ledger (own-only; no admin policy)
create table if not exists public.user_ledger(
  user_id uuid primary key default auth.uid() references auth.users(id) on delete cascade,
  data jsonb not null default '{}',
  updated_at timestamptz not null default now());
alter table public.user_ledger enable row level security;
drop policy if exists ul_sel on public.user_ledger;
drop policy if exists ul_ins on public.user_ledger;
drop policy if exists ul_upd on public.user_ledger;
drop policy if exists ul_del on public.user_ledger;
create policy ul_sel on public.user_ledger for select to authenticated using (user_id=auth.uid());
create policy ul_ins on public.user_ledger for insert to authenticated with check (user_id=auth.uid() and pg_column_size(data)<2000000);
create policy ul_upd on public.user_ledger for update to authenticated using (user_id=auth.uid()) with check (user_id=auth.uid() and pg_column_size(data)<2000000);
create policy ul_del on public.user_ledger for delete to authenticated using (user_id=auth.uid());
