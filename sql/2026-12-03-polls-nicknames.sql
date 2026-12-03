-- v153: group polls + group nicknames (chat wave 2b)
create table if not exists chat_polls(
  id uuid primary key default gen_random_uuid(),
  group_id text not null,
  creator uuid not null references profiles(id) on delete cascade,
  question text not null,
  options jsonb not null default '[]'::jsonb,
  multi boolean not null default false,
  closed boolean not null default false,
  created_at timestamptz not null default now()
);
alter table chat_polls enable row level security;
create policy cp_read on chat_polls for select using(exists(select 1 from group_members gm where gm.group_id::text=chat_polls.group_id and gm.user_id=auth.uid()) or is_admin());
create policy cp_ins on chat_polls for insert with check(creator=auth.uid() and exists(select 1 from group_members gm where gm.group_id::text=chat_polls.group_id and gm.user_id=auth.uid()));
create policy cp_upd on chat_polls for update using(creator=auth.uid() or is_admin());

create table if not exists chat_poll_votes(
  poll_id uuid not null references chat_polls(id) on delete cascade,
  voter uuid not null references profiles(id) on delete cascade,
  option_idx int not null,
  created_at timestamptz not null default now(),
  primary key(poll_id,voter,option_idx)
);
alter table chat_poll_votes enable row level security;
create policy cpv_read on chat_poll_votes for select using(exists(select 1 from chat_polls p join group_members gm on gm.group_id::text=p.group_id and gm.user_id=auth.uid() where p.id=poll_id) or is_admin());
create policy cpv_ins on chat_poll_votes for insert with check(voter=auth.uid() and exists(select 1 from chat_polls p join group_members gm on gm.group_id::text=p.group_id and gm.user_id=auth.uid() where p.id=poll_id and not p.closed));
create policy cpv_del on chat_poll_votes for delete using(voter=auth.uid());

create table if not exists group_nicknames(
  group_id text not null,
  user_id uuid not null references profiles(id) on delete cascade,
  nickname text not null,
  updated_at timestamptz not null default now(),
  primary key(group_id,user_id)
);
alter table group_nicknames enable row level security;
create policy gn_read on group_nicknames for select using(exists(select 1 from group_members gm where gm.group_id::text=group_nicknames.group_id and gm.user_id=auth.uid()) or is_admin());
create policy gn_ins on group_nicknames for insert with check(user_id=auth.uid() and exists(select 1 from group_members gm where gm.group_id::text=group_nicknames.group_id and gm.user_id=auth.uid()));
create policy gn_upd on group_nicknames for update using(user_id=auth.uid());
create policy gn_del on group_nicknames for delete using(user_id=auth.uid());
