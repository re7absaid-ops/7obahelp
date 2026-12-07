-- Master switch: when a person turns daily follow-up off, reminders for their "daily" goal tasks stop too.
-- Reminders for their other goals are not affected.
create or replace function public.push_claim(p_now timestamptz default now(), p_limit integer default 40)
returns table(log_id bigint, step_id uuid, user_id uuid, kind text, fire_at timestamptz, title text, goal_title text, due_at timestamptz, tz text, lang text, attempts integer)
language plpgsql security definer set search_path to ''
as $function$
begin
  return query
  with c as (
    select pc.* from public.push_candidates(p_now) pc
    where not exists (
      select 1
      from public.steps st
      join public.goals g on g.id = st.goal_id and g.category = 'daily'
      join public.checkin_settings cs on cs.user_id = pc.user_id and cs.enabled = false
      where st.id = pc.step_id
    )
    limit p_limit
  ),
  ins as (
    insert into public.notification_log as nl (step_id, user_id, kind, fire_at, status, attempts, claimed_at)
    select c.step_id, c.user_id, c.kind, c.fire_at, 'claimed', c.attempts + 1, p_now from c
    on conflict on constraint notification_log_uq do update
      set status = 'claimed', attempts = nl.attempts + 1, claimed_at = excluded.claimed_at
      where nl.status in ('retry','claimed') and nl.attempts < 3
    returning nl.id, nl.step_id, nl.kind, nl.fire_at, nl.attempts
  )
  select ins.id, c.step_id, c.user_id, c.kind, c.fire_at, c.title, c.goal_title, c.due_at, p.timezone, p.lang, ins.attempts
  from ins
  join c on c.step_id = ins.step_id and c.kind = ins.kind and c.fire_at = ins.fire_at
  left join public.profiles p on p.id = c.user_id;
end $function$;
revoke all on function public.push_claim(timestamptz, integer) from public, anon, authenticated;
grant execute on function public.push_claim(timestamptz, integer) to service_role;
