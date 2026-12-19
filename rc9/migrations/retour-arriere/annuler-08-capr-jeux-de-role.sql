-- Les tentatives déjà enregistrées pour capr-roles restent en base (gatl_platform.capr_runs) ; le module ne s'ouvre plus.
create or replace function public.gatl__capr_modules()
 returns jsonb language sql immutable set search_path to '' as $function$
  select '{"capr-ligne95":{"titre":"Une journée sur la ligne 95","max":20},
           "capr-mots":{"titre":"Les bons mots","max":20},
           "capr-info":{"titre":"Info voyageurs","max":20},
           "capr-reclam":{"titre":"Client mécontent","max":20}}'::jsonb
$function$;
