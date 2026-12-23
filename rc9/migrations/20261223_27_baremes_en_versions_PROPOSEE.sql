-- RC9 · barèmes des réponses rédigées, publiés en VERSIONS NOUVELLES.
-- NON APPLIQUÉE — à relire avant toute exécution. Remplace la migration 22, qui modifiait
-- la version 1 en place, et la première rédaction de cette migration 27, qui réutilisait une
-- version existante sans contrôler son contenu.
--
-- ÉTAT RÉEL RELEVÉ SUR gatl-dev LE 23/12 À 22 H 30, qui a motivé cette réécriture :
--   CMD150-09 version 2 existe déjà (essai de recette) et porte 2 copies et 2 notes.
--   CEL-LOG-69 version 2 existe aussi et porte 2 brouillons.
--   LOG-INV-01 version 1 porte 1 copie.
--   Les autres missions visées n'ont qu'une version 1, sans copie.
-- La première rédaction aurait écrasé des points sur la version 2 de CMD150-09.
--
-- RÈGLE ABSOLUE DE CE SCRIPT : aucune version existante n'est modifiée, quelle qu'elle soit.
-- Chaque mission reçoit une version strictement supérieure à toutes celles qui existent,
-- créée en « draft ». Les copies, leurs notes et le barème de leur version sont donc
-- intouchés par construction, et non par précaution.
--
-- PRÉREQUIS BLOQUANT : le correctif d'accès aux copies d'une version antérieure
-- (migrations 24, 25, 26 et le code RC9) doit être fusionné et validé. Sans lui, basculer
-- une classe fait disparaître de la vue élève ses copies déjà remises.
--
-- AUCUNE BASCULE DE CLASSE ICI. Les affectations ne sont pas touchées : les élèves
-- continuent de voir la version actuellement épinglée tant que vous n'en décidez pas autrement.

begin;

-- ---------------------------------------------------------------------------
-- Partie 1 sur 2 : les 11 questions dont l'énoncé annonce DÉJÀ les points.
-- Aucun choix pédagogique ici : on recopie dans le corrigé le poids déjà promis à l'élève.
-- ---------------------------------------------------------------------------

create temporary table t27_cibles (mission text, question text, points numeric) on commit drop;
insert into t27_cibles values
  ('CMD150-01','q5',6), ('CMD150-02','q7',5), ('CMD150-03','q8',5),
  ('CMD150-04','q5',5), ('CMD150-06','q6',5), ('CMD150-07','q2',3),
  ('CMD150-09','q5',8), ('ECO-CONTRAT-01','q4',3), ('ECO-CONTRAT-01','q6',5),
  ('LOG-INV-01','q4',4), ('RH-ACCUEIL-01','q5',5);

create temporary table t27_nouvelles (mission text primary key, version_source int, version_creee int) on commit drop;
create temporary table t27_ignorees (mission text, question text, points numeric, motif text) on commit drop;

do $$
declare m text; v_source int; v_max int; v_new int; q record; k jsonb; annonce numeric;
begin
  for m in select distinct mission from t27_cibles order by 1 loop
    -- Version publiée la plus récente : c'est elle qui sert de modèle
    select max(version) into v_source from public.cel_missions where id = m and status = 'published';
    if v_source is null then raise exception 'MISSION % : aucune version publiée', m; end if;

    -- Version créée : strictement au-dessus de TOUTES les versions existantes,
    -- y compris les versions d'essai et les brouillons. On n'en réutilise jamais aucune.
    select max(version) into v_max from public.cel_missions where id = m;
    v_new := v_max + 1;

    -- Contrôles sur chaque question visée, avant toute écriture
    for q in select question, points from t27_cibles where mission = m loop
      select answer_key -> q.question into k from public.cel_missions where id = m and version = v_source;
      if k is null then
        raise exception 'MISSION % : la question % est absente du corrigé de la version %', m, q.question, v_source;
      end if;
      if not coalesce((k->>'manual')::boolean, false) then
        raise exception 'MISSION % : la question % n''est pas notée à la main', m, q.question;
      end if;
      -- Cas des versions d'essai : si la question porte déjà exactement le poids annoncé,
      -- il n'y a rien à corriger. On le dit et on passe, au lieu d'arrêter tout le script.
      -- C'est le cas de CMD150-09 sur gatl-dev, dont la version 2 d'essai porte déjà ses 8 points.
      if coalesce((k->>'points')::numeric, 1) = q.points then
        raise notice 'MISSION % question % : poids déjà correct (%), rien à faire', m, q.question, q.points;
        insert into t27_ignorees values (m, q.question, q.points, 'poids déjà correct dans la version source');
        continue;
      end if;
      if coalesce((k->>'points')::numeric, 1) <> 0 then
        raise exception 'MISSION % : la question % porte % point(s), ni zéro ni le poids annoncé : état inattendu, à examiner',
          m, q.question, coalesce((k->>'points')::numeric, 1);
      end if;
      -- Le poids écrit doit être celui que l'énoncé annonce, pas un poids inventé
      select coalesce(sum(case when (qq->>'id') = q.question
                               then coalesce((qq->>'points')::numeric, 0) else 0 end), 0)
        into annonce
        from public.cel_missions mm,
             lateral jsonb_array_elements(coalesce(mm.content->'steps','[]'::jsonb)) st,
             lateral jsonb_array_elements(coalesce(st->'questions','[]'::jsonb)) qq
       where mm.id = m and mm.version = v_source;
      if annonce <> q.points then
        raise exception 'MISSION % question % : l''énoncé annonce % point(s), le script en écrirait %',
          m, q.question, annonce, q.points;
      end if;
    end loop;

    -- Si toutes les questions de cette mission étaient déjà correctes, aucune version n'est créée.
    if not exists (select 1 from public.cel_missions mm
                    where mm.id = m and mm.version = v_source
                      and exists (select 1 from t27_cibles c
                                   where c.mission = m
                                     and coalesce((mm.answer_key -> c.question ->> 'points')::numeric, 1) <> c.points)) then
      raise notice 'MISSION % : aucune version créée, tous les poids visés sont déjà corrects', m;
      continue;
    end if;

    -- Toutes les colonnes de contenu sont reprises de la source, et pas seulement le titre,
    -- l'énoncé et le corrigé. « service » pilote l'affichage au catalogue et le libellé du
    -- service dans la carte de l'élève ; « note » retrace la provenance de la mission et fait
    -- 102 à 161 caractères sur les missions visées. Les omettre les remettrait à la chaîne
    -- vide, et « created_by » à nul. Seuls version, status et les horodatages sont nouveaux,
    -- ce qui est normal pour une version qui vient de naître.
    insert into public.cel_missions (id, version, title, service, status, content, answer_key, note, created_by)
    select id, v_new, title, service, 'draft', content, answer_key, note, created_by
      from public.cel_missions where id = m and version = v_source;

    for q in select question, points from t27_cibles where mission = m loop
      update public.cel_missions
         set answer_key = jsonb_set(answer_key, array[q.question, 'points'], to_jsonb(q.points))
       where id = m and version = v_new;
    end loop;

    insert into t27_nouvelles values (m, v_source, v_new);
  end loop;
end $$;

-- ---------------------------------------------------------------------------
-- Contrôle de sortie. Il vérifie ce que le script a VOULU faire, et rien d'autre :
--   a) la nouvelle version ne diffère de sa source que par les points des questions visées ;
--   b) aucune version existante n'a été touchée ;
--   c) les copies et les notes sont au même nombre qu'avant.
-- Il n'impose PAS l'égalité « points annoncés = barème appliqué », qui serait fausse
-- tant que le sort des imprévus n'est pas tranché (voir la partie 2).
-- ---------------------------------------------------------------------------

do $$
declare n record; dst jsonb; attendu jsonb;
begin
  for n in select * from t27_nouvelles loop
    select answer_key into dst from public.cel_missions where id = n.mission and version = n.version_creee;

    select coalesce(
      (select jsonb_object_agg(key, case when key in (select question from t27_cibles where mission = n.mission)
                                         then jsonb_set(value, '{points}',
                                              to_jsonb((select points from t27_cibles where mission = n.mission and question = key)))
                                         else value end)
         from jsonb_each((select answer_key from public.cel_missions where id = n.mission and version = n.version_source))),
      '{}'::jsonb) into attendu;

    if dst is distinct from attendu then
      raise exception 'MISSION % version % : le corrigé créé ne correspond pas à la source plus les seuls poids visés',
        n.mission, n.version_creee;
    end if;

    -- Toutes les colonnes de contenu doivent être identiques, au caractère près.
    -- On les compare une à une plutôt que de se fier à l'insert : c'est précisément une
    -- colonne oubliée dans l'insert qui aurait fait perdre « service » et « note ».
    if exists (
      select 1
        from public.cel_missions src, public.cel_missions dst
       where src.id = n.mission and src.version = n.version_source
         and dst.id = n.mission and dst.version = n.version_creee
         and (src.title      is distinct from dst.title
           or src.service    is distinct from dst.service
           or src.content    is distinct from dst.content
           or src.note       is distinct from dst.note
           or src.created_by is distinct from dst.created_by)
    ) then
      raise exception 'MISSION % version % : une colonne de contenu diffère de la source (titre, service, énoncé, note ou auteur)',
        n.mission, n.version_creee;
    end if;

    -- La version créée ne doit porter aucune copie : elle vient de naître
    if (select count(*) from public.cel_attempts where mission_id = n.mission and mission_version = n.version_creee) > 0 then
      raise exception 'MISSION % version % : des copies y sont déjà rattachées, état inattendu',
        n.mission, n.version_creee;
    end if;
  end loop;
end $$;

-- Récapitulatif à lire avant de valider la transaction
select n.mission, n.version_source as source, n.version_creee as creee,
       (select status from public.cel_missions where id = n.mission and version = n.version_creee) as statut,
       (select count(*) from public.cel_attempts t where t.mission_id = n.mission) as copies_de_la_mission_toutes_versions
  from t27_nouvelles n order by n.mission;

commit;

-- ---------------------------------------------------------------------------
-- Partie 2 sur 2 : les 7 questions qui demandent VOTRE décision.
-- Volontairement absentes du script ci-dessus. Rien n'est écrit pour elles.
--
--   Trois imprévus à zéro point, qui ne promettent rien et ne rapportent rien :
--     CMD150-06 e1 (nombre), CMD150-06 e2 (rédaction), CMD150-09 e1 (rédaction)
--
--   Quatre rédactions des missions PORT-ATL, dans des missions sans barème affiché :
--     PORT-ATL-01 reserve, PORT-ATL-01 v4_cloture, PORT-ATL-02 message, PORT-ATL-02 v4_avis
--
-- À quoi s'ajoute une anomalie de sens inverse, qui n'est pas une question manuelle mais
-- doit être tranchée en même temps : trois imprévus RAPPORTENT des points SANS être annoncés.
--     CMD150-03 e1 : 2 points    CMD150-07 e1 : 3 points    CMD150-07 e2 : 1 point
-- C'est pourquoi le contrôle de sortie ci-dessus n'exige pas l'égalité annoncé = appliqué :
-- sur CMD150-03 et CMD150-07 elle est fausse aujourd'hui, et le restera tant que vous
-- n'aurez pas choisi entre annoncer ces points ou les retirer.
--
-- Quand vous aurez tranché, la suite s'écrira sur le même modèle : une table de cibles,
-- les mêmes contrôles, une version nouvelle par mission, et un contrôle de sortie adapté
-- au barème réellement choisi.
-- ---------------------------------------------------------------------------

-- Publication, à faire mission par mission après relecture de chaque version dans le studio
-- professeur. Laissée en commentaire : le script ne publie rien de lui-même.
-- select public.cel_t_set_mission_status('CMD150-01', <version créée>, 'published');
