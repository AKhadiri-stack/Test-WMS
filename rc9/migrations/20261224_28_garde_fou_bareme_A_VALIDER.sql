-- RC9 · refus explicite si un appel tente de changer le barème d'une note existante.
-- EN ATTENTE DE VOTRE ACCORD : modifie cel_t_grade et gatl_t_grade_set.
--
-- POURQUOI. Constaté le 23/12 en session professeur réelle : l'écran « Copies et corrections »
-- envoyait p_max = 20 en dur. Une copie notée 13,5/17 devenait 13,5/20 : le score restait,
-- le barème changeait seul, et l'élève perdait douze points de pourcentage sans que personne
-- n'ait touché à sa copie. Démontré en transaction annulée sur gatl-dev.
--
-- Le correctif client est fait. Ce garde-fou est la seconde barrière, pour qu'aucun autre
-- appelant — module de copies papier, script, futur écran — ne puisse refaire la même chose.
--
-- PRINCIPE : changer le barème reste possible, mais devient un acte volontaire.
--   - Si aucune note n'existe encore : le barème passé est accepté tel quel.
--   - Si une note existe avec le même barème : rien à signaler.
--   - Si une note existe avec un barème différent : l'appel est REFUSÉ, sauf si l'appelant
--     passe explicitement p_bareme_change = true.
-- Aucune note existante n'est modifiée par la migration elle-même.

create or replace function public.cel__verifier_bareme(
  p_attempt uuid, p_max numeric, p_bareme_change boolean default false)
returns void language plpgsql security definer set search_path = '' as $function$
declare ancien numeric;
begin
  select g.max into ancien from public.cel_grades g where g.attempt_id = p_attempt;
  if ancien is null then return; end if;                 -- première note : rien à protéger
  if ancien = p_max then return; end if;                 -- barème inchangé
  if p_bareme_change then                                -- changement assumé
    raise notice 'BAREME_CHANGE : copie %, barème % -> %', p_attempt, ancien, p_max;
    return;
  end if;
  raise exception
    'BAREME_DIFFERENT : cette copie est notée sur %, l''appel propose %. Si le changement est voulu, rappelez la fonction en le déclarant explicitement.',
    ancien, p_max
    using errcode = 'P0001';
end $function$;

revoke execute on function public.cel__verifier_bareme(uuid, numeric, boolean) from public;
grant execute on function public.cel__verifier_bareme(uuid, numeric, boolean) to anon, authenticated, service_role;

-- Reste à faire, une fois la forme validée : insérer l'appel à cel__verifier_bareme au début
-- de cel_t_grade et de gatl_t_grade_set, et y ajouter le paramètre p_bareme_change.
-- Je ne le fais pas d'office : cela ajoute un paramètre à deux fonctions appelées par
-- plusieurs écrans, et la leçon des migrations 24 et 25 est qu'un paramètre ajouté à une
-- fonction PostgREST n'est jamais une addition neutre — il faut remplacer la fonction,
-- pas créer une surcharge à côté.
