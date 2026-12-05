-- StudyQuest — esquema previsto para o Supabase (PostgreSQL)
-- Rode no SQL Editor do Supabase quando for conectar o banco.

create extension if not exists "pgcrypto";

create table public.profiles (
  id uuid primary key references auth.users (id) on delete cascade,
  name text not null,
  school_year text not null default '',
  daily_goal_minutes integer not null default 90 check (daily_goal_minutes between 10 and 720),
  xp integer not null default 0,
  level integer not null default 1,
  created_at timestamptz not null default now()
);

create table public.subjects (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users (id) on delete cascade,
  name text not null,
  color text not null,
  weekly_goal_hours numeric(4,1) not null default 0,
  created_at timestamptz not null default now(),
  unique (user_id, name)
);

create table public.study_sessions (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users (id) on delete cascade,
  subject_id uuid not null references public.subjects (id) on delete cascade,
  date date not null,
  duration_minutes integer not null check (duration_minutes between 1 and 720),
  notes text not null default '',
  xp_earned integer not null default 0,
  created_at timestamptz not null default now()
);

create table public.tasks (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users (id) on delete cascade,
  subject_id uuid references public.subjects (id) on delete set null,
  title text not null,
  type text not null check (type in ('tarefa', 'prova', 'trabalho')),
  due_date date not null,
  status text not null default 'pendente' check (status in ('pendente', 'concluida')),
  xp_reward integer not null default 25,
  created_at timestamptz not null default now()
);

create table public.achievements (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users (id) on delete cascade,
  code text not null,
  title text not null,
  description text not null,
  unlocked_at timestamptz not null default now(),
  unique (user_id, code)
);

create index on public.study_sessions (user_id, date);
create index on public.tasks (user_id, due_date);

-- Row Level Security: cada usuário só enxerga e altera os próprios dados.
alter table public.profiles enable row level security;
alter table public.subjects enable row level security;
alter table public.study_sessions enable row level security;
alter table public.tasks enable row level security;
alter table public.achievements enable row level security;

create policy "own profile" on public.profiles
  for all using (auth.uid() = id) with check (auth.uid() = id);
create policy "own subjects" on public.subjects
  for all using (auth.uid() = user_id) with check (auth.uid() = user_id);
create policy "own sessions" on public.study_sessions
  for all using (auth.uid() = user_id) with check (auth.uid() = user_id);
create policy "own tasks" on public.tasks
  for all using (auth.uid() = user_id) with check (auth.uid() = user_id);
create policy "own achievements" on public.achievements
  for all using (auth.uid() = user_id) with check (auth.uid() = user_id);
