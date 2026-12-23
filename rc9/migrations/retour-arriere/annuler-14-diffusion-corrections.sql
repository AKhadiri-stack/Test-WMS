-- Annule la migration 14 (diffusion des corrections). Ne touche à aucune copie, note ni corrigé.
-- Seules disparaissent les décisions « correction ouverte » prises par le professeur.
begin;
drop function if exists public.gatl_s_correction(text, text);
drop function if exists public.gatl_t_corrections(uuid);
drop function if exists public.gatl_t_correction_set(uuid, text, boolean);
drop table if exists gatl_platform.correction_releases;
commit;
