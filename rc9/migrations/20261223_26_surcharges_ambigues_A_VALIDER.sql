-- RC9 lot 9 · supprime les anciennes surcharges devenues ambiguës pour PostgREST.
-- EN ATTENTE DE VOTRE ACCORD : contient deux « drop function ».
--
-- Pourquoi. La migration 24 a créé cel_load_attempt(text,text,uuid,integer) à côté de
-- cel_load_attempt(text,text,uuid) ; la migration 25 a fait de même pour gatl_s_correction.
-- PostgREST ne peut alors plus choisir : tout appel qui omet p_version reçoit
-- HTTP 300 Multiple Choices. Mesuré sur gatl-dev pour les quatre appels existants :
--   activites-gatl.html, cap-bus-ligne-27.html, pedagogie/portfolio.js, monde 3D (entrepot.html).
--
-- Pourquoi c'est sans effet de bord. Les fonctions conservées ont p_version à NULL par défaut
-- et leur clause de sélection devient alors identique, mot pour mot, à celle des anciennes :
--   ... and (p_version is null or mission_version = p_version) ...
-- Un appel à deux ou trois paramètres retrouve donc exactement le comportement d'avant la 24.
--
-- Définitions supprimées sauvegardées hors dépôt :
--   /home/claude/rc9/prive/cel_load_attempt-avant-migration-26.sql
-- Retour arrière : rc9/migrations/retour-arriere/20261223_26_retour.sql

drop function if exists public.cel_load_attempt(text, text, uuid);
drop function if exists public.gatl_s_correction(text, text);
