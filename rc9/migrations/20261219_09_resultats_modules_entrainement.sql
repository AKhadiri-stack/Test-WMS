-- RC9 · Centralisation des résultats des 20 modules d'entraînement (modules-entrepot/).
-- Avant : notes conservées dans le navigateur, puis export manuel. Après : envoi au serveur sous le code de l'élève,
-- visibles dans l'historique (Bilan CPro, portfolio professeur et élève) et dans les preuves CPro (correspondances modifiables).
-- Séparé de CAP R (table distincte). Appliquée sur gatl-dev le 19/12/2026. Retour arrière : retour-arriere/annuler-09-resultats-modules.sql

-- 1. Correspondances CPro : nouvelle source « module »
alter table public.cel_cpro_map drop constraint if exists cel_cpro_map_source_check;
alter table public.cel_cpro_map add constraint cel_cpro_map_source_check check (source = any (array['mission','jeu','quiz','module']));
do $$ declare d text; n text; begin
  d := pg_get_functiondef('public.gatl_t_cpro_map_set(text, text, text[])'::regprocedure);
  n := replace(d, $a$if p_source not in ('mission','jeu','quiz') then$a$, $a$if p_source not in ('mission','jeu','quiz','module') then$a$);
  if n = d then raise exception 'motif introuvable (cpro_map_set)'; end if; execute n; end $$;

-- 2. Catalogue des modules (identifiants = clés gatl-modules:<id> des pages)
create or replace function public.gatl__modules_entrainement() returns jsonb language sql immutable set search_path to '' as $f$
  select '{"plateau-visite":"Plateau 3D · visite guidée","plateau":"Plateau 3D · préparation de commande","risques":"Chasse aux risques",
           "reception":"Réception de marchandises","adressage":"Adressage des emplacements","stocks":"Gestion des stocks","inventaire":"Inventaire et écarts",
           "palettisation":"Plan de palettisation","emballage":"Emballage et étiquetage","picking":"Le parcours du préparateur","plaque":"Plaque de charge du chariot",
           "chargement":"Chargement de la semi-remorque","cmr":"Lettre de voiture CMR","incoterms":"Incoterms 2020","modes":"Choisir le mode de transport",
           "tournee":"Plan de tournée chauffeur","conduite":"Temps de conduite et de repos","cout":"Coût de revient d’un transport",
           "indicateurs":"Indicateurs logistiques","quiz":"Quiz de révision"}'::jsonb
$f$;

-- 3. Correspondances proposées (modifiables par le professeur dans Bilan CPro → Correspondances)
insert into public.cel_cpro_map(source, ref, codes, updated_at) values
 ('module','plateau-visite','{C1.1,C1.2.1}',now()), ('module','plateau','{C2.2.1,C2.2.5}',now()), ('module','risques','{C1.2.1,C1.2.3}',now()),
 ('module','reception','{C1.4.1,C1.4.2}',now()), ('module','adressage','{C1.5.1,C1.6.1}',now()), ('module','stocks','{C1.6.1}',now()),
 ('module','inventaire','{C1.6.2}',now()), ('module','palettisation','{C2.2.3}',now()), ('module','emballage','{C2.1.2,C3.2.2}',now()),
 ('module','picking','{C2.2.1,C2.2.2}',now()), ('module','plaque','{C4.1.1}',now()), ('module','chargement','{C2.4.3,C2.2.3}',now()),
 ('module','cmr','{C2.4.4}',now()), ('module','modes','{C2.6.1}',now()), ('module','tournee','{C2.4.1,C2.4.2,C2.4.3}',now()),
 ('module','conduite','{C2.4.2}',now()), ('module','indicateurs','{C3.3.1}',now())
on conflict (source, ref) do nothing;

-- 4. Résultats
create table if not exists gatl_platform.module_runs (
  id uuid primary key default gen_random_uuid(),
  student_id uuid not null references public.cel_students(id) on delete cascade,
  class_id uuid not null references public.cel_classes(id) on delete cascade,
  module text not null,
  score numeric not null check (score >= 0),
  max_points numeric not null default 20 check (max_points > 0),
  detail jsonb not null default '{}'::jsonb check (length(detail::text) <= 20000),
  submitted_at timestamptz not null default now(),
  check (score <= max_points)
);
create index if not exists module_runs_eleve on gatl_platform.module_runs(student_id, module, submitted_at desc);
alter table gatl_platform.module_runs enable row level security;
revoke all on gatl_platform.module_runs from anon, authenticated;

-- 5. Envoi par l'élève (jeton du portail ; horaires appliqués par cel__student)
create or replace function public.gatl_module_submit(p_token text, p_module text, p_score numeric, p_max numeric default 20, p_detail jsonb default '{}'::jsonb)
returns jsonb language plpgsql security definer set search_path to '' as $$
declare s public.cel_students; n int; v_max numeric := coalesce(p_max, 20);
begin
  s := public.cel__student(p_token);
  if not (public.gatl__modules_entrainement() ? p_module) then raise exception 'MODULE_INCONNU' using errcode = '22023'; end if;
  if p_score is null or v_max <= 0 or v_max > 100 or p_score < 0 or p_score > v_max then raise exception 'NOTE_INVALIDE' using errcode = '22023'; end if;
  if jsonb_typeof(coalesce(p_detail, '{}'::jsonb)) <> 'object' or length(coalesce(p_detail, '{}')::text) > 20000 then raise exception 'DETAIL_INVALIDE' using errcode = '22023'; end if;
  if exists (select 1 from gatl_platform.module_runs r where r.student_id = s.id and r.module = p_module and r.submitted_at > now() - interval '20 seconds') then
    return jsonb_build_object('ok', true, 'doublon', true);            -- même résultat envoyé deux fois de suite
  end if;
  insert into gatl_platform.module_runs(student_id, class_id, module, score, max_points, detail)
  values (s.id, s.class_id, p_module, round(p_score, 2), v_max, coalesce(p_detail, '{}'::jsonb));
  select count(*) into n from gatl_platform.module_runs r where r.student_id = s.id and r.module = p_module;
  return jsonb_build_object('ok', true, 'note', round(p_score / v_max * 20, 2), 'tentative', n);
end $$;
revoke all on function public.gatl_module_submit(text, text, numeric, numeric, jsonb) from public;
grant execute on function public.gatl_module_submit(text, text, numeric, numeric, jsonb) to anon, authenticated;

-- 6. Historique professeur (Bilan CPro, portfolio) : ajout des modules
do $$ declare d text; n text; begin
  d := pg_get_functiondef('public.gatl_t_historique_2026(uuid, timestamp with time zone)'::regprocedure);
  n := replace(d, $a$      union all
      select g.student_id, 'jeu-3d'$a$, $a$      union all
      select mr.student_id, 'module', mr.id::text, mr.module, mr.submitted_at, mr.score, mr.max_points, 'submitted'
        from gatl_platform.module_runs mr where mr.class_id = p_class and mr.submitted_at >= p_depuis
      union all
      select g.student_id, 'jeu-3d'$a$);
  if n = d then raise exception 'motif introuvable (historique)'; end if; execute n; end $$;

-- 7. Preuves CPro : chaque module remis, relié à ses compétences
do $$ declare d text; n text; begin
  d := pg_get_functiondef('public.gatl_t_cpro_preuves(uuid, timestamp with time zone)'::regprocedure);
  n := replace(d, $a$  p_jeu as ($a$, $a$  p_mod as (select mr.student_id e, c code, 'module' s, mr.module r, coalesce(public.gatl__modules_entrainement()->>mr.module, mr.module) t,
                    mr.score p, mr.max_points m, null::int n, mr.submitted_at d, null::uuid aid
               from gatl_platform.module_runs mr join el on el.id = mr.student_id
               join public.cel_cpro_map mp on mp.source = 'module' and mp.ref = mr.module cross join lateral unnest(mp.codes) c
              where mr.submitted_at >= p_depuis and c ~ '^C[1-4](\.[0-9]+){1,2}$'),
  p_jeu as ($a$);
  n := replace(n, 'union all select * from p_eval_libre', 'union all select * from p_eval_libre union all select * from p_mod');
  if n = d or strpos(n, 'p_mod as') = 0 or strpos(n, 'from p_mod') = 0 then raise exception 'motifs introuvables (preuves)'; end if;
  execute n; end $$;

-- 8. Portfolio élève : ses modules remis (titre, date, statut — sans note)
create or replace function public.gatl_s_portfolio_historique(p_token text) returns jsonb language plpgsql stable security definer set search_path to '' as $$
declare learner public.cel_students;
begin
  learner := public.cel__student(p_token);
  return coalesce((select jsonb_agg(x order by x->>'date' desc) from (
      select jsonb_build_object('source', h.source, 'ref', h.ref, 'titre', h.titre, 'date', h.fait_le, 'statut', h.statut) x
        from gatl_sync.historique_eleves_2026 h where h.student_id = learner.id and h.fait_le >= timestamptz '2026-10-01 00:00:00 Europe/Paris'
      union all
      select jsonb_build_object('source', 'module', 'ref', mr.id, 'titre', coalesce(public.gatl__modules_entrainement()->>mr.module, mr.module), 'date', mr.submitted_at, 'statut', 'submitted')
        from gatl_platform.module_runs mr where mr.student_id = learner.id) q), '[]'::jsonb);
end $$;
