-- RC9 · CAP R : nouveau module « Jeux de rôle au volant » (capr-roles / CAPR-ROLES). Appliquée sur gatl-dev le 19/12/2026.
create or replace function public.gatl__capr_modules()
 returns jsonb language sql immutable set search_path to '' as $function$
  select '{"capr-ligne95":{"titre":"Une journée sur la ligne 95","max":20},
           "capr-mots":{"titre":"Les bons mots","max":20},
           "capr-info":{"titre":"Info voyageurs","max":20},
           "capr-reclam":{"titre":"Client mécontent","max":20},
           "capr-roles":{"titre":"Jeux de rôle au volant","max":20}}'::jsonb
$function$;
-- Ouverture ensuite par le professeur (onglet Exercices CAP R), comme les autres modules.
