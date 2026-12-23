-- Annule les migrations 15 et 14 : rétablit cel_corrige_get d'origine et retire la vue détaillée et la liste professeur.
-- Aucune copie, note, corrigé ni réglage cel_corrige_access n'est touché.
begin;
\i cel_corrige_get-avant-migration-15.sql
drop function if exists public.gatl_s_correction(text, text);
drop function if exists public.gatl_t_corrections(uuid);
commit;
