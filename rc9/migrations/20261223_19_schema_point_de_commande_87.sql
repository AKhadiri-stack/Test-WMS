-- RC9 lot 4 · Migration 19 · CEL-LOG-87 : ajouter au document DR2 le schéma « stock entre deux livraisons »,
-- déjà utilisé par CEL-LOG-68 qui enseigne la même notion de point de commande.
-- Le schéma est dessiné par la plateforme (recette-rc8/pedagogie/illustrations.js) : la base ne stocke que son nom.
-- Il montre le principe (point de commande, délai, stock de sécurité) sans aucune valeur de l'exercice : aucun corrigé n'est dévoilé.
-- Aucun point, aucune question, aucun corrigé modifié. Idempotent. gatl-dev le 23/12/2026, NON appliquée sur gatl-pilote.
--
-- ATTENTION : la migration 18 et son retour arrière vérifient le contenu exact de CEL-LOG-87.
-- Pour revenir à l'état d'avant la migration 18, exécuter d'abord retour-arriere/annuler-19-schema-point-de-commande-87.sql.
update public.cel_missions
   set content = jsonb_set(content, '{documents,1,illustration}', '"stock-dents-de-scie"'::jsonb)
 where id = 'CEL-LOG-87' and status = 'published'
   and content#>>'{documents,1,title}' = 'DR2 · Données de gestion'
   and not (content#>'{documents,1}' ? 'illustration');
