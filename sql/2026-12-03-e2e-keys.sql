-- YOMAK E2EE support, 2026-12-03: per-device public keys for encrypted DMs.
create table if not exists public.e2e_keys (
  user_id uuid primary key references auth.users(id) on delete cascade,
  pub text not null,
  updated_at timestamptz not null default now()
);
alter table public.e2e_keys enable row level security;
create policy "e2e keys read" on public.e2e_keys for select to authenticated using (true);
create policy "e2e keys insert own" on public.e2e_keys for insert to authenticated with check (user_id = auth.uid());
create policy "e2e keys update own" on public.e2e_keys for update to authenticated using (user_id = auth.uid()) with check (user_id = auth.uid());
