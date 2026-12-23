-- RC9 lot 4 · Migration 15 · Un seul mécanisme de diffusion des corrections : cel_corrige_access (déjà en base, jamais mis en service).
-- 1. Durcissement : dans TOUS les modes, le corrigé n'est envoyé qu'à un élève dont la copie est définitivement remise
--    (avant : « ouvert » et « date » l'envoyaient aussi à un élève encore en train de composer).
-- 2. gatl_s_correction (vue détaillée : ta réponse, l'attendu, les points, l'explication, les aides) lit cel_corrige_access.
-- 3. gatl_t_corrections (liste professeur) affiche le mode réglé ; le réglage se fait avec cel_t_corrige_access_set.
-- 4. Retrait des doublons de la migration 14 (gatl_t_correction_set et la table correction_releases, vide).
-- Par défaut (aucun réglage) : mode « fermé », rien n'est visible. gatl-dev uniquement.
-- Retour arrière : retour-arriere/annuler-15-corrections.sql

create or replace function public.cel_corrige_get(p_token text, p_mission text)
 returns jsonb language plpgsql stable security definer set search_path to '' as $function$
declare
  learner public.cel_students;
  rule public.cel_corrige_access;
  submitted boolean;
  key jsonb;
begin
  learner := public.cel__student(p_token);
  select * into rule from public.cel_corrige_access a where a.class_id = learner.class_id and a.mission_id = p_mission;
  if not found or rule.mode = 'ferme' then return null; end if;
  -- RC9 : toujours après la remise définitive de SA copie (individuelle ou d'équipe), quel que soit le mode.
  submitted := exists (select 1 from public.cel_attempts t
                        where t.mission_id = p_mission and t.class_id = learner.class_id and t.status = 'submitted'
                          and (t.student_id = learner.id or exists (select 1 from public.cel_team_members m where m.team_id = t.team_id and m.student_id = learner.id)));
  if not submitted then return null; end if;
  if rule.mode = 'date' and statement_timestamp() < rule.opens_at then return null; end if;
  select m.answer_key into key from public.cel_missions m
   where m.id = p_mission and m.status = 'published' order by m.version desc limit 1;
  if key is null then return null; end if;
  return jsonb_build_object('mission_id', p_mission, 'answer_key', key, 'mode', rule.mode);
end
$function$;

create or replace function public.gatl_s_correction(p_token text, p_mission text)
returns jsonb language plpgsql security definer set search_path to '' as $$
declare s public.cel_students; t public.cel_attempts; m public.cel_missions; rule public.cel_corrige_access;
        st jsonb; q jsonb; k jsonb; a jsonb; items jsonb := '[]'::jsonb; i int := 0;
begin
  s := public.cel__student(p_token);
  select * into t from public.cel_attempts x
   where x.mission_id = p_mission and x.class_id = s.class_id and x.status = 'submitted'
     and (x.student_id = s.id or x.team_id in (select tm.team_id from public.cel_team_members tm where tm.student_id = s.id))
   order by x.submitted_at desc nulls last limit 1;
  if not found then raise exception 'COPIE_NON_REMISE' using errcode = 'P0001'; end if;
  select * into rule from public.cel_corrige_access r where r.class_id = s.class_id and r.mission_id = p_mission;
  if not found or rule.mode = 'ferme' or (rule.mode = 'date' and statement_timestamp() < rule.opens_at) then
    return jsonb_build_object('ok', true, 'visible', false, 'ouvre_le', case when rule.mode = 'date' then rule.opens_at end,
      'message', case when rule.mode = 'date' then 'La correction sera disponible à la date choisie par ton professeur.' else 'Ton professeur n’a pas encore ouvert la correction.' end);
  end if;
  select * into m from public.cel_missions x where x.id = p_mission and x.version = t.mission_version;
  if not found then select * into m from public.cel_missions x where x.id = p_mission order by x.version desc limit 1; end if;
  for st in select * from jsonb_array_elements(coalesce(m.content->'steps', '[]'::jsonb)) loop
    for q in select * from jsonb_array_elements(coalesce(st->'questions', '[]'::jsonb)) loop
      k := m.answer_key -> (q->>'id'); a := t.answers -> (q->>'id');
      if k is null then continue; end if;
      items := items || jsonb_build_object(
        'etape', i, 'titre_etape', st->>'title', 'id', q->>'id', 'question', q->>'label', 'type', q->>'type', 'options', q->'options', 'rows', q->'rows',
        'ta_reponse', a,
        'attendu', case when k ? 'values' and coalesce(k->>'type','choice') = 'choice' then k->'values'
                        when k ? 'value' then k->'value' when k ? 'values' then k->'values' when k ? 'cells' then k->'cells'
                        when k ? 'criteria' then k->'criteria' else null end,
        'manuelle', coalesce((k->>'manual')::boolean, false),
        'points', public.cel__score_item(k, a), 'max', coalesce((k->>'points')::numeric, 1),
        'explication', k->>'explication');
    end loop;
    i := i + 1;
  end loop;
  return jsonb_build_object('ok', true, 'visible', true, 'mission', m.id, 'titre', m.title, 'mode', rule.mode,
    'remise_le', t.submitted_at, 'aides', coalesce(m.content->'hints', '[]'::jsonb), 'questions', items);
end $$;

create or replace function public.gatl_t_corrections(p_class uuid)
returns jsonb language plpgsql security definer set search_path to '' as $$
declare r jsonb;
begin
  perform public.gatl__own_class(p_class);
  with ids as (
    select a.mission_id id from public.cel_assignments a where a.class_id = p_class
    union select g.mission_id from gatl_platform.assignments g where g.class_id = p_class and g.enabled
    union select t.mission_id from public.cel_attempts t where t.class_id = p_class and t.status = 'submitted'
    union select c.mission_id from public.cel_corrige_access c where c.class_id = p_class)
  select coalesce(jsonb_agg(jsonb_build_object(
      'mission', ids.id, 'titre', (select m.title from public.cel_missions m where m.id = ids.id order by m.version desc limit 1),
      'dst', ids.id like 'DST-%', 'mode', coalesce(c.mode, 'ferme'), 'ouvre_le', c.opens_at, 'modifie_le', c.updated_at,
      'remises', (select count(*) from public.cel_attempts t where t.mission_id = ids.id and t.class_id = p_class and t.status = 'submitted'),
      'en_cours', (select count(*) from public.cel_attempts t where t.mission_id = ids.id and t.class_id = p_class and t.status <> 'submitted'))
      order by ids.id), '[]'::jsonb) into r
  from ids left join public.cel_corrige_access c on c.class_id = p_class and c.mission_id = ids.id
  where exists (select 1 from public.cel_missions m where m.id = ids.id and m.status = 'published');
  return r;
end $$;
revoke all on function public.gatl_t_corrections(uuid) from public, anon;
grant execute on function public.gatl_t_corrections(uuid) to authenticated;

drop function if exists public.gatl_t_correction_set(uuid, text, boolean);
drop table if exists gatl_platform.correction_releases;
