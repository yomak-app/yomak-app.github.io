-- comment dislikes (additive)
create table if not exists public.comment_dislikes (
  comment_id uuid not null references public.post_comments(id) on delete cascade,
  user_id uuid not null default auth.uid() references auth.users(id) on delete cascade,
  created_at timestamptz not null default now(),
  primary key (comment_id, user_id)
);
alter table public.comment_dislikes enable row level security;
drop policy if exists "cd read" on public.comment_dislikes;
drop policy if exists "cd insert own" on public.comment_dislikes;
drop policy if exists "cd delete own" on public.comment_dislikes;
create policy "cd read" on public.comment_dislikes for select to anon, authenticated using (true);
create policy "cd insert own" on public.comment_dislikes for insert to authenticated with check (user_id = auth.uid());
create policy "cd delete own" on public.comment_dislikes for delete to authenticated using (user_id = auth.uid());
