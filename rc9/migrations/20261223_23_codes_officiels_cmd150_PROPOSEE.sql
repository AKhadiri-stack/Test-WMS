-- RC9 lot 7 · migration 23 (PROPOSÉE, NON APPLIQUÉE) : afficher aussi les codes officiels sur la série CMD150.
--
-- État constaté. Trois sources décrivent les compétences d'une mission CMD150 :
--   1. content.competences  → codes internes (AGO-P2, FDM-REG, LOG-ANC-B1, OTM-C1…), ceux que l'élève voit.
--      Aucun intitulé n'existe pour ces codes, ni dans le dépôt ni dans la base : ils ne disent rien à l'élève.
--   2. answer_key.*.competence → codes officiels du référentiel, rattachés question par question.
--      Ce sont EUX qui alimentent le portfolio CPro quand l'élève répond.
--   3. cel_cpro_map (source « mission ») → codes officiels déclarés au niveau de la mission.
--
-- Les sources 2 et 3 ne coïncident que sur CMD150-04. Ailleurs elles se complètent plutôt qu'elles
-- ne se contredisent, mais les codes présents en 3 et absents en 2 ne seront jamais enregistrés dans
-- le portfolio, puisque aucune question ne les porte. Deux missions (CMD150-02 et CMD150-08) n'ont
-- aucun code officiel dans leur corrigé.
--
-- Ce que fait cette migration : elle AJOUTE à content.competences les codes officiels (union des
-- sources 2 et 3), en CONSERVANT les codes internes, qui restent nécessaires au fonctionnement.
-- L'élève lit alors des intitulés qui ont un sens, et l'affichage rejoint le suivi.
--
-- Ce qu'elle ne fait pas : elle ne corrige pas les sources 2 et 3. Tant que les codes de la source 3
-- ne sont rattachés à aucune question, ils resteront affichés sans jamais être enregistrés.
-- Ce rattachement est un choix pédagogique.
--
-- Retour arrière : rc9/migrations/retour-arriere/annuler-23-codes-officiels-cmd150.sql


update public.cel_missions
   set content = jsonb_set(content, '{competences}',
         coalesce(content->'competences','[]'::jsonb) || '[{"code": "C1.1", "source": "referentiel"}, {"code": "C2.1.2", "source": "referentiel"}, {"code": "C3.4.1", "source": "referentiel"}]'::jsonb)
 where id = 'CMD150-01' and status = 'published'
   and not (coalesce(content->'competences','[]'::jsonb) @> '[{"source":"referentiel"}]'::jsonb);

update public.cel_missions
   set content = jsonb_set(content, '{competences}',
         coalesce(content->'competences','[]'::jsonb) || '[{"code": "C2.6.2", "source": "referentiel"}, {"code": "C3.3.1", "source": "referentiel"}]'::jsonb)
 where id = 'CMD150-02' and status = 'published'
   and not (coalesce(content->'competences','[]'::jsonb) @> '[{"source":"referentiel"}]'::jsonb);

update public.cel_missions
   set content = jsonb_set(content, '{competences}',
         coalesce(content->'competences','[]'::jsonb) || '[{"code": "C1.6.1", "source": "referentiel"}, {"code": "C3.2.2", "source": "referentiel"}, {"code": "C3.4.1", "source": "referentiel"}, {"code": "C3.4.2", "source": "referentiel"}]'::jsonb)
 where id = 'CMD150-03' and status = 'published'
   and not (coalesce(content->'competences','[]'::jsonb) @> '[{"source":"referentiel"}]'::jsonb);

update public.cel_missions
   set content = jsonb_set(content, '{competences}',
         coalesce(content->'competences','[]'::jsonb) || '[{"code": "C1.4.1", "source": "referentiel"}, {"code": "C1.4.2", "source": "referentiel"}]'::jsonb)
 where id = 'CMD150-04' and status = 'published'
   and not (coalesce(content->'competences','[]'::jsonb) @> '[{"source":"referentiel"}]'::jsonb);

update public.cel_missions
   set content = jsonb_set(content, '{competences}',
         coalesce(content->'competences','[]'::jsonb) || '[{"code": "C1.2.2", "source": "referentiel"}, {"code": "C1.5.1", "source": "referentiel"}, {"code": "C1.6.1", "source": "referentiel"}, {"code": "C3.2.2", "source": "referentiel"}]'::jsonb)
 where id = 'CMD150-05' and status = 'published'
   and not (coalesce(content->'competences','[]'::jsonb) @> '[{"source":"referentiel"}]'::jsonb);

update public.cel_missions
   set content = jsonb_set(content, '{competences}',
         coalesce(content->'competences','[]'::jsonb) || '[{"code": "C2.2.1", "source": "referentiel"}, {"code": "C2.2.2", "source": "referentiel"}, {"code": "C2.2.3", "source": "referentiel"}, {"code": "C3.2.2", "source": "referentiel"}, {"code": "C3.4.1", "source": "referentiel"}, {"code": "C3.4.2", "source": "referentiel"}]'::jsonb)
 where id = 'CMD150-06' and status = 'published'
   and not (coalesce(content->'competences','[]'::jsonb) @> '[{"source":"referentiel"}]'::jsonb);

update public.cel_missions
   set content = jsonb_set(content, '{competences}',
         coalesce(content->'competences','[]'::jsonb) || '[{"code": "C2.4.2", "source": "referentiel"}, {"code": "C2.4.4", "source": "referentiel"}, {"code": "C2.6.1", "source": "referentiel"}, {"code": "C3.4.2", "source": "referentiel"}]'::jsonb)
 where id = 'CMD150-07' and status = 'published'
   and not (coalesce(content->'competences','[]'::jsonb) @> '[{"source":"referentiel"}]'::jsonb);

update public.cel_missions
   set content = jsonb_set(content, '{competences}',
         coalesce(content->'competences','[]'::jsonb) || '[{"code": "C2.6.2", "source": "referentiel"}]'::jsonb)
 where id = 'CMD150-08' and status = 'published'
   and not (coalesce(content->'competences','[]'::jsonb) @> '[{"source":"referentiel"}]'::jsonb);

update public.cel_missions
   set content = jsonb_set(content, '{competences}',
         coalesce(content->'competences','[]'::jsonb) || '[{"code": "C3.2.3", "source": "referentiel"}, {"code": "C3.4.1", "source": "referentiel"}]'::jsonb)
 where id = 'CMD150-09' and status = 'published'
   and not (coalesce(content->'competences','[]'::jsonb) @> '[{"source":"referentiel"}]'::jsonb);
