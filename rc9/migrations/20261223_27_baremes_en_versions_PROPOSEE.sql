-- RC9 · barèmes corrigés publiés en VERSIONS DISTINCTES, sans modifier aucune version en place.
-- NON APPLIQUÉE. Remplace la migration 22, qui modifiait la version 1 directement.
--
-- Principe : pour chacune des 11 missions concernées, créer une version N+1 identique à la
-- version publiée, dont le seul changement est le poids de la question rédigée, puis la publier.
-- Les copies déjà remises restent rattachées à leur version et gardent leur barème.
-- Aucune classe n'est basculée ici : l'affectation reste sur la version actuelle tant que
-- vous ne décidez pas de la changer, mission par mission.
--
-- PRÉREQUIS BLOQUANT : ne pas exécuter ce script tant que le correctif d'accès aux copies
-- d'une version antérieure (migrations 24, 25 et 26 + code RC9) n'est pas en place et validé.
-- Sans lui, basculer une classe fait disparaître de la vue élève ses copies déjà remises.

begin;

do $$
declare
  cible record;
  v_source int;
  v_cible int;
  contenu jsonb;
  corrige jsonb;
  annonce numeric;
  applique numeric;
begin
  for cible in
    select * from (values
      ('CMD150-01','q5',6),  ('CMD150-02','q7',5),  ('CMD150-03','q8',5),
      ('CMD150-04','q5',5),  ('CMD150-06','q6',5),  ('CMD150-07','q2',3),
      ('CMD150-09','q5',8),  ('ECO-CONTRAT-01','q4',3), ('ECO-CONTRAT-01','q6',5),
      ('LOG-INV-01','q4',4), ('RH-ACCUEIL-01','q5',5)
    ) as t(mission, question, points)
  loop
    -- Version publiée la plus récente comme source
    select max(version) into v_source from public.cel_missions
     where id = cible.mission and status = 'published';
    if v_source is null then
      raise exception 'MISSION % : aucune version publiée', cible.mission;
    end if;

    select content, answer_key into contenu, corrige from public.cel_missions
     where id = cible.mission and version = v_source;

    -- La question doit exister dans le corrigé et y être marquée « notée à la main »
    if corrige -> cible.question is null then
      raise exception 'MISSION % : la question % est absente du corrigé', cible.mission, cible.question;
    end if;
    if not coalesce((corrige -> cible.question ->> 'manual')::boolean, false) then
      raise exception 'MISSION % : la question % n''est pas une question manuelle', cible.mission, cible.question;
    end if;

    -- Une version N+1 peut déjà exister (essai antérieur) : on la complète au lieu d'en créer une autre
    select max(version) into v_cible from public.cel_missions
     where id = cible.mission and version > v_source;
    if v_cible is null then
      v_cible := v_source + 1;
      insert into public.cel_missions (id, version, title, status, content, answer_key)
      select id, v_cible, title, 'draft', content, answer_key
        from public.cel_missions where id = cible.mission and version = v_source;
    end if;

    update public.cel_missions
       set answer_key = jsonb_set(answer_key, array[cible.question, 'points'], to_jsonb(cible.points))
     where id = cible.mission and version = v_cible;
  end loop;
end $$;

-- Contrôle : sur chaque version nouvellement écrite, les points annoncés doivent désormais
-- égaler le barème appliqué. Toute divergence annule la transaction entière.
do $$
declare r record; annonce numeric; applique numeric;
begin
  for r in select distinct m.id, max(m.version) as v from public.cel_missions m
            where m.id in ('CMD150-01','CMD150-02','CMD150-03','CMD150-04','CMD150-06',
                           'CMD150-07','CMD150-09','ECO-CONTRAT-01','LOG-INV-01','RH-ACCUEIL-01')
            group by m.id
  loop
    select coalesce(sum(case when (q->>'points') is not null and (q->>'points')::numeric > 0
                             then (q->>'points')::numeric else 0 end), 0)
      into annonce
      from public.cel_missions m,
           lateral jsonb_array_elements(coalesce(m.content->'steps','[]'::jsonb)) st,
           lateral jsonb_array_elements(coalesce(st->'questions','[]'::jsonb)) q
     where m.id = r.id and m.version = r.v;

    select sum(coalesce((e.value->>'points')::numeric, 1)) into applique
      from public.cel_missions m, lateral jsonb_each(coalesce(m.answer_key,'{}'::jsonb)) e
     where m.id = r.id and m.version = r.v;

    if annonce <> applique then
      raise exception 'MISSION % version % : annoncé % ≠ appliqué %', r.id, r.v, annonce, applique;
    end if;
  end loop;
end $$;

commit;

-- Publication, à faire mission par mission après relecture de chaque nouvelle version
-- dans le studio professeur. Volontairement laissé en commentaire.
-- select public.cel_t_set_mission_status('CMD150-01', 2, 'published');
-- …

-- ---------------------------------------------------------------------------
-- RÉSERVES À LEVER AVANT TOUTE EXÉCUTION (ajoutées le 23/12 à 21 h)
--
-- 1. Versions déjà existantes. Le bloc ci-dessus réutilise la version N+1 si elle existe
--    déjà, mais il la modifie sans vérifier son statut ni son contenu. Sur gatl-dev, des
--    versions 2 d'essai existent pour CMD150-09 et CEL-LOG-69, dont l'une porte déjà des
--    copies remises et notées. Il faut décider explicitement : réutiliser ces versions
--    d'essai, ou créer une version 3 au-dessus. En l'état le script écraserait des points
--    sur une version portant des copies, ce qui est exactement ce qu'il prétend éviter.
--
-- 2. Écarts de barème des imprévus. Le contrôle de sortie exige annoncé = appliqué, mais
--    trois imprévus rapportent des points sans être annoncés (CMD150-03 e1 pour 2 points,
--    CMD150-07 e1 et e2 pour 3 et 1 point). Sur ces deux missions le contrôle échouera donc
--    et annulera toute la transaction, alors même que la correction des rédactions est bonne.
--    Il faut d'abord trancher le sort des imprévus, puis adapter le contrôle pour les traiter
--    à part au lieu de les confondre avec les points annoncés des questions.
--
-- Tant que ces deux points ne sont pas tranchés, ce script ne doit pas être exécuté.
-- ---------------------------------------------------------------------------
