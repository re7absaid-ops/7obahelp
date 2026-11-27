-- 7oba — reminders: optional due time and lead time on each step
alter table public.steps
  add column due_at timestamptz,
  add column remind_before_min integer not null default 10
    check (remind_before_min in (0, 10, 60, 1440));

create index steps_due_idx on public.steps(user_id, due_at) where due_at is not null and done = false;
