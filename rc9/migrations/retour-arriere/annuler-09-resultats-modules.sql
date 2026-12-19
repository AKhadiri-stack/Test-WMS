-- ATTENTION : supprime les résultats des modules reçus. Les exporter avant : select * from gatl_platform.module_runs;
do $$ declare d text; n text; begin
  d := pg_get_functiondef('public.gatl_t_cpro_preuves(uuid, timestamp with time zone)'::regprocedure);
  n := replace(d, 'union all select * from p_eval_libre union all select * from p_mod', 'union all select * from p_eval_libre');
  n := regexp_replace(n, '  p_mod as \(.*?\),\n  p_jeu as \(', '  p_jeu as (', 's');
  execute n;
  d := pg_get_functiondef('public.gatl_t_historique_2026(uuid, timestamp with time zone)'::regprocedure);
  n := regexp_replace(d, '      union all\n      select mr\.student_id, ''module''.*?p_depuis\n', '', 's');
  execute n; end $$;
create or replace function public.gatl_s_portfolio_historique(p_token text) returns jsonb language plpgsql stable security definer set search_path to '' as $$
declare learner public.cel_students; begin learner := public.cel__student(p_token);
  return coalesce((select jsonb_agg(jsonb_build_object('source', h.source, 'ref', h.ref, 'titre', h.titre, 'date', h.fait_le, 'statut', h.statut) order by h.fait_le desc)
    from gatl_sync.historique_eleves_2026 h where h.student_id = learner.id and h.fait_le >= timestamptz '2026-10-01 00:00:00 Europe/Paris'), '[]'::jsonb); end $$;
drop function if exists public.gatl_module_submit(text, text, numeric, numeric, jsonb);
drop table if exists gatl_platform.module_runs;
drop function if exists public.gatl__modules_entrainement();
delete from public.cel_cpro_map where source = 'module';
alter table public.cel_cpro_map drop constraint if exists cel_cpro_map_source_check;
alter table public.cel_cpro_map add constraint cel_cpro_map_source_check check (source = any (array['mission','jeu','quiz']));
do $$ declare d text; n text; begin
  d := pg_get_functiondef('public.gatl_t_cpro_map_set(text, text, text[])'::regprocedure);
  n := replace(d, $a$if p_source not in ('mission','jeu','quiz','module') then$a$, $a$if p_source not in ('mission','jeu','quiz') then$a$); execute n; end $$;
