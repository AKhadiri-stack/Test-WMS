-- RC9 · refus explicite si un enregistrement tente de changer le barème d'une note existante.
-- EN ATTENTE DE VOTRE ACCORD.
--
-- POURQUOI. Constaté le 23/12 en session professeur réelle : l'écran « Copies et corrections »
-- envoyait p_max = 20 en dur. Une copie notée 13,5/17 devenait 13,5/20 : le score restait,
-- le barème changeait seul, et l'élève perdait douze points de pourcentage sans que personne
-- n'ait touché à sa copie. Démontré en transaction annulée sur gatl-dev.
--
-- POURQUOI UN DÉCLENCHEUR, ET NON UN PARAMÈTRE AJOUTÉ AUX DEUX FONCTIONS.
-- Ajouter p_bareme_change à cel_t_grade et gatl_t_grade_set aurait créé deux surcharges
-- PostgREST, exactement le défaut des migrations 24 et 25 : tout appel omettant le nouveau
-- paramètre aurait reçu HTTP 300. Un déclencheur sur la table évite cela, ne change aucune
-- signature, et couvre TOUS les appelants, présents, futurs et directs en SQL.
--
-- AUCUNE FONCTION PRIVILÉGIÉE N'EST EXPOSÉE. La fonction du déclencheur n'est pas
-- « security definer » et n'est exécutable par personne directement : seul le déclencheur
-- l'invoque. Elle ne peut donc pas être appelée pour contourner quoi que ce soit.
--
-- PRINCIPE
--   - Première note sur une copie : acceptée telle quelle, il n'y a rien à protéger.
--   - Réenregistrement avec le même barème : accepté, rien à signaler.
--   - Barème différent : REFUSÉ, avec un message nommant les deux barèmes.
--   - Changement volontaire : autorisé si la session a posé le témoin ci-dessous,
--     ce qui est un acte délibéré, impossible par inadvertance depuis un formulaire.
--
--       select set_config('cel.bareme_change', '<id de la copie>', true);
--     Le témoin nomme la copie concernée et ne vaut que pour elle, le temps de la transaction.
--
-- Aucune note existante n'est modifiée par cette migration.

create or replace function public.cel__bareme_inchange()
returns trigger language plpgsql as $function$
begin
  if new.max is distinct from old.max then
    -- Le témoin ne vaut QUE pour la copie qu'il nomme : un « on » global aurait autorisé
    -- toutes les copies de la transaction, ce qui est trop large.
    if coalesce(current_setting('cel.bareme_change', true), '') = old.attempt_id::text then
      raise notice 'BAREME_CHANGE assumé : copie %, barème % -> %', old.attempt_id, old.max, new.max;
      -- Le témoin est consommé : une autorisation ne vaut que pour UN changement.
      -- Sans cela, une seule déclaration aurait autorisé toutes les modifications
      -- suivantes de la même copie dans la transaction.
      perform set_config('cel.bareme_change', '', true);
    else
      raise exception
        'BAREME_DIFFERENT : cette copie est notée sur %, l''enregistrement propose %. Le score resterait %, mais le barème changerait seul. Si le changement est voulu, déclarez-le explicitement.',
        old.max, new.max, new.score
        using errcode = 'P0001',
              hint = 'Pour un changement volontaire : select set_config(''cel.bareme_change'', <id de la copie>, true); dans la même transaction.';
    end if;
  end if;
  return new;
end $function$;

-- La fonction du déclencheur n'est appelable par personne : seul le déclencheur l'exécute.
revoke all on function public.cel__bareme_inchange() from public, anon, authenticated, service_role;

drop trigger if exists cel_grades_bareme_inchange on public.cel_grades;
create trigger cel_grades_bareme_inchange
  before update of max on public.cel_grades
  for each row execute function public.cel__bareme_inchange();

-- Le déclencheur ci-dessus ne couvre que les modifications. Une PREMIÈRE note n'a pas de
-- barème antérieur à protéger, donc rien ne l'empêche d'en poser un faux : c'est au
-- formulaire de fournir le barème de la copie, ce que le correctif client fait désormais.
-- Le contrôle ci-dessous ajoute une seconde barrière à l'insertion : si la copie porte un
-- barème automatique, la première note doit s'y conformer, sauf déclaration explicite.
create or replace function public.cel__bareme_premiere_note()
returns trigger language plpgsql as $function$
declare auto numeric;
begin
  -- IMPORTANT · cel_t_grade enregistre par « insert ... on conflict do update ». Postgres
  -- déclenche alors CE déclencheur d'insertion puis celui de modification. Si une note
  -- existe déjà pour cette copie, l'insertion deviendra une modification : ce contrôle
  -- n'a rien à faire ici, et surtout il ne doit pas consommer le témoin avant que le
  -- déclencheur de modification en ait besoin. On sort donc immédiatement.
  if exists (select 1 from public.cel_grades g where g.attempt_id = new.attempt_id) then
    return new;
  end if;

  select t.auto_max into auto from public.cel_attempts t where t.id = new.attempt_id;

  -- Barème automatique absent ou nul : une simple « notice » ne protège rien, puisque
  -- personne ne la lit dans un parcours professeur. L'enregistrement est donc REFUSÉ,
  -- sauf déclaration explicite nommant la copie. Le professeur garde la main, mais le
  -- choix devient visible.
  -- Mesuré le 24/12 sur gatl-dev : aucune copie remise n'a de barème absent ou nul,
  -- ce refus n'y bloque donc rien. gatl-pilote n'a pas été inspecté, conformément à la
  -- consigne : à vérifier avant toute installation là-bas.
  if auto is null or auto = 0 then
    if coalesce(current_setting('cel.bareme_change', true), '') = new.attempt_id::text then
      raise notice 'BAREME_NON_VERIFIABLE assumé : copie %, barème automatique % ; note posée sur %',
        new.attempt_id, coalesce(auto::text,'absent'), new.max;
      perform set_config('cel.bareme_change', '', true);
      return new;
    end if;
    raise exception
      'BAREME_NON_VERIFIABLE : cette copie n''a pas de barème automatique (%), le barème de la note ne peut pas être vérifié. Vérifiez le corrigé de la mission, ou déclarez le barème explicitement.',
      coalesce(auto::text, 'absent')
      using errcode = 'P0001',
            hint = 'select set_config(''cel.bareme_change'', <id de la copie>, true); dans la même transaction.';
  end if;

  if new.max = auto then return new; end if;

  if coalesce(current_setting('cel.bareme_change', true), '') = new.attempt_id::text then
    raise notice 'BAREME_PREMIERE_NOTE assumé : copie %, barème automatique %, note posée sur %',
      new.attempt_id, auto, new.max;
    perform set_config('cel.bareme_change', '', true);
    return new;
  end if;

  raise exception
    'BAREME_PREMIERE_NOTE : cette copie a un barème automatique de %, la note propose %. Si l''écart est voulu, déclarez-le explicitement.',
    auto, new.max
    using errcode = 'P0001',
          hint = 'select set_config(''cel.bareme_change'', <id de la copie>, true); dans la même transaction.';
end $function$;

revoke all on function public.cel__bareme_premiere_note() from public, anon, authenticated, service_role;

drop trigger if exists cel_grades_bareme_premiere_note on public.cel_grades;
create trigger cel_grades_bareme_premiere_note
  before insert on public.cel_grades
  for each row execute function public.cel__bareme_premiere_note();


-- ESSAIS RÉALISÉS SUR gatl-dev, EN TRANSACTIONS ANNULÉES, LES 23 ET 24/12
-- Dix-neuf essais, tous concluants. Les plus notables :
--   · barème absent et barème à zéro : refus explicite (P0001 BAREME_NON_VERIFIABLE),
--     et acceptation après déclaration nominative ;
--   · changement non déclaré : refusé, note et barème inchangés en base ;
--   · changement déclaré : accepté malgré le double déclenchement de « on conflict do update » ;
--   · deuxième changement après usage du témoin : refusé, l'autorisation est à usage unique ;
--   · témoin d'une copie utilisé sur une autre : refusé, l'autorisation est nominative ;
--   · première note au mauvais barème : refusée ; au barème de la copie : acceptée ;
--   · les deux parcours de notation sont couverts, cel_t_grade et gatl_t_grade_set ;
--   · un utilisateur non authentifié est arrêté par les DROITS (42501), pas par le déclencheur ;
--   · un autre professeur authentifié est arrêté par ACCES_PROFESSEUR_REQUIS (42501) et ne
--     voit aucune note : la protection ne repose donc pas sur le garde-fou seul ;
--   · parcours complet d'un changement volontaire : 13,5/17 -> 16/20 -> 13,5/17.
-- Après chaque annulation : aucun déclencheur, aucune fonction, notes et copies intactes.

-- CE QUE CE GARDE-FOU NE FAIT PAS, et qui reste à traiter.
-- Il vérifie qu'un changement de barème est déclaré, et pour quelle copie. Il ne vérifie pas
-- QUI le déclare : cette garantie vient d'ailleurs, et elle doit être vérifiée séparément.
--   - cel_t_grade appelle cel__require_teacher() : un élève ou un visiteur ne peut pas
--     l'appeler, quel que soit le témoin de session qu'il aurait posé.
--   - PostgREST n'expose pas set_config : un client ne peut pas poser le témoin de lui-même.
-- Ces deux points sont à vérifier par un essai dédié avant toute installation définitive.


-- LIMITE À CONNAÎTRE AVANT INSTALLATION
-- Le changement volontaire se déclare en SQL, par set_config. AUCUN écran professeur ne sait
-- le faire aujourd'hui : une fois ce garde-fou installé, un changement de barème sur une copie
-- déjà notée deviendra impossible depuis le portail. C'est voulu — la bonne manœuvre reste de
-- publier une nouvelle version de la mission — mais il faut le savoir avant d'installer.
-- Si vous voulez un changement volontaire depuis l'interface, il faudra un parcours dédié,
-- qui reste à concevoir et qui n'est pas dans cette migration.
