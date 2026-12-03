create or replace function public.gatl_student_hours_at(p_now timestamptz)
returns jsonb language sql stable set search_path = '' as $$
  with paris as (
    select (p_now at time zone 'Europe/Paris')::date as day
  ), weekdays as (
    select day, extract(isodow from day)::int as weekday
    from paris
  ), bounds as (
    select weekday,
           (day + time '08:30') at time zone 'Europe/Paris' as opens,
           (day + time '18:00') at time zone 'Europe/Paris' as closes,
           (day + case when weekday >= 5 then 8 - weekday else 1 end + time '08:30')
             at time zone 'Europe/Paris' as next_opening
    from weekdays
  )
  select jsonb_build_object(
    'open', weekday <= 5 and p_now >= opens and p_now < closes,
    'server_time', p_now,
    'next_change', case
      when weekday <= 5 and p_now < opens then opens
      when weekday <= 5 and p_now < closes then closes
      else next_opening
    end
  ) from bounds
$$;
