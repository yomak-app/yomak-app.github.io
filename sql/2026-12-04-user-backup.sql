-- Per-user server copy of local-only app data + owner-only daily snapshots with restore (no viewing).
create table if not exists public.user_backup(
  user_id uuid primary key default auth.uid() references auth.users(id) on delete cascade,
  data jsonb not null default '{}'::jsonb,
  updated_at timestamptz not null default now());
alter table public.user_backup enable row level security;
drop policy if exists ub_sel on public.user_backup;
drop policy if exists ub_ins on public.user_backup;
drop policy if exists ub_upd on public.user_backup;
create policy ub_sel on public.user_backup for select to authenticated using (user_id = auth.uid());
create policy ub_ins on public.user_backup for insert to authenticated with check (user_id = auth.uid() and pg_column_size(data) < 8000000);
create policy ub_upd on public.user_backup for update to authenticated using (user_id = auth.uid()) with check (user_id = auth.uid() and pg_column_size(data) < 8000000);
-- no delete policy: a client can never delete its server backup
create table if not exists public.user_snapshots(
  day date not null, user_id uuid not null, tbl text not null, data jsonb not null,
  primary key (day, user_id, tbl));
alter table public.user_snapshots enable row level security;
revoke all on public.user_snapshots from anon, authenticated;
create or replace function public.snapshot_user_data() returns integer language plpgsql security definer set search_path = public as $$
declare n integer := 0; c integer;
begin
  insert into user_snapshots(day,user_id,tbl,data) select current_date, user_id, 'user_expenses', jsonb_agg(to_jsonb(t)) from user_expenses t group by user_id
    on conflict (day,user_id,tbl) do update set data = excluded.data; get diagnostics c = row_count; n := n + c;
  insert into user_snapshots(day,user_id,tbl,data) select current_date, user_id, 'user_budgets', jsonb_agg(to_jsonb(t)) from user_budgets t group by user_id
    on conflict (day,user_id,tbl) do update set data = excluded.data; get diagnostics c = row_count; n := n + c;
  insert into user_snapshots(day,user_id,tbl,data) select current_date, user_id, 'user_fin', to_jsonb(t) from user_fin t
    on conflict (day,user_id,tbl) do update set data = excluded.data; get diagnostics c = row_count; n := n + c;
  insert into user_snapshots(day,user_id,tbl,data) select current_date, user_id, 'user_ledger', to_jsonb(t) from user_ledger t
    on conflict (day,user_id,tbl) do update set data = excluded.data; get diagnostics c = row_count; n := n + c;
  insert into user_snapshots(day,user_id,tbl,data) select current_date, user_id, 'user_backup', to_jsonb(t) from user_backup t
    on conflict (day,user_id,tbl) do update set data = excluded.data; get diagnostics c = row_count; n := n + c;
  delete from user_snapshots where day < current_date - 14 and tbl not like 'pre_restore%';
  delete from user_snapshots where day < current_date - 60 and tbl like 'pre_restore%';
  return n;
end $$;
revoke all on function public.snapshot_user_data() from public, anon, authenticated;
create or replace function public.owner_snapshot_days() returns jsonb language plpgsql stable security definer set search_path = public as $$
begin
  if not public.is_owner() then raise exception 'not allowed'; end if;
  return (select coalesce(jsonb_agg(jsonb_build_object('d', day::text, 'users', n) order by day desc), '[]'::jsonb) from (select day, count(distinct user_id) n from user_snapshots where tbl not like 'pre_restore%' group by day) s);
end $$;
revoke all on function public.owner_snapshot_days() from public, anon;
grant execute on function public.owner_snapshot_days() to authenticated;
create or replace function public.owner_restore_user(p_user uuid, p_day date, p_force boolean default false) returns jsonb language plpgsql security definer set search_path = public as $$
declare s jsonb; r jsonb := '{}'::jsonb; c integer; t text; d jsonb; has boolean;
begin
  if not public.is_owner() then raise exception 'not allowed'; end if;
  if not exists (select 1 from auth.users where id = p_user) then raise exception 'unknown user'; end if;
  select data into s from user_snapshots where day = p_day and user_id = p_user and tbl = 'user_expenses';
  if s is not null then
    insert into user_expenses(id,user_id,title,cat,amount,currency,spent_on,created_at)
      select x.id, p_user, x.title, x.cat, x.amount, x.currency, x.spent_on, coalesce(x.created_at, now())
      from jsonb_to_recordset(s) as x(id uuid, title text, cat text, amount numeric, currency text, spent_on date, created_at timestamptz)
      on conflict (id) do nothing;
    get diagnostics c = row_count; r := r || jsonb_build_object('expenses_restored', c);
  end if;
  select data into s from user_snapshots where day = p_day and user_id = p_user and tbl = 'user_budgets';
  if s is not null then
    insert into user_budgets(user_id,currency,monthly)
      select p_user, x.currency, x.monthly from jsonb_to_recordset(s) as x(currency text, monthly numeric)
      on conflict (user_id,currency) do nothing;
    get diagnostics c = row_count; r := r || jsonb_build_object('budgets_restored', c);
  end if;
  foreach t in array array['user_fin','user_ledger','user_backup'] loop
    select data into s from user_snapshots where day = p_day and user_id = p_user and tbl = t;
    continue when s is null;
    execute format('select exists(select 1 from public.%I where user_id = $1)', t) into has using p_user;
    if not has then
      execute format('insert into public.%I(user_id,data) values ($1,$2)', t) using p_user, s->'data';
      r := r || jsonb_build_object(t, 'restored');
    elsif p_force then
      execute format('select to_jsonb(x) from public.%I x where user_id = $1', t) into d using p_user;
      insert into user_snapshots(day,user_id,tbl,data) values (current_date, p_user, 'pre_restore_'||t, d)
        on conflict (day,user_id,tbl) do update set data = excluded.data;
      execute format('update public.%I set data = $2 where user_id = $1', t) using p_user, s->'data';
      r := r || jsonb_build_object(t, 'replaced (previous copy kept)');
    else
      r := r || jsonb_build_object(t, 'kept existing');
    end if;
  end loop;
  return r;
end $$;
revoke all on function public.owner_restore_user(uuid,date,boolean) from public, anon;
grant execute on function public.owner_restore_user(uuid,date,boolean) to authenticated;
create extension if not exists pg_cron;
select cron.unschedule(jobid) from cron.job where jobname = 'yk-daily-snapshot';
select cron.schedule('yk-daily-snapshot', '10 0 * * *', $$select public.snapshot_user_data()$$);
select public.snapshot_user_data();
