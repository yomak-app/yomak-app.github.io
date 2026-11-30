-- featured stories (profile highlights): a copy of a story that stays after 24h. Owner and accepted friends only (not admin). Additive.
create table if not exists public.story_highlights(
  id bigint generated always as identity primary key,
  user_id uuid not null default auth.uid() references public.profiles(id) on delete cascade,
  title text,
  media_url text,
  body text,
  bg text default '#155b50',
  created_at timestamptz not null default now(),
  check (media_url is not null or body is not null));
create index if not exists story_highlights_user_idx on public.story_highlights(user_id, created_at desc);
create or replace function public.highlight_can_see(owner uuid) returns boolean language sql security definer stable set search_path=public as $$
  select owner = auth.uid()
   or exists(select 1 from friendships f where f.status='accepted' and ((f.requester=auth.uid() and f.addressee=owner) or (f.addressee=auth.uid() and f.requester=owner)))
$$;
alter table public.story_highlights enable row level security;
drop policy if exists "sh read" on public.story_highlights;
drop policy if exists "sh insert own" on public.story_highlights;
drop policy if exists "sh delete own" on public.story_highlights;
create policy "sh read" on public.story_highlights for select to authenticated using (public.highlight_can_see(user_id));
create policy "sh insert own" on public.story_highlights for insert to authenticated with check (user_id = auth.uid());
create policy "sh delete own" on public.story_highlights for delete to authenticated using (user_id = auth.uid());
create or replace function public.trg_sh_limit() returns trigger language plpgsql security definer set search_path=public as $$
begin
  if (select count(*) from story_highlights where user_id = new.user_id) >= 30 then raise exception 'حد الستوريز المميزة ٣٠'; end if;
  return new;
end $$;
drop trigger if exists sh_limit on public.story_highlights;
create trigger sh_limit before insert on public.story_highlights for each row execute function public.trg_sh_limit();
