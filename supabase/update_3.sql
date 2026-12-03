-- AnatomyCBT update 3: spotting sessions (attempts) + fast summary.
-- Run once: Supabase -> SQL Editor -> New query -> paste -> Run. Safe to re-run.

create table if not exists public.spotting_sessions (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null default auth.uid() references auth.users(id) on delete cascade,
  category text not null,
  size int not null default 0,
  answered int not null default 0,
  score int not null default 0,
  started_at timestamptz not null default now(),
  finished_at timestamptz
);

create index if not exists spotting_sessions_user_idx
  on public.spotting_sessions (user_id, category, started_at desc);

alter table public.spotting_sessions enable row level security;

drop policy if exists "read own spotting sessions" on public.spotting_sessions;
create policy "read own spotting sessions" on public.spotting_sessions
  for select using (user_id = auth.uid());

drop policy if exists "add own spotting sessions" on public.spotting_sessions;
create policy "add own spotting sessions" on public.spotting_sessions
  for insert with check (user_id = auth.uid());

drop policy if exists "update own spotting sessions" on public.spotting_sessions;
create policy "update own spotting sessions" on public.spotting_sessions
  for update using (user_id = auth.uid()) with check (user_id = auth.uid());

grant select, insert, update on public.spotting_sessions to authenticated;

-- Link each answer to its session.
alter table public.spotting_attempts
  add column if not exists session_id uuid references public.spotting_sessions(id) on delete cascade;

-- Latest result + number of tries for every spotting, as one JSON object
-- (avoids the 1000-row limit of normal queries).
create or replace function public.spotting_summary()
returns jsonb
language sql
security definer
set search_path = public
as $$
  select coalesce(jsonb_object_agg(spotting_id, jsonb_build_object('c', correct, 'n', n)), '{}'::jsonb)
  from (
    select distinct on (spotting_id)
      spotting_id, correct, count(*) over (partition by spotting_id) as n
    from public.spotting_attempts
    where user_id = auth.uid()
    order by spotting_id, created_at desc, id desc
  ) t;
$$;

-- Clear my data now also removes spotting sessions.
create or replace function public.clear_my_data()
returns void
language plpgsql
security definer
set search_path = public
as $$
begin
  if auth.uid() is null then
    raise exception 'not signed in';
  end if;
  delete from public.attempts where user_id = auth.uid();
  delete from public.spotting_attempts where user_id = auth.uid();
  delete from public.spotting_sessions where user_id = auth.uid();
end;
$$;

revoke all on function public.spotting_summary() from public, anon;
revoke all on function public.clear_my_data() from public, anon;
grant execute on function public.spotting_summary() to authenticated;
grant execute on function public.clear_my_data() to authenticated;
