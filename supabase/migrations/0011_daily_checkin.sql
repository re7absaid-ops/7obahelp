-- Daily check-in agent (phase 1). Approved tasks are saved as steps under the user's "daily" goal,
-- so the existing reminder pipeline (push, email, snooze) works for them unchanged.
create table if not exists public.checkin_settings (
  user_id uuid primary key references auth.users on delete cascade default auth.uid(),
  morning_time time,
  evening_time time,
  remind_before_min int not null default 15 check (remind_before_min between 0 and 1440),
  enabled boolean not null default true,
  updated_at timestamptz not null default now()
);
create table if not exists public.checkins (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users on delete cascade default auth.uid(),
  kind text not null check (kind in ('morning','evening')),
  scheduled_for timestamptz not null default now(),
  status text not null default 'pending' check (status in ('pending','sent','replied','confirmed','expired')),
  user_reply text,
  drafted_tasks jsonb,
  sent_at timestamptz, replied_at timestamptz,
  unique (user_id, kind, scheduled_for)
);
create index if not exists checkins_pending_idx on public.checkins (scheduled_for) where status = 'pending';
alter table public.checkin_settings enable row level security;
alter table public.checkins enable row level security;
create policy "checkin_settings: own rows" on public.checkin_settings for all to authenticated
  using (user_id = (select auth.uid())) with check (user_id = (select auth.uid()));
create policy "checkins: own rows" on public.checkins for all to authenticated
  using (user_id = (select auth.uid())) with check (user_id = (select auth.uid()));
