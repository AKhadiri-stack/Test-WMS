-- Annule la migration 11 sans supprimer aucune ligne de résultats :
-- rétablit la fonction à 5 arguments, retire la fonction à 6 arguments et l'index d'unicité.
-- La colonne client_id est conservée (sans effet pour l'ancienne fonction) pour ne perdre aucune donnée ;
-- pour la retirer aussi : alter table gatl_platform.module_runs drop column client_id;
begin;
drop function if exists public.gatl_module_submit(text, text, numeric, numeric, jsonb, text);
drop index if exists gatl_platform.module_runs_client_unique;
\i gatl_module_submit-avant-migration-11.sql
commit;
