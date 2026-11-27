-- 7oba — Milestone 3: profiles, goals, steps (+ row level security)
-- Run in Supabase: SQL Editor > New query > paste > Run

create table public.profiles (
  id uuid primary key references auth.users(id) on delete cascade,
  full_name text,
  lang text not null default 'ar' check (lang in ('ar','en')),
  created_at timestamptz not null default now()
);

create table public.goals (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null default auth.uid() references auth.users(id) on delete cascade,
  title text not null check (char_length(title) between 1 and 200),
  note text check (note is null or char_length(note) <= 1000),
  status text not null default 'moving' check (status in ('moving','paused','ready_to_restart')),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create table public.steps (
  id uuid primary key default gen_random_uuid(),
  goal_id uuid not null references public.goals(id) on delete cascade,
  user_id uuid not null default auth.uid() references auth.users(id) on delete cascade,
  title text not null check (char_length(title) between 1 and 200),
  done boolean not null default false,
  position integer not null default 0,
  created_at timestamptz not null default now()
);

create index goals_user_idx on public.goals(user_id, created_at desc);
create index steps_goal_idx on public.steps(goal_id, position);

-- keep goals.updated_at fresh
create or replace function public.touch_updated_at() returns trigger
language plpgsql as $$
begin new.updated_at = now(); return new; end $$;

create trigger goals_touch before update on public.goals
for each row execute function public.touch_updated_at();

-- create a profile row for every new auth user
create or replace function public.handle_new_user() returns trigger
language plpgsql security definer set search_path = '' as $$
begin
  insert into public.profiles (id, full_name)
  values (new.id, new.raw_user_meta_data ->> 'full_name');
  return new;
end $$;

create trigger on_auth_user_created after insert on auth.users
for each row execute function public.handle_new_user();

-- Row level security: every user sees and changes only their own rows
alter table public.profiles enable row level security;
alter table public.goals    enable row level security;
alter table public.steps    enable row level security;

create policy "profiles: own row" on public.profiles
  for all to authenticated using (id = auth.uid()) with check (id = auth.uid());

create policy "goals: own rows" on public.goals
  for all to authenticated using (user_id = auth.uid()) with check (user_id = auth.uid());

create policy "steps: own rows" on public.steps
  for all to authenticated
  using (user_id = auth.uid())
  with check (
    user_id = auth.uid()
    and exists (select 1 from public.goals g where g.id = goal_id and g.user_id = auth.uid())
  );
