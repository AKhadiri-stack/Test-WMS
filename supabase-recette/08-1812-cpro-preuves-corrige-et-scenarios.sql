-- RC8 · 18 décembre 2026 · gatl-dev UNIQUEMENT (bknuhbaitmtmtvkfeyxf).
-- gatl_t_cpro_preuves (onglet 🎯 Bilan CPro) :
--  1) la compétence d'une question est d'abord lue dans le corrigé (answer_key.<question>.competence), puis dans l'énoncé.
--     Sans cela, les codes CPro ajoutés aux corrigés le 18/12 (07-1812-corriges-et-cpro.sql) n'apparaissaient pas :
--     les énoncés CMD150 portent des codes de programme (AGO-P1, FDM-REL…).
--  2) les codes de l'exercice tiennent aussi compte des codes du corrigé (avant la recherche dans le texte).
--  3) nouvelle clé « scenarios » : missions regroupées par content.scenario (ex. CMD150), dans l'ordre de la chaîne,
--     avec les codes CPro de chaque mission. Le reste de la réponse est inchangé.
-- RETOUR ARRIÈRE : réappliquer la définition sauvegardée dans gatl_sync.fonctions_1812 (colonne def).

create schema if not exists gatl_sync;
create table if not exists gatl_sync.fonctions_1812 (nom text primary key, def text, sauve_le timestamptz default now());
revoke all on gatl_sync.fonctions_1812 from anon, authenticated;
insert into gatl_sync.fonctions_1812 (nom, def)
  values ('gatl_t_cpro_preuves', pg_get_functiondef('public.gatl_t_cpro_preuves(uuid, timestamptz)'::regprocedure))
on conflict (nom) do nothing;

CREATE OR REPLACE FUNCTION public.gatl_t_cpro_preuves(p_class uuid, p_depuis timestamp with time zone DEFAULT '2026-10-01 00:00:00+00'::timestamp with time zone)
 RETURNS jsonb
 LANGUAGE plpgsql
 STABLE SECURITY DEFINER
 SET search_path TO ''
AS $function$
begin
  perform public.cel__require_teacher();
  if not exists (select 1 from public.cel_classes c where c.id = p_class and c.teacher_id = auth.uid()) then
    raise exception 'CLASSE_INACCESSIBLE' using errcode = '42501';
  end if;
  return (
  with el as (select st.id, coalesce(nullif(btrim(st.display_name), ''), st.identifier) nom, st.identifier
                from public.cel_students st where st.class_id = p_class and st.active),
  att as (select distinct on (a.id, el.id) a.*, el.id sid
            from public.cel_attempts a
            join el on el.id = a.student_id or el.id in (select tm.student_id from public.cel_team_members tm where tm.team_id = a.team_id)
           where a.status = 'submitted' and coalesce(a.submitted_at, a.updated_at) >= p_depuis),
  mis as (select m.id, m.version, m.title,
                 coalesce(nullif(public.gatl__cpro_codes(m.content->'competences'), '{}'),
                          (select mp.codes from public.cel_cpro_map mp where mp.source = 'mission' and mp.ref = m.id),
                          (select nullif(coalesce(array_agg(distinct kv.value->>'competence'), '{}'), '{}')
                             from jsonb_each(case when jsonb_typeof(m.answer_key) = 'object' then m.answer_key else '{}'::jsonb end) kv
                            where jsonb_typeof(kv.value) = 'object' and kv.value->>'competence' ~ '^C[1-4](\.[0-9]+){1,2}$'),
                          (select coalesce(array_agg(distinct r[1]), '{}') from regexp_matches(m.content::text, '"(C[1-4](?:\.[0-9]+){1,2})"', 'g') r)) codes,
                 m.content, m.answer_key
            from public.cel_missions m where (m.id, m.version) in (select mission_id, mission_version from att)),
  mq as (select distinct on (z.id, z.version, z.qid) z.id, z.version, z.qid, z.comp
           from (select m.id, m.version, kv.key qid, kv.value->>'competence' comp, 1 o
                   from mis m, jsonb_each(case when jsonb_typeof(m.answer_key) = 'object' then m.answer_key else '{}'::jsonb end) kv
                  where jsonb_typeof(kv.value) = 'object'
                 union all
                 select m.id, m.version, q->>'id', q->>'competence', 2
                   from mis m, jsonb_path_query(m.content, 'strict $.**.questions[*]') q) z
          where z.comp ~ '^C[1-4](\.[0-9]+){1,2}$'
          order by z.id, z.version, z.qid, z.o),
  items as (select a.sid, a.id aid, a.mission_id, coalesce(a.submitted_at, a.updated_at) d, it.key qid,
                   coalesce((g.item_points->>it.key)::numeric, (it.value->>'score')::numeric) p, (it.value->>'max')::numeric mx
              from att a left join public.cel_grades g on g.attempt_id = a.id
              cross join lateral jsonb_each(coalesce(a.auto_detail->'items', '{}'::jsonb)) it
             where jsonb_typeof(it.value) = 'object' and (it.value->>'max')::numeric > 0
               and not (coalesce((it.value->>'manual')::boolean, false) and g.item_points is null)),
  p_items as (select i.sid e, c code, 'exercice' s, i.mission_id r, m.title t, sum(i.p) p, sum(i.mx) m, null::int n, max(i.d) d, i.aid
                from items i join att a on a.id = i.aid join mis m on m.id = a.mission_id and m.version = a.mission_version
                left join mq on mq.id = m.id and mq.version = m.version and mq.qid = i.qid
               cross join lateral unnest(case when mq.comp is not null then array[mq.comp] else m.codes end) c
               group by i.sid, c, i.mission_id, m.title, i.aid),
  p_notes as (select a.sid e, c code, 'exercice' s, a.mission_id r, m.title t, g.score p, g.max m, null::int n, coalesce(a.submitted_at, a.updated_at) d, a.id aid
                from att a join public.cel_grades g on g.attempt_id = a.id and g.max > 0
                join mis m on m.id = a.mission_id and m.version = a.mission_version cross join lateral unnest(m.codes) c
               where not exists (select 1 from items i where i.aid = a.id)),
  p_attente as (select a.sid e, c code, 'a_evaluer' s, a.mission_id r, m.title t, null::numeric p, null::numeric m, null::int n, coalesce(a.submitted_at, a.updated_at) d, a.id aid
                  from att a join mis m on m.id = a.mission_id and m.version = a.mission_version cross join lateral unnest(m.codes) c
                 where not exists (select 1 from items i where i.aid = a.id) and not exists (select 1 from public.cel_grades g where g.attempt_id = a.id and g.max > 0)),
  p_eval as (select a.sid e, ev.competence code, 'evaluation:' || ev.source s, a.mission_id r, m.title t, null::numeric p, null::numeric m, ev.level n, ev.at d, a.id aid
               from public.cel_evaluations ev join att a on a.id = ev.attempt_id
               left join mis m on m.id = a.mission_id and m.version = a.mission_version
              where not ev.superseded and ev.level between 1 and 4 and ev.competence ~ '^C[1-4](\.[0-9]+){1,2}$'),
  p_jeu as (select r.student_id e, c code, '3d' s, r.activity_id r, ga.title t, r.score p, coalesce(nullif(r.max_points, 0), ga.max_points) m, null::int n, r.submitted_at d, r.id aid
              from public.cel_game_runs r join el on el.id = r.student_id
              join public.cel_cpro_map mp on mp.source = 'jeu' and mp.ref = r.activity_id
              left join public.cel_game_activities ga on ga.id = r.activity_id
              cross join lateral unnest(mp.codes) c
             where r.status = 'submitted' and r.score is not null and coalesce(nullif(r.max_points, 0), ga.max_points) > 0 and r.submitted_at >= p_depuis),
  p_quiz as (select qa.student_id e, c code, 'quiz' s, qr.theme r, 'Quiz · ' || qr.theme t, count(*) filter (where qa.correct)::numeric p, count(*)::numeric m, null::int n, max(qa.answered_at) d, qr.id aid
               from public.cel_quiz_answers qa join el on el.id = qa.student_id
               join public.cel_quiz_rooms qr on qr.id = qa.room_id
               join public.cel_cpro_map mp on mp.source = 'quiz' and mp.ref = qr.theme
               cross join lateral unnest(mp.codes) c
              where qa.answered_at >= p_depuis group by qa.student_id, c, qr.theme, qr.id),
  p_imp as (select ci.student_id e, ci.code, ci.source s, ci.ref r, ci.titre t, ci.score p, ci.max m, null::int n, ci.at d, ci.id aid
              from public.cel_cpro_imports ci join el on el.id = ci.student_id where ci.at >= p_depuis),
  tout as (select * from p_items union all select * from p_notes union all select * from p_attente union all select * from p_eval
           union all select * from p_jeu union all select * from p_quiz union all select * from p_imp),
  sc as (select distinct on (m.id) m.content->>'scenario' scenario, m.id, m.title, coalesce((m.content->>'chain')::int, 99) chain,
                coalesce((select array_agg(distinct kv.value->>'competence' order by kv.value->>'competence')
                            from jsonb_each(case when jsonb_typeof(m.answer_key) = 'object' then m.answer_key else '{}'::jsonb end) kv
                           where jsonb_typeof(kv.value) = 'object' and kv.value->>'competence' ~ '^C[1-4](\.[0-9]+){1,2}$'), '{}') codes
           from public.cel_missions m
          where m.status = 'published' and coalesce(m.content->>'scenario', '') <> ''
          order by m.id, m.version desc)
  select jsonb_build_object(
    'depuis', p_depuis, 'genere', now(),
    'eleves', coalesce((select jsonb_agg(jsonb_build_object('id', id, 'nom', nom, 'identifiant', identifier) order by nom) from el), '[]'),
    'preuves', coalesce((select jsonb_agg(jsonb_build_object('e', e, 'c', code, 's', s, 'r', r, 't', t, 'p', round(p, 2), 'm', m, 'n', n, 'd', d, 'k', aid) order by d) from tout), '[]'),
    'correspondances', coalesce((select jsonb_agg(jsonb_build_object('source', source, 'ref', ref, 'codes', codes)) from public.cel_cpro_map), '[]'),
    'scenarios', coalesce((select jsonb_agg(jsonb_build_object('id', g.scenario, 'missions', g.missions) order by g.scenario)
                             from (select scenario, jsonb_agg(jsonb_build_object('id', id, 't', title, 'chain', chain, 'codes', codes) order by chain, id) missions
                                     from sc group by scenario) g), '[]')));
end $function$;
