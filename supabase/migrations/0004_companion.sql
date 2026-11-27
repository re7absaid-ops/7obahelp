-- 7oba — companion conversation history (per user, private)
create table public.companion_messages (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null default auth.uid() references auth.users(id) on delete cascade,
  role text not null check (role in ('user','assistant')),
  content text not null check (char_length(content) between 1 and 4000),
  created_at timestamptz not null default now()
);

create index companion_user_idx on public.companion_messages(user_id, created_at desc);

alter table public.companion_messages enable row level security;

create policy "companion: own rows" on public.companion_messages
  for all to authenticated using (user_id = auth.uid()) with check (user_id = auth.uid());
