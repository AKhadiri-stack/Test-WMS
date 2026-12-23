-- Annule la migration 19 : retire le schéma du document DR2 de CEL-LOG-87. Ne touche à rien d'autre.
update public.cel_missions
   set content = jsonb_set(content, '{documents,1}', (content#>'{documents,1}') - 'illustration')
 where id = 'CEL-LOG-87' and status = 'published' and (content#>'{documents,1}' ? 'illustration');
