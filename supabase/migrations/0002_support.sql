-- 7oba — support messages (contact the developer / support team)
create table public.support_messages (
  id uuid primary key default gen_random_uuid(),
  user_id uuid default auth.uid() references auth.users(id) on delete set null,
  email text check (email is null or char_length(email) <= 320),
  message text not null check (char_length(message) between 1 and 2000),
  lang text not null default 'ar' check (lang in ('ar','en')),
  created_at timestamptz not null default now()
);

alter table public.support_messages enable row level security;

-- anyone (signed in or not) may send a message; nobody can read them through the API
create policy "support: anyone can insert" on public.support_messages
  for insert to anon, authenticated
  with check (char_length(message) between 1 and 2000);

grant insert on public.support_messages to anon, authenticated;
