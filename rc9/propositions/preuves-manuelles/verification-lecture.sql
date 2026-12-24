with proposition as (select * from (
  with el as (select st.id, coalesce(nullif(btrim(st.display_name), ''), st.identifier) nom, st.identifier
                from public.cel_students st where st.class_id = (select id from public.cel_classes where code='2GATL-DEV') and st.active),
  att as (select distinct on (a.id, el.id) a.*, el.id sid
            from public.cel_attempts a
            join el on el.id = a.student_id or el.id in (select tm.student_id from public.cel_team_members tm where tm.team_id = a.team_id)
           where a.status = 'submitted' and coalesce(a.submitted_at, a.updated_at) >= '2026-09-01T00:00:00+02:00'::timestamptz),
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
               and (not coalesce((it.value->>'manual')::boolean, false) or coalesce(jsonb_typeof(g.item_points->it.key) = 'number', false))),
  pending_manual as (
    select a.id aid, it.key qid from att a
      left join public.cel_grades g on g.attempt_id=a.id
      cross join lateral jsonb_each(coalesce(a.auto_detail->'items','{}'::jsonb)) it
     where jsonb_typeof(it.value)='object' and coalesce((it.value->>'manual')::boolean,false)
       and coalesce((it.value->>'max')::numeric,0)>0
       and not coalesce(jsonb_typeof(g.item_points->it.key)='number',false)
    union
    select a.id aid, k.key qid from att a
      join mis m on m.id=a.mission_id and m.version=a.mission_version
      left join public.cel_grades g on g.attempt_id=a.id
      cross join lateral jsonb_each(case when jsonb_typeof(m.answer_key)='object' then m.answer_key else '{}'::jsonb end) k
     where jsonb_typeof(k.value)='object' and coalesce((k.value->>'manual')::boolean,false)
       and coalesce((k.value->>'points')::numeric,0)>0
       and ((case when jsonb_typeof(a.auto_detail->'items')='object' then a.auto_detail->'items' else '{}'::jsonb end) ? k.key
            or (not coalesce(m.content @> '{"bank":true}'::jsonb,false)
                and (case when jsonb_typeof(a.auto_detail->'items')='object' then a.auto_detail->'items' else '{}'::jsonb end)='{}'::jsonb))
       and not coalesce(jsonb_typeof(g.item_points->k.key)='number',false)
  ),
  pending_indeterminate as (
    -- Sans détail d'une banque, impossible de savoir quelles questions ont été tirées.
    -- Bloque le repli sur la note globale, sans attribuer une question non identifiée.
    select distinct a.id aid from att a join mis m on m.id=a.mission_id and m.version=a.mission_version
      cross join lateral jsonb_each(case when jsonb_typeof(m.answer_key)='object' then m.answer_key else '{}'::jsonb end) k
     where coalesce(m.content @> '{"bank":true}'::jsonb,false)
       and (case when jsonb_typeof(a.auto_detail->'items')='object' then a.auto_detail->'items' else '{}'::jsonb end)='{}'::jsonb
       and jsonb_typeof(k.value)='object' and coalesce((k.value->>'manual')::boolean,false)
       and coalesce((k.value->>'points')::numeric,0)>0
  ),
  p_items as (select i.sid e, c code, 'exercice' s, i.mission_id r, m.title t, sum(i.p) p, sum(i.mx) m, null::int n, max(i.d) d, i.aid
                from items i join att a on a.id = i.aid join mis m on m.id = a.mission_id and m.version = a.mission_version
                left join mq on mq.id = m.id and mq.version = m.version and mq.qid = i.qid
               cross join lateral unnest(case when mq.comp is not null then array[mq.comp] else m.codes end) c
               group by i.sid, c, i.mission_id, m.title, i.aid),
  p_notes as (select a.sid e, c code, 'exercice' s, a.mission_id r, m.title t, g.score p, g.max m, null::int n, coalesce(a.submitted_at, a.updated_at) d, a.id aid
                from att a join public.cel_grades g on g.attempt_id = a.id and g.max > 0
                join mis m on m.id = a.mission_id and m.version = a.mission_version cross join lateral unnest(m.codes) c
               where not exists (select 1 from items i where i.aid = a.id) and not exists (select 1 from pending_manual pm where pm.aid=a.id) and not exists (select 1 from pending_indeterminate pi where pi.aid=a.id)),
  p_attente as (select a.sid e, c code, 'a_evaluer' s, a.mission_id r, m.title t, null::numeric p, null::numeric m, null::int n, coalesce(a.submitted_at, a.updated_at) d, a.id aid
                  from att a join mis m on m.id = a.mission_id and m.version = a.mission_version cross join lateral unnest(m.codes) c
                 where not exists (select 1 from items i where i.aid = a.id)
                   and (not exists (select 1 from public.cel_grades g where g.attempt_id = a.id and g.max > 0)
                        or exists (select 1 from pending_manual pm where pm.aid=a.id)
                        or exists (select 1 from pending_indeterminate pi where pi.aid=a.id))
                union
                select a.sid e, mq.comp code, 'a_evaluer' s, a.mission_id r, m.title t,
                       null::numeric p, null::numeric m, null::int n,
                       coalesce(a.submitted_at,a.updated_at) d, a.id aid
                  from att a join mis m on m.id=a.mission_id and m.version=a.mission_version
                  join pending_manual pm on pm.aid=a.id
                  join mq on mq.id=m.id and mq.version=m.version and mq.qid=pm.qid),
  p_eval as (select a.sid e, ev.competence code, 'evaluation:' || case when ev.source = 'teacher' then 'prof' else ev.source end s, a.mission_id r, m.title t, null::numeric p, null::numeric m, ev.level n, ev.at d, a.id aid
               from public.cel_evaluations ev join att a on a.id = ev.attempt_id
               left join mis m on m.id = a.mission_id and m.version = a.mission_version
              where not ev.superseded and ev.level between 1 and 4 and ev.competence ~ '^C[1-4](\.[0-9]+){1,2}$'),
  -- RC9 : évaluations saisies sans copie en ligne (copies papier, devoirs sur table, saisie directe)
  p_eval_libre as (select ev.student_id e, ev.competence code, 'evaluation:' || case when ev.source = 'teacher' then 'prof' else ev.source end s,
                          ev.activity_id r, coalesce((select x.title from public.cel_missions x where x.id = ev.activity_id order by x.version desc limit 1), ev.activity_id) t,
                          null::numeric p, null::numeric m, ev.level n, ev.at d, null::uuid aid
                     from public.cel_evaluations ev join el on el.id = ev.student_id
                    where ev.attempt_id is null and ev.class_id = (select id from public.cel_classes where code='2GATL-DEV') and not ev.superseded and ev.at >= '2026-09-01T00:00:00+02:00'::timestamptz
                      and ev.level between 1 and 4 and ev.competence ~ '^C[1-4](\.[0-9]+){1,2}$'),
  p_mod as (select mr.student_id e, c code, 'module' s, mr.module r, coalesce(public.gatl__modules_entrainement()->>mr.module, mr.module) t,
                    mr.score p, mr.max_points m, null::int n, mr.submitted_at d, null::uuid aid
               from gatl_platform.module_runs mr join el on el.id = mr.student_id
               join public.cel_cpro_map mp on mp.source = 'module' and mp.ref = mr.module cross join lateral unnest(mp.codes) c
              where mr.submitted_at >= '2026-09-01T00:00:00+02:00'::timestamptz and c ~ '^C[1-4](\.[0-9]+){1,2}$'),
  p_jeu as (select r.student_id e, c code, '3d' s, r.activity_id r, ga.title t, r.score p, coalesce(nullif(r.max_points, 0), ga.max_points) m, null::int n, r.submitted_at d, r.id aid
              from public.cel_game_runs r join el on el.id = r.student_id
              join public.cel_cpro_map mp on mp.source = 'jeu' and mp.ref = r.activity_id
              left join public.cel_game_activities ga on ga.id = r.activity_id
              cross join lateral unnest(mp.codes) c
             where r.status = 'submitted' and r.score is not null and coalesce(nullif(r.max_points, 0), ga.max_points) > 0 and r.submitted_at >= '2026-09-01T00:00:00+02:00'::timestamptz),
  p_quiz as (select qa.student_id e, c code, 'quiz' s, qr.theme r, 'Quiz · ' || qr.theme t, count(*) filter (where qa.correct)::numeric p, count(*)::numeric m, null::int n, max(qa.answered_at) d, qr.id aid
               from public.cel_quiz_answers qa join el on el.id = qa.student_id
               join public.cel_quiz_rooms qr on qr.id = qa.room_id
               join public.cel_cpro_map mp on mp.source = 'quiz' and mp.ref = qr.theme
               cross join lateral unnest(mp.codes) c
              where qa.answered_at >= '2026-09-01T00:00:00+02:00'::timestamptz group by qa.student_id, c, qr.theme, qr.id),
  p_imp as (select ci.student_id e, ci.code, ci.source s, ci.ref r, ci.titre t, ci.score p, ci.max m, null::int n, ci.at d, ci.id aid
              from public.cel_cpro_imports ci join el on el.id = ci.student_id where ci.at >= '2026-09-01T00:00:00+02:00'::timestamptz),
  tout as (select * from p_items union all select * from p_notes union all select * from p_attente union all select * from p_eval union all select * from p_eval_libre union all select * from p_mod
           union all select * from p_jeu union all select * from p_quiz union all select * from p_imp),
  sc as (select distinct on (m.id) m.content->>'scenario' scenario, m.id, m.title, coalesce((m.content->>'chain')::int, 99) chain,
                coalesce((select array_agg(distinct kv.value->>'competence' order by kv.value->>'competence')
                            from jsonb_each(case when jsonb_typeof(m.answer_key) = 'object' then m.answer_key else '{}'::jsonb end) kv
                           where jsonb_typeof(kv.value) = 'object' and kv.value->>'competence' ~ '^C[1-4](\.[0-9]+){1,2}$'), '{}') codes
           from public.cel_missions m
          where m.status = 'published' and coalesce(m.content->>'scenario', '') <> ''
          order by m.id, m.version desc)
  select jsonb_build_object(
    'depuis', '2026-09-01T00:00:00+02:00'::timestamptz, 'genere', now(),
    'eleves', coalesce((select jsonb_agg(jsonb_build_object('id', id, 'nom', nom, 'identifiant', identifier) order by nom) from el), '[]'),
    'preuves', coalesce((select jsonb_agg(jsonb_build_object('e', e, 'c', code, 's', s, 'r', r, 't', t, 'p', round(p, 2), 'm', m, 'n', n, 'd', d, 'k', aid) order by d) from tout), '[]'),
    'correspondances', coalesce((select jsonb_agg(jsonb_build_object('source', source, 'ref', ref, 'codes', codes)) from public.cel_cpro_map), '[]'),
    'scenarios', coalesce((select jsonb_agg(jsonb_build_object('id', g.scenario, 'missions', g.missions) order by g.scenario)
                             from (select scenario, jsonb_agg(jsonb_build_object('id', id, 't', title, 'chain', chain, 'codes', codes) order by chain, id) missions
                                     from sc group by scenario) g), '[]'))
) as resultat(payload))
select v->>'r' as mission, v->>'c' as competence, v->>'s' as type,
       v->>'p' as points, v->>'m' as maximum, count(*) as nombre
  from proposition cross join lateral jsonb_array_elements(payload->'preuves') v
 where v->>'r'='CMD150-09' and v->>'c'='C3.4.1'
 group by 1,2,3,4,5 order by 1,2,3,4,5;
