-- RC9 lot 9 · aligne les droits des deux fonctions créées par les migrations 24 et 25
-- sur ceux des fonctions d'origine. APPLIQUÉE sur gatl-dev le 23/12/2026.
--
-- Défaut constaté : toute fonction nouvellement créée reçoit EXECUTE pour PUBLIC.
-- Les fonctions d'origine l'avaient révoqué ; mes ajouts ne l'avaient pas fait, et
-- portaient donc une entrée « =X/postgres » absente des originales.
-- Vérifié après application : plus aucune entrée PUBLIC, ACL identique aux originales
-- (postgres, anon, authenticated, service_role).
revoke execute on function public.cel_load_attempt(text, text, uuid, integer) from public;
revoke execute on function public.gatl_s_correction(text, text, integer) from public;
grant execute on function public.cel_load_attempt(text, text, uuid, integer) to anon, authenticated, service_role;
grant execute on function public.gatl_s_correction(text, text, integer) to anon, authenticated, service_role;
