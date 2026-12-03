-- AnatomyCBT update 2: spotting results, clear data, delete account.
-- Run once: Supabase -> SQL Editor -> New query -> paste -> Run.
-- (Also makes sure logged-in users can read the tables, in case you skipped that earlier.)

grant usage on schema public to anon, authenticated;
grant select on public.profiles, public.tests, public.questions,
                public.attempts, public.attempt_answers to authenticated;

-- ---------- Spotting results (self-graded) ----------

create table if not exists public.spotting_attempts (
  id bigint generated always as identity primary key,
  user_id uuid not null default auth.uid() references auth.users(id) on delete cascade,
  spotting_id text not null,
  correct boolean not null,
  created_at timestamptz not null default now()
);

create index if not exists spotting_attempts_user_idx
  on public.spotting_attempts (user_id, created_at desc);

alter table public.spotting_attempts enable row level security;

drop policy if exists "read own spotting attempts" on public.spotting_attempts;
create policy "read own spotting attempts" on public.spotting_attempts
  for select using (user_id = auth.uid());

drop policy if exists "add own spotting attempts" on public.spotting_attempts;
create policy "add own spotting attempts" on public.spotting_attempts
  for insert with check (user_id = auth.uid());

grant select, insert on public.spotting_attempts to authenticated;

-- ---------- Clear my data (keeps the account) ----------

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
end;
$$;

-- ---------- Delete my account (removes everything, cascades) ----------

create or replace function public.delete_my_account()
returns void
language plpgsql
security definer
set search_path = public, auth
as $$
begin
  if auth.uid() is null then
    raise exception 'not signed in';
  end if;
  delete from auth.users where id = auth.uid();
end;
$$;

revoke all on function public.clear_my_data() from public, anon;
revoke all on function public.delete_my_account() from public, anon;
grant execute on function public.clear_my_data() to authenticated;
grant execute on function public.delete_my_account() to authenticated;
