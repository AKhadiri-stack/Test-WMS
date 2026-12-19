-- RC9 · Bilan CPro : (1) évaluations sans copie en ligne (copies papier, devoirs sur table, saisie directe) prises en compte ;
-- (2) source 'teacher' exposée comme 'evaluation:prof' (l'évaluation du professeur est enfin reconnue comme validée).
-- Retour arrière : retour-arriere/gatl_t_cpro_preuves-avant-rc9.sql
do $$
declare d text; n text;
begin
  d := pg_get_functiondef('public.gatl_t_cpro_preuves(uuid, timestamp with time zone)'::regprocedure);
  n := replace(d, $a$'evaluation:' || ev.source s$a$, $a$'evaluation:' || case when ev.source = 'teacher' then 'prof' else ev.source end s$a$);
  n := replace(n, $a$ev.competence ~ '^C[1-4](\.[0-9]+){1,2}$'),$a$, $a$ev.competence ~ '^C[1-4](\.[0-9]+){1,2}$'),
  -- RC9 : évaluations saisies sans copie en ligne (copies papier, devoirs sur table, saisie directe)
  p_eval_libre as (select ev.student_id e, ev.competence code, 'evaluation:' || case when ev.source = 'teacher' then 'prof' else ev.source end s,
                          ev.activity_id r, coalesce((select x.title from public.cel_missions x where x.id = ev.activity_id order by x.version desc limit 1), ev.activity_id) t,
                          null::numeric p, null::numeric m, ev.level n, ev.at d, null::uuid aid
                     from public.cel_evaluations ev join el on el.id = ev.student_id
                    where ev.attempt_id is null and ev.class_id = p_class and not ev.superseded and ev.at >= p_depuis
                      and ev.level between 1 and 4 and ev.competence ~ '^C[1-4](\.[0-9]+){1,2}$'),$a$);
  n := regexp_replace(n, 'select \* from p_eval(\s+)union all select \* from p_jeu', 'select * from p_eval union all select * from p_eval_libre\1union all select * from p_jeu');
  if n = d or strpos(n, 'p_eval_libre as') = 0 or strpos(n, 'from p_eval_libre') = 0 then raise exception 'RC9 : motifs introuvables, rien modifié'; end if;
  execute n;
end $$;
