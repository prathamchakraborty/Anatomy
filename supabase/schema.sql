-- AnatomyCBT schema. Run this once in Supabase: SQL Editor -> New query -> paste -> Run.

-- ---------- Tables ----------

create table public.profiles (
  id uuid primary key references auth.users(id) on delete cascade,
  display_name text,
  is_admin boolean not null default false,
  created_at timestamptz not null default now()
);

create table public.tests (
  id uuid primary key default gen_random_uuid(),
  title text not null,
  topic text,
  description text,
  duration_minutes int not null default 30,
  published boolean not null default false,
  created_at timestamptz not null default now()
);

create table public.questions (
  id uuid primary key default gen_random_uuid(),
  test_id uuid not null references public.tests(id) on delete cascade,
  position int not null,
  text text not null,
  -- [{"key":"a","text":"..."}, {"key":"b","text":"..."}]
  options jsonb not null,
  multi boolean not null default false,
  topic text,
  explanation text,
  unique (test_id, position)
);

-- Correct answers live in their own table with no read policy,
-- so they never reach the browser until a test has been submitted.
create table public.question_keys (
  question_id uuid primary key references public.questions(id) on delete cascade,
  correct text[] not null
);

create table public.attempts (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users(id) on delete cascade,
  test_id uuid not null references public.tests(id) on delete cascade,
  started_at timestamptz not null default now(),
  submitted_at timestamptz,
  score int not null default 0,
  total int not null default 0
);

create table public.attempt_answers (
  attempt_id uuid not null references public.attempts(id) on delete cascade,
  question_id uuid not null references public.questions(id) on delete cascade,
  selected text[] not null default '{}',
  is_correct boolean not null default false,
  primary key (attempt_id, question_id)
);

create index on public.questions (test_id, position);
create index on public.attempts (user_id, submitted_at desc);

-- ---------- Profile auto-creation on signup ----------

create or replace function public.handle_new_user()
returns trigger
language plpgsql
security definer
set search_path = public
as $$
begin
  insert into public.profiles (id, display_name)
  values (
    new.id,
    coalesce(nullif(new.raw_user_meta_data->>'display_name', ''), split_part(new.email, '@', 1))
  );
  return new;
end;
$$;

create trigger on_auth_user_created
  after insert on auth.users
  for each row execute function public.handle_new_user();

-- ---------- Row level security ----------

alter table public.profiles enable row level security;
alter table public.tests enable row level security;
alter table public.questions enable row level security;
alter table public.question_keys enable row level security;
alter table public.attempts enable row level security;
alter table public.attempt_answers enable row level security;

create policy "read own profile" on public.profiles
  for select to authenticated using (id = auth.uid());

create policy "update own profile" on public.profiles
  for update to authenticated using (id = auth.uid()) with check (id = auth.uid());

-- Users may only change their display name (not is_admin).
revoke update on public.profiles from authenticated;
grant update (display_name) on public.profiles to authenticated;

create policy "read published tests" on public.tests
  for select to authenticated using (published);

create policy "read questions of published tests" on public.questions
  for select to authenticated
  using (exists (select 1 from public.tests t where t.id = test_id and t.published));

-- question_keys: RLS on, no policy => nobody can read it directly.

create policy "read own attempts" on public.attempts
  for select to authenticated using (user_id = auth.uid());

create policy "read own attempt answers" on public.attempt_answers
  for select to authenticated
  using (exists (select 1 from public.attempts a where a.id = attempt_id and a.user_id = auth.uid()));

-- ---------- Scoring and review functions ----------

-- p_answers looks like {"<question uuid>": ["a","c"], ...}
-- A question counts as correct only if the selected set equals the correct set.
create or replace function public.submit_attempt(
  p_test_id uuid,
  p_answers jsonb,
  p_started_at timestamptz
)
returns uuid
language plpgsql
security definer
set search_path = public
as $$
declare
  v_user uuid := auth.uid();
  v_attempt uuid;
  v_score int := 0;
  v_total int := 0;
  v_raw jsonb;
  v_sel text[];
  v_ok boolean;
  q record;
begin
  if v_user is null then
    raise exception 'not authenticated';
  end if;

  if not exists (select 1 from public.tests where id = p_test_id and published) then
    raise exception 'test not available';
  end if;

  insert into public.attempts (user_id, test_id, started_at, submitted_at)
  values (v_user, p_test_id, least(coalesce(p_started_at, now()), now()), now())
  returning id into v_attempt;

  for q in
    select qu.id, k.correct
    from public.questions qu
    join public.question_keys k on k.question_id = qu.id
    where qu.test_id = p_test_id
  loop
    v_total := v_total + 1;

    v_raw := p_answers -> (q.id::text);
    if v_raw is null or jsonb_typeof(v_raw) <> 'array' then
      v_raw := '[]'::jsonb;
    end if;

    select coalesce(array_agg(x order by x), '{}')
      into v_sel
      from jsonb_array_elements_text(v_raw) as x;

    v_ok := v_sel = (select array_agg(c order by c) from unnest(q.correct) as c);
    if v_ok then
      v_score := v_score + 1;
    end if;

    insert into public.attempt_answers (attempt_id, question_id, selected, is_correct)
    values (v_attempt, q.id, v_sel, v_ok);
  end loop;

  update public.attempts set score = v_score, total = v_total where id = v_attempt;
  return v_attempt;
end;
$$;

create or replace function public.get_review(p_attempt_id uuid)
returns table (
  question_id uuid,
  pos int,
  body text,
  options jsonb,
  topic text,
  explanation text,
  selected text[],
  correct text[],
  is_correct boolean
)
language sql
security definer
set search_path = public
stable
as $$
  select q.id, q.position, q.text, q.options, q.topic, q.explanation,
         aa.selected, k.correct, aa.is_correct
  from public.attempts a
  join public.attempt_answers aa on aa.attempt_id = a.id
  join public.questions q on q.id = aa.question_id
  join public.question_keys k on k.question_id = q.id
  where a.id = p_attempt_id and a.user_id = auth.uid()
  order by q.position;
$$;

create or replace function public.topic_accuracy()
returns table (topic text, correct bigint, total bigint)
language sql
stable
as $$
  select coalesce(q.topic, 'General') as topic,
         count(*) filter (where aa.is_correct) as correct,
         count(*) as total
  from public.attempt_answers aa
  join public.attempts a on a.id = aa.attempt_id
  join public.questions q on q.id = aa.question_id
  where a.user_id = auth.uid()
  group by 1
  order by 1;
$$;

revoke all on function public.submit_attempt(uuid, jsonb, timestamptz) from public, anon;
revoke all on function public.get_review(uuid) from public, anon;
revoke all on function public.topic_accuracy() from public, anon;
grant execute on function public.submit_attempt(uuid, jsonb, timestamptz) to authenticated;
grant execute on function public.get_review(uuid) to authenticated;
grant execute on function public.topic_accuracy() to authenticated;
