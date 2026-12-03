-- Académie de Versailles (zone C), calendriers officiels 2026-2027 et 2027-2028.
-- https://www.education.gouv.fr/calendrier-scolaire-toutes-les-dates-des-cours-et-des-vacances-100148
-- https://www.legifrance.gouv.fr/loda/id/JORFTEXT000054457294
-- Ajouter la date officielle de rentrée 2028 dès sa publication. D'ici là, l'été 2028 reste fermé.
CREATE OR REPLACE FUNCTION public.gatl_student_hours_at(p_now timestamp with time zone)
RETURNS jsonb
LANGUAGE sql
STABLE
SET search_path TO ''
AS $function$
with term_breaks (starts_at, resumes_on) as (
  values
    (timestamp '2026-10-16 18:00', date '2026-11-02'),
    (timestamp '2026-12-18 18:00', date '2027-01-04'),
    (timestamp '2027-02-05 18:00', date '2027-02-22'),
    (timestamp '2027-04-02 18:00', date '2027-04-19'),
    (timestamp '2027-07-02 18:00', date '2027-09-02'),
    (timestamp '2027-10-22 18:00', date '2027-11-08'),
    (timestamp '2027-12-17 18:00', date '2028-01-03'),
    (timestamp '2028-02-11 18:00', date '2028-02-28'),
    (timestamp '2028-04-14 18:00', date '2028-05-02'),
    (timestamp '2028-07-04 18:00', null::date)
), closures as (
  select tstzrange(
    starts_at at time zone 'Europe/Paris',
    (resumes_on + time '08:30') at time zone 'Europe/Paris',
    '[)'
  ) as period, resumes_on
  from term_breaks
), paris as (
  select (p_now at time zone 'Europe/Paris')::date as day
), status as (
  select p_now, day, exists (select 1 from closures where period @> p_now) as vacation,
         extract(isodow from day) <= 5
           and (p_now at time zone 'Europe/Paris')::time >= time '08:30'
           and (p_now at time zone 'Europe/Paris')::time < time '18:00' as regular_open
  from paris
), candidate_days as (
  select day + i as day from paris cross join generate_series(0, 7) as g(i)
  union
  select resumes_on + i from closures cross join generate_series(0, 7) as g(i)
  where resumes_on is not null and resumes_on >= (select day from paris)
), candidate_openings as (
  select (day + time '08:30') at time zone 'Europe/Paris' as opens_at
  from candidate_days where extract(isodow from day) <= 5
), next_opening as (
  select min(opens_at) as opens_at from candidate_openings
  where opens_at > p_now and not exists (select 1 from closures where period @> opens_at)
)
select jsonb_build_object(
  'open', regular_open and not vacation,
  'server_time', p_now,
  'next_change', case
    when regular_open and not vacation then (day + time '18:00') at time zone 'Europe/Paris'
    else coalesce(next_opening.opens_at, p_now + interval '2 minutes')
  end,
  'closure_reason', case when vacation then 'school_holiday' end,
  'reopens_at', case when vacation then next_opening.opens_at end
)
from status cross join next_opening;
$function$;
