-- Recette RC8 · 16/12 · gatl-dev UNIQUEMENT
-- 1) Notation adoucie : note = max × (réussite)^0,7, arrondie au demi-point. La note brute reste dans le détail ("brut").
--    Seules les NOUVELLES remises sont concernées : aucune note existante n'est modifiée.
-- 2) Classement live + jetons, calculés à la lecture (aucune table, aucun déclencheur, aucune écriture).

create or replace function public.gatl__adoucir(p_res jsonb) returns jsonb
language sql immutable set search_path to '' as $$
  select case
    when p_res is null or coalesce((p_res->>'max')::numeric, 0) <= 0 or (p_res->>'score') is null then p_res
    else p_res || jsonb_build_object(
      'brut', (p_res->>'score')::numeric,
      'score', least((p_res->>'max')::numeric, round((p_res->>'max')::numeric * power(greatest(0, (p_res->>'score')::numeric) / (p_res->>'max')::numeric, 0.7) * 2) / 2),
      'courbe', 'adoucie (réussite^0,7)')
  end
$$;

-- Remise d'un dossier : identique à l'original, la note automatique passe par gatl__adoucir (la proposition CPro reste calculée sur le brut).
CREATE OR REPLACE FUNCTION public.cel_submit_attempt(p_token text, p_attempt uuid)
 RETURNS jsonb LANGUAGE plpgsql SECURITY DEFINER SET search_path TO 'public'
AS $function$
declare s public.cel_students; t public.cel_attempts; m public.cel_missions; res jsonb; c text; cv jsonb; show boolean; cpro jsonb;
begin
  s := public.cel__student(p_token);
  select * into t from public.cel_attempts where id = p_attempt for update;
  if not found or (t.student_id is distinct from s.id and
     not exists (select 1 from public.cel_team_members where team_id = t.team_id and student_id = s.id)) then
    raise exception 'COPIE_INTROUVABLE' using errcode = '42501';
  end if;
  if t.status = 'submitted' then
    return jsonb_build_object('status', 'submitted', 'submitted_at', t.submitted_at, 'already', true);
  end if;
  select * into m from public.cel_missions where id = t.mission_id and version = t.mission_version;
  res := public.cel__autoscore(m.answer_key, t.answers);
  cpro := public.cel__cpro_auto(m.content, m.answer_key, res);
  res := public.gatl__adoucir(res) || jsonb_build_object('cpro_auto', cpro);
  update public.cel_attempts set status = 'submitted', submitted_at = now(), updated_at = now(),
         auto_score = (res->>'score')::numeric, auto_max = (res->>'max')::numeric, auto_detail = res
   where id = t.id returning * into t;
  insert into public.cel_attempt_snapshots(attempt_id, rev, answers, current_step, saved_by, reason)
       values (t.id, t.rev, t.answers, t.current_step, s.id, 'remise');
  update public.cel_evaluations set superseded = true where attempt_id = t.id and source = 'auto';
  for c, cv in select * from jsonb_each(cpro) loop
    continue when not coalesce((cv->>'suffisant')::boolean, false);
    insert into public.cel_evaluations(attempt_id, competence, level, source, comment)
         values (t.id, c, (cv->>'niveau')::smallint, 'auto',
                 format('Proposition automatique : %s/%s points sur %s question(s) objectivable(s) — à valider par le professeur',
                        cv->>'score', cv->>'max', cv->>'items'));
  end loop;
  show := coalesce((m.content->>'showAutoScore')::boolean, false);
  return jsonb_build_object('status', t.status, 'submitted_at', t.submitted_at,
    'auto', case when show then jsonb_build_object('score', t.auto_score, 'max', t.auto_max) end);
end $function$;

-- Remise d'un parcours 3D : identique à l'original, la note passe par gatl__adoucir.
CREATE OR REPLACE FUNCTION public.cel_game_submit(p_token text, p_run uuid, p_metrics jsonb, p_answers jsonb, p_paused_s numeric DEFAULT 0)
 RETURNS jsonb LANGUAGE plpgsql SECURITY DEFINER SET search_path TO 'public', 'extensions'
AS $function$
declare s public.cel_students; r public.cel_game_runs; res jsonb; summ jsonb;
begin
  s := public.cel__student(p_token);
  select * into r from public.cel_game_runs where id = p_run and student_id = s.id for update;
  if not found then raise exception 'ESSAI_INTROUVABLE'; end if;
  if r.status = 'submitted' then
    return jsonb_build_object('already', true, 'score', r.score, 'max', r.max_points, 'items', r.detail->'items', 'progress', public.cel__game_summary(s.id));
  end if;
  if r.status <> 'started' then raise exception 'ESSAI_CLOS'; end if;
  if octet_length(coalesce(p_metrics, '{}')::text) > 20000 or octet_length(coalesce(p_answers, '{}')::text) > 20000 then raise exception 'REMISE_TROP_LONGUE'; end if;
  summ := public.cel__game_summary(s.id);
  if not exists (select 1 from jsonb_array_elements(summ->'activities') x where x->>'id' = r.activity_id and (x->>'unlocked')::boolean) then raise exception 'ACTIVITE_VERROUILLEE'; end if;
  res := public.gatl__adoucir(public.cel__game_score(r.activity_id, r.scenario, p_metrics, p_answers));
  update public.cel_game_runs set status = 'submitted', metrics = p_metrics, answers = p_answers, score = (res->>'score')::numeric, max_points = (res->>'max')::numeric,
         detail = res, submitted_at = now(), paused_s = greatest(paused_s, least(coalesce(p_paused_s, 0), 86400)),
         duration_s = greatest(0, extract(epoch from now() - started_at) - greatest(paused_s, least(coalesce(p_paused_s, 0), 86400)))
   where id = r.id;
  return res || jsonb_build_object('progress', public.cel__game_summary(s.id));
end $function$;

-- ---------------------------------------------------------------- classement live
-- Résultats rendus d'une classe depuis p_from : dossiers (note du professeur si elle existe, sinon note automatique)
-- et parcours 3D. Une ligne par élève et par activité : sa meilleure note sur 20.
create or replace function public.gatl__classement(p_class uuid, p_from timestamptz)
returns table(student_id uuid, nom text, jetons int, moyenne numeric, rendus int, rang int)
language sql stable security definer set search_path to '' as $$
  with brut as (
    select coalesce(a.student_id, tm.student_id) sid, a.mission_id act, a.submitted_at as at_,
           case when g.max > 0 then 20 * g.score / g.max when a.auto_max > 0 then 20 * a.auto_score / a.auto_max end n20
      from public.cel_attempts a
      left join public.cel_team_members tm on a.student_id is null and tm.team_id = a.team_id
      left join public.cel_grades g on g.attempt_id = a.id
     where a.class_id = p_class and a.status = 'submitted' and a.submitted_at >= p_from
    union all
    select r.student_id, 'JEU3D-' || r.activity_id, r.submitted_at, case when r.max_points > 0 then 20 * r.score / r.max_points end
      from public.cel_game_runs r
     where r.class_id = p_class and r.status = 'submitted' and r.submitted_at >= p_from
  ), best as (
    select distinct on (sid, act) sid, act, n20, at_ from brut where sid is not null and n20 is not null order by sid, act, n20 desc, at_
  ), ranked as (
    select b.*, rank() over (partition by act order by n20 desc, at_) rk from best b
  ), par_eleve as (
    select sid, sum(case rk when 1 then 3 when 2 then 2 when 3 then 1 else 0 end + case when n20 >= 14 then 1 else 0 end)::int jetons,
           round(avg(n20), 1) moyenne, count(*)::int rendus
      from ranked group by sid
  )
  select s.id, coalesce(nullif(split_part(btrim(s.display_name), ' ', 1), ''), s.identifier)
           || coalesce(' ' || left(nullif(split_part(btrim(s.display_name), ' ', 2), ''), 1) || '.', ''),
         p.jetons, p.moyenne, p.rendus,
         (rank() over (order by p.jetons desc, p.moyenne desc))::int
    from par_eleve p join public.cel_students s on s.id = p.sid and s.class_id = p_class
$$;

create or replace function public.gatl__debut(p_periode text) returns timestamptz
language sql stable set search_path to '' as $$
  select case p_periode
    when 'jour' then date_trunc('day', now() at time zone 'Europe/Paris') at time zone 'Europe/Paris'
    when 'tout' then '-infinity'::timestamptz
    else date_trunc('week', now() at time zone 'Europe/Paris') at time zone 'Europe/Paris' end
$$;

-- Élève : les 5 premiers de sa classe + sa propre place (jamais la liste complète).
create or replace function public.gatl_student_leaderboard(p_token text, p_periode text default 'semaine')
returns jsonb language plpgsql stable security definer set search_path to '' as $$
declare s public.cel_students; per text := case when p_periode in ('jour','semaine','tout') then p_periode else 'semaine' end; res jsonb;
begin
  s := public.cel__student(p_token);
  with c as (select * from public.gatl__classement(s.class_id, public.gatl__debut(per)))
  select jsonb_build_object('periode', per, 'mis_a_jour', now(), 'participants', (select count(*) from c),
    'top', coalesce((select jsonb_agg(jsonb_build_object('rang', rang, 'nom', nom, 'jetons', jetons, 'moyenne', moyenne, 'rendus', rendus, 'moi', student_id = s.id) order by rang, nom) from c where rang <= 5), '[]'::jsonb),
    'moi', (select jsonb_build_object('rang', rang, 'jetons', jetons, 'moyenne', moyenne, 'rendus', rendus) from c where student_id = s.id),
    'jetons_total', (select jetons from public.gatl__classement(s.class_id, '-infinity') x where x.student_id = s.id))
  into res;
  return res;
end $$;

-- Professeur : classement complet d'une de ses classes.
create or replace function public.gatl_t_leaderboard(p_class uuid, p_periode text default 'semaine')
returns jsonb language plpgsql stable security definer set search_path to '' as $$
declare per text := case when p_periode in ('jour','semaine','tout') then p_periode else 'semaine' end;
begin
  perform public.cel__require_teacher();
  if not exists (select 1 from public.cel_classes c where c.id = p_class and c.teacher_id = auth.uid()) then raise exception 'CLASSE_INACCESSIBLE'; end if;
  return jsonb_build_object('periode', per, 'mis_a_jour', now(),
    'liste', coalesce((select jsonb_agg(jsonb_build_object('rang', rang, 'nom', nom, 'jetons', jetons, 'moyenne', moyenne, 'rendus', rendus) order by rang, nom)
                         from public.gatl__classement(p_class, public.gatl__debut(per))), '[]'::jsonb));
end $$;

revoke all on function public.gatl__adoucir(jsonb), public.gatl__classement(uuid, timestamptz), public.gatl__debut(text) from public, anon, authenticated;
revoke all on function public.gatl_student_leaderboard(text, text), public.gatl_t_leaderboard(uuid, text) from public;
grant execute on function public.gatl_student_leaderboard(text, text) to anon, authenticated;
grant execute on function public.gatl_t_leaderboard(uuid, text) to authenticated;
