-- Daily check-in scheduler (phase 2): enqueue the morning question per user time zone, claim atomically,
-- push-dispatch sends it. Service-role only.
create or replace function public.safe_tz(t text) returns text language plpgsql stable set search_path = '' as $$
begin
  perform now() at time zone coalesce(t, 'Asia/Riyadh');
  return coalesce(t, 'Asia/Riyadh');
exception when others then
  return 'Asia/Riyadh';
end $$;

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

create or replace function public.checkin_claim(p_now timestamptz default now(), p_limit int default 40)
returns table(id uuid, user_id uuid, kind text, lang text)
language sql security definer set search_path = '' as $$
  with c as (
    select ck.id from public.checkins ck
    where ck.status = 'pending' and ck.scheduled_for <= p_now and ck.scheduled_for > p_now - interval '30 minutes'
    order by ck.scheduled_for limit p_limit for update skip locked
  )
  update public.checkins k set status = 'sent', sent_at = p_now from c where k.id = c.id
  returning k.id, k.user_id, k.kind, (select pr.lang from public.profiles pr where pr.id = k.user_id);
$$;

revoke all on function public.safe_tz(text) from public, anon, authenticated;
revoke all on function public.checkin_enqueue(timestamptz) from public, anon, authenticated;
revoke all on function public.checkin_claim(timestamptz, int) from public, anon, authenticated;
grant execute on function public.safe_tz(text) to service_role;
grant execute on function public.checkin_enqueue(timestamptz) to service_role;
grant execute on function public.checkin_claim(timestamptz, int) to service_role;
