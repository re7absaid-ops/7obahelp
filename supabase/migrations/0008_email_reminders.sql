-- Applied to the project via MCP. Adds the email-reminders preference and extends push_candidates
-- so users with email reminders on (default) are included, not only users with push subscriptions.
alter table public.profiles add column if not exists email_reminders boolean not null default true;
-- push_candidates(): "exists push_subscriptions OR profiles.email_reminders" in the steps CTE (see live function).
