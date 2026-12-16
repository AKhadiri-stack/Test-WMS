-- Retour arrière du 16/12 (gatl-dev) : remet cel_submit_attempt et cel_game_submit à l'identique d'avant et retire le classement.
-- Les notes rendues entre-temps gardent leur valeur adoucie ; la note brute est dans auto_detail->'brut' / detail->'brut'.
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
  res := res || jsonb_build_object('cpro_auto', cpro);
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
  res := public.cel__game_score(r.activity_id, r.scenario, p_metrics, p_answers);
  update public.cel_game_runs set status = 'submitted', metrics = p_metrics, answers = p_answers, score = (res->>'score')::numeric, max_points = (res->>'max')::numeric,
         detail = res, submitted_at = now(), paused_s = greatest(paused_s, least(coalesce(p_paused_s, 0), 86400)),
         duration_s = greatest(0, extract(epoch from now() - started_at) - greatest(paused_s, least(coalesce(p_paused_s, 0), 86400)))
   where id = r.id;
  return res || jsonb_build_object('progress', public.cel__game_summary(s.id));
end $function$;
drop function if exists public.gatl_student_leaderboard(text, text);
drop function if exists public.gatl_t_leaderboard(uuid, text);
drop function if exists public.gatl__classement(uuid, timestamptz);
drop function if exists public.gatl__debut(text);
drop function if exists public.gatl__adoucir(jsonb);
