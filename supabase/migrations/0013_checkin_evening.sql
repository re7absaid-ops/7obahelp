-- Phase 3: the evening review question is enqueued like the morning one.
create or replace function public.checkin_enqueue(p_now timestamptz default now()) returns int
language plpgsql security definer set search_path = '' as $$
declare n int;
begin
  update public.checkins set status = 'expired' where status = 'pending' and scheduled_for < p_now - interval '30 minutes';
  update public.checkins set status = 'expired' where status = 'sent' and sent_at < p_now - interval '24 hours';
  with due as (
    select s.user_id, 'morning'::text as kind,
           (((p_now at time zone public.safe_tz(p.timezone))::date + s.morning_time) at time zone public.safe_tz(p.timezone)) as sched
    from public.checkin_settings s join public.profiles p on p.id = s.user_id
    where s.enabled and s.morning_time is not null
    union all
    select s.user_id, 'evening'::text,
           (((p_now at time zone public.safe_tz(p.timezone))::date + s.evening_time) at time zone public.safe_tz(p.timezone))
    from public.checkin_settings s join public.profiles p on p.id = s.user_id
    where s.enabled and s.evening_time is not null
  ), ins as (
    insert into public.checkins (user_id, kind, scheduled_for, status)
    select d.user_id, d.kind, d.sched, 'pending' from due d
    where d.sched <= p_now and d.sched > p_now - interval '20 minutes'
      and not exists (select 1 from public.checkins c where c.user_id = d.user_id and c.kind = d.kind
                      and c.status in ('replied','confirmed') and c.replied_at >= d.sched - interval '12 hours')
    on conflict (user_id, kind, scheduled_for) do nothing
    returning 1
  )
  select count(*) into n from ins;
  return n;
end $$;
revoke all on function public.checkin_enqueue(timestamptz) from public, anon, authenticated;
grant execute on function public.checkin_enqueue(timestamptz) to service_role;
