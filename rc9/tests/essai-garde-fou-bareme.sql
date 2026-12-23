-- RC9 · essai des garde-fous de barème, sur gatl-dev, en transaction annulée.
-- Aucun point de reprise n'est utilisé : « rollback to savepoint » annulerait aussi les
-- verdicts insérés dans t_res, et le rapport final arriverait vide. Chaque essai rétablit
-- donc lui-même l'état qu'il a modifié, et aucun ne dépend du précédent.
-- Verdict « OK » seulement si le code d'erreur attendu ET l'état réellement enregistré
-- correspondent tous les deux.

begin;

-- ===== A · Pose des deux garde-fous =====
-- Les deux fonctions ci-dessous sont RECOPIEES MOT POUR MOT depuis
-- rc9/migrations/20261224_28_garde_fou_bareme_A_VALIDER.sql par ce script :
--   python3 rc9/tests/construire-essai-garde-fou.py
-- Ne jamais les editer a la main ici : une divergence ferait tester autre chose
-- que ce qui sera installe. C est exactement l erreur commise le 24/12.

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

revoke all on function public.cel__bareme_inchange() from public, anon, authenticated, service_role;
revoke all on function public.cel__bareme_premiere_note() from public, anon, authenticated, service_role;

drop trigger if exists cel_grades_bareme_inchange on public.cel_grades;
drop trigger if exists cel_grades_bareme_premiere_note on public.cel_grades;
create trigger cel_grades_bareme_inchange before update of max on public.cel_grades
  for each row execute function public.cel__bareme_inchange();
create trigger cel_grades_bareme_premiere_note before insert on public.cel_grades
  for each row execute function public.cel__bareme_premiere_note();

-- ===== B · Donnees relevees AVANT tout changement de role =====
create temporary table t_ids (etiquette text primary key, copie uuid, auto_max numeric, max_initial numeric, score_initial numeric);
insert into t_ids values
  ('alpha_cmd150_v2', 'c839e6b1-5811-4054-b40e-b8ada8b9fabf', 17, 17, 13.5),   -- notee 13,5/17
  ('bravo_cmd150_v2', 'c70fc2f2-138e-482c-b03a-58efe45d2f74', 17, 17, 12),     -- notee 12/17
  ('alpha_loginv_v1', '55efadac-df05-431f-b707-83a6473b2390', 8,  null, null), -- SANS note, auto_max 8
  ('e2e_log69_v1',    'e1a1e35d-4688-4c4c-b032-169138df7e3e', 20, null, null); -- SANS note, auto_max 20

-- Controle de l'etat de depart : bareme, score ET nombre de notes. Toute divergence
-- interrompt le test, parce qu'un essai joue sur un etat inattendu ne prouve rien.
do $$ declare r record; begin
  for r in select * from t_ids loop
    if (select count(*) from public.cel_attempts t where t.id = r.copie) <> 1 then
      raise exception 'ETAT INATTENDU : copie % introuvable', r.etiquette; end if;
    if (select coalesce(max(g.max), -1) from public.cel_grades g where g.attempt_id = r.copie)
       is distinct from coalesce(r.max_initial, -1) then
      raise exception 'ETAT INATTENDU : copie %, bareme % au lieu de %', r.etiquette,
        (select coalesce(max(g.max)::text,'(aucune note)') from public.cel_grades g where g.attempt_id = r.copie),
        coalesce(r.max_initial::text,'(aucune note)'); end if;
    if (select coalesce(max(g.score), -1) from public.cel_grades g where g.attempt_id = r.copie)
       is distinct from coalesce(r.score_initial, -1) then
      raise exception 'ETAT INATTENDU : copie %, score % au lieu de %', r.etiquette,
        (select coalesce(max(g.score)::text,'(aucune note)') from public.cel_grades g where g.attempt_id = r.copie),
        coalesce(r.score_initial::text,'(aucune note)'); end if;
    if (select count(*) from public.cel_grades g where g.attempt_id = r.copie)
       <> (case when r.max_initial is null then 0 else 1 end) then
      raise exception 'ETAT INATTENDU : copie %, nombre de notes different de l''attendu', r.etiquette; end if;
    if (select coalesce(t.auto_max, -1) from public.cel_attempts t where t.id = r.copie) <> r.auto_max then
      raise exception 'ETAT INATTENDU : copie %, auto_max different de l''attendu', r.etiquette; end if;
  end loop;
  raise notice 'Etat de depart conforme pour les quatre copies.';
end $$;

create temporary table t_res (essai text primary key, attendu text, sqlstate_obtenu text, etat_apres text, verdict text);
grant select, insert, update on t_ids, t_res to anon, authenticated;

-- ===== C · ACL des fonctions internes, lues directement =====
insert into t_res
select '00 · ACL fonctions internes', 'aucun EXECUTE pour anon, authenticated, public', '-',
  coalesce((select string_agg(p.proname||' : '||coalesce(array_to_string(p.proacl,' | '),'(aucune ACL)'), ' ; ')
            from pg_proc p join pg_namespace n on n.oid=p.pronamespace
           where n.nspname='public' and p.proname in ('cel__bareme_inchange','cel__bareme_premiere_note')), '(introuvables)'),
  case when exists (select 1 from pg_proc p join pg_namespace n on n.oid=p.pronamespace
                     where n.nspname='public' and p.proname in ('cel__bareme_inchange','cel__bareme_premiere_note')
                       and (has_function_privilege('anon', p.oid, 'EXECUTE')
                         or has_function_privilege('authenticated', p.oid, 'EXECUTE')))
       then 'ECHEC — executable' else 'OK' end;

-- ===== D · Les essais =====
-- AUCUN « rollback to savepoint » : il annulerait aussi les verdicts inseres dans t_res.
-- Chaque essai qui modifie l'etat le retablit lui-meme, en declarant le temoin quand il
-- le faut. Le « rollback » final annule de toute facon l'ensemble.

-- Essai 01 · utilisateur NON autorise posant lui-meme le temoin
create temporary table t_attente (essai text, attendu text, sqlstate_obtenu text, etat_apres text, verdict text);
grant select, insert on t_attente to anon, authenticated;
set local role anon;
select set_config('request.jwt.claims', '{"role":"anon"}', true);
do $$ declare a uuid; etat text; msg text; begin
  a := 'c839e6b1-5811-4054-b40e-b8ada8b9fabf';
  perform set_config('cel.bareme_change', a::text, true);
  begin
    perform public.cel_t_grade(a, 13.5, 20, 'tentative non autorisee', true);
    insert into t_attente values ('01 · non-autorise avec temoin', 'refus d ACCES (42501)', 'aucune erreur', 'accepte', 'ECHEC — faille');
  exception when others then
    get stacked diagnostics etat = returned_sqlstate, msg = message_text;
    insert into t_attente values ('01 · non-autorise avec temoin', 'refus d ACCES (42501)', etat||' · '||left(msg,50), 'rien enregistre',
      case when etat = '42501' then 'OK — bloque par les droits'
           when etat = 'P0001' then 'A REVOIR — bloque par le declencheur, pas par les droits'
           else 'A EXAMINER' end);
  end;
  perform set_config('cel.bareme_change', '', true);
end $$;
reset role;
select set_config('request.jwt.claims','{"sub":"359801ab-a578-42e1-a4a3-afa263695a2d","role":"authenticated"}',true);
set local role authenticated;
insert into t_res select * from t_attente;

-- Essai 02 · appel direct d'une fonction interne
do $$ declare etat text; msg text; begin
  begin
    perform public.cel__bareme_inchange();
    insert into t_res values ('02 · appel direct fonction interne', 'refus (42501 / 0A000 / 42883)', 'aucune erreur', '-', 'ECHEC');
  exception when others then
    get stacked diagnostics etat = returned_sqlstate, msg = message_text;
    insert into t_res values ('02 · appel direct fonction interne', 'refus (42501 / 0A000 / 42883)', etat||' · '||left(msg,45), '-',
      case when etat in ('42501','0A000','42883') then 'OK' else 'A EXAMINER' end);
  end;
end $$;

-- Essai 03 · reenregistrement au MEME bareme (passe par on conflict do update)
do $$ declare a uuid; m numeric; sc numeric; begin
  a := 'c839e6b1-5811-4054-b40e-b8ada8b9fabf';
  perform public.cel_t_grade(a, 13.5, 17, 'meme bareme', true);
  select g.max, g.score into m, sc from public.cel_grades g where g.attempt_id=a;
  insert into t_res values ('03 · reenregistrement 13,5/17', 'accepte, etat inchange', '-', sc::text||'/'||m::text,
    case when m=17 and sc=13.5 then 'OK' else 'ECHEC' end);
end $$;

-- Essai 04 · changement NON declare
do $$ declare a uuid; etat text; msg text; m numeric; sc numeric; begin
  a := 'c839e6b1-5811-4054-b40e-b8ada8b9fabf';
  begin
    perform public.cel_t_grade(a, 13.5, 20, 'en douce', true);
    insert into t_res values ('04 · 13,5/20 non declare', 'refus NOTE (P0001)', 'aucune erreur', 'accepte', 'ECHEC');
  exception when others then
    get stacked diagnostics etat = returned_sqlstate, msg = message_text;
    select g.max, g.score into m, sc from public.cel_grades g where g.attempt_id=a;
    insert into t_res values ('04 · 13,5/20 non declare', 'refus NOTE (P0001)', etat||' · '||left(msg,55),
      sc::text||'/'||m::text, case when etat='P0001' and msg like 'BAREME_DIFFERENT%' and m=17 and sc=13.5 then 'OK' else 'A EXAMINER' end);
  end;
end $$;

-- Essai 05 · changement DECLARE, puis retablissement
do $$ declare a uuid; m numeric; begin
  a := 'c839e6b1-5811-4054-b40e-b8ada8b9fabf';
  perform set_config('cel.bareme_change', a::text, true);
  perform public.cel_t_grade(a, 13.5, 20, 'assume', true);
  select g.max into m from public.cel_grades g where g.attempt_id=a;
  insert into t_res values ('05 · 13,5/20 declare', 'accepte, bareme 20', '-', 'bareme '||m::text,
    case when m=20 then 'OK — temoin honore malgre les deux declencheurs' else 'ECHEC' end);
  perform set_config('cel.bareme_change', a::text, true);           -- retablissement
  perform public.cel_t_grade(a, 13.5, 17, 'Essai de recette du 23/12 : note a demi-point. Donnee fictive.', true);
end $$;

-- Essai 06 · DEUXIEME changement apres consommation du temoin
do $$ declare a uuid; etat text; msg text; m numeric; begin
  a := 'c839e6b1-5811-4054-b40e-b8ada8b9fabf';
  perform set_config('cel.bareme_change', a::text, true);
  perform public.cel_t_grade(a, 13.5, 20, 'premier changement', true);
  begin
    perform public.cel_t_grade(a, 13.5, 25, 'deuxieme changement', true);
    select g.max into m from public.cel_grades g where g.attempt_id=a;
    insert into t_res values ('06 · 2e changement, temoin consomme', 'refus NOTE (P0001)', 'aucune erreur',
      'bareme passe a '||m::text, 'ECHEC — temoin non consomme');
  exception when others then
    get stacked diagnostics etat = returned_sqlstate, msg = message_text;
    select g.max into m from public.cel_grades g where g.attempt_id=a;
    insert into t_res values ('06 · 2e changement, temoin consomme', 'refus NOTE (P0001)', etat||' · '||left(msg,50),
      'bareme reste '||m::text, case when etat='P0001' and m=20 then 'OK — usage unique' else 'A EXAMINER' end);
  end;
  perform set_config('cel.bareme_change', a::text, true);           -- retablissement
  perform public.cel_t_grade(a, 13.5, 17, 'Essai de recette du 23/12 : note a demi-point. Donnee fictive.', true);
end $$;

-- Essai 07 · temoin d'une copie utilise sur UNE AUTRE copie
do $$ declare a uuid; b uuid; etat text; msg text; m numeric; sc numeric; begin
  a := 'c839e6b1-5811-4054-b40e-b8ada8b9fabf';
  b := 'c70fc2f2-138e-482c-b03a-58efe45d2f74';
  perform set_config('cel.bareme_change', a::text, true);
  begin
    perform public.cel_t_grade(b, 12, 25, 'autre copie', true);
    select g.max into m from public.cel_grades g where g.attempt_id=b;
    insert into t_res values ('07 · temoin d une copie sur une autre', 'refus NOTE (P0001)', 'aucune erreur',
      'bareme passe a '||m::text, 'ECHEC — autorisation trop large');
  exception when others then
    get stacked diagnostics etat = returned_sqlstate, msg = message_text;
    select g.max, g.score into m, sc from public.cel_grades g where g.attempt_id=b;
    insert into t_res values ('07 · temoin d une copie sur une autre', 'refus NOTE (P0001)', etat||' · '||left(msg,50),
      sc::text||'/'||m::text, case when etat='P0001' and m=17 and sc=12 then 'OK — autorisation nominative' else 'A EXAMINER' end);
  end;
  perform set_config('cel.bareme_change', '', true);
end $$;

-- Essai 08 · PREMIERE note AU bareme de la copie, sur une copie reellement sans note
do $$ declare a uuid; m numeric; begin
  a := '55efadac-df05-431f-b707-83a6473b2390';     -- LOG-INV-01, auto_max 8, sans note
  perform public.cel_t_grade(a, 6, 8, 'premiere note au bon bareme', false);
  select g.max into m from public.cel_grades g where g.attempt_id=a;
  insert into t_res values ('08 · premiere note au bareme de la copie', 'accepte, bareme 8', '-', 'bareme '||m::text,
    case when m=8 then 'OK' else 'ECHEC' end);
  -- Retablissement : on retire la note qu'on vient de creer. La suppression dans
  -- l'historique peut etre refusee par les droits ; cela ne doit pas faire echouer l'essai,
  -- et le « rollback » final s'en charge de toute facon.
  delete from public.cel_grades where attempt_id=a;
  begin delete from public.cel_grade_history where attempt_id=a; exception when others then null; end;
end $$;

-- Essai 09 · PREMIERE note AVEC UN MAUVAIS bareme
do $$ declare a uuid; etat text; msg text; n int; begin
  a := '55efadac-df05-431f-b707-83a6473b2390';
  begin
    perform public.cel_t_grade(a, 12, 20, 'premiere note au mauvais bareme', false);
    select count(*) into n from public.cel_grades g where g.attempt_id=a;
    insert into t_res values ('09 · premiere note au mauvais bareme', 'refus NOTE (P0001)', 'aucune erreur',
      n||' note(s) creee(s) alors que auto_max = 8', 'ECHEC — premiere note non protegee');
    delete from public.cel_grades where attempt_id=a;
    begin delete from public.cel_grade_history where attempt_id=a; exception when others then null; end;
  exception when others then
    get stacked diagnostics etat = returned_sqlstate, msg = message_text;
    select count(*) into n from public.cel_grades g where g.attempt_id=a;
    insert into t_res values ('09 · premiere note au mauvais bareme', 'refus NOTE (P0001)', etat||' · '||left(msg,55),
      n||' note(s) en base', case when etat='P0001' and msg like 'BAREME_PREMIERE_NOTE%' and n=0 then 'OK' else 'A EXAMINER' end);
  end;
end $$;

-- Essai 10 · PREMIERE note au mauvais bareme, mais DECLAREE
do $$ declare a uuid; m numeric; begin
  a := '55efadac-df05-431f-b707-83a6473b2390';
  perform set_config('cel.bareme_change', a::text, true);
  perform public.cel_t_grade(a, 12, 20, 'premiere note declaree', false);
  select g.max into m from public.cel_grades g where g.attempt_id=a;
  insert into t_res values ('10 · premiere note declaree', 'accepte, bareme 20 malgre auto_max 8', '-', 'bareme '||m::text,
    case when m=20 then 'OK' else 'ECHEC' end);
  delete from public.cel_grades where attempt_id=a;
    begin delete from public.cel_grade_history where attempt_id=a; exception when others then null; end;
end $$;

-- Essai 11 · bareme automatique ABSENT : refus explicite, et non une simple notice
do $$ declare a uuid; etat text; msg text; n int; begin
  a := '55efadac-df05-431f-b707-83a6473b2390';
  update public.cel_attempts set auto_max = null where id = a;    -- cas fabrique, annule plus bas
  begin
    perform public.cel_t_grade(a, 12, 20, 'bareme non verifiable', false);
    select count(*) into n from public.cel_grades g where g.attempt_id=a;
    insert into t_res values ('11 · bareme automatique absent', 'refus NOTE (P0001)', 'aucune erreur',
      n||' note(s) creee(s)', 'ECHEC — une notice ne protege rien');
    delete from public.cel_grades where attempt_id=a;
    begin delete from public.cel_grade_history where attempt_id=a; exception when others then null; end;
  exception when others then
    get stacked diagnostics etat = returned_sqlstate, msg = message_text;
    select count(*) into n from public.cel_grades g where g.attempt_id=a;
    insert into t_res values ('11 · bareme automatique absent', 'refus NOTE (P0001)', etat||' · '||left(msg,55),
      n||' note(s) en base', case when etat='P0001' and msg like 'BAREME_NON_VERIFIABLE%' and n=0 then 'OK — refus explicite' else 'A EXAMINER' end);
  end;
  update public.cel_attempts set auto_max = 8 where id = a;       -- retablissement
end $$;

-- Essai 12 · second parcours de notation, gatl_t_grade_set
do $$ declare etat text; msg text; v1 numeric; v2 numeric; a1 numeric; a2 numeric; begin
  select g.max into v1 from public.cel_grades g where g.attempt_id='20441487-ad38-4a25-8785-4443de7607f4';
  select g.max into v2 from public.cel_grades g where g.attempt_id='c839e6b1-5811-4054-b40e-b8ada8b9fabf';
  begin
    perform public.gatl_t_grade_set('a66136ef-042f-4c6e-b483-e53a0c8bf5d7'::uuid,
      'ffdf7776-0d16-4fd9-a702-e2e0e8e44f43'::uuid, 'CMD150-09', 13.5, 20, 'parcours copie papier', '{}'::jsonb, 'copie papier');
    select g.max into a1 from public.cel_grades g where g.attempt_id='20441487-ad38-4a25-8785-4443de7607f4';
    select g.max into a2 from public.cel_grades g where g.attempt_id='c839e6b1-5811-4054-b40e-b8ada8b9fabf';
    insert into t_res values ('12 · gatl_t_grade_set, bareme 20', 'refus NOTE (P0001)', 'aucune erreur',
      'copie v1 : '||coalesce(v1::text,'nul')||' -> '||coalesce(a1::text,'nul')||' ; copie v2 : '||coalesce(v2::text,'nul')||' -> '||coalesce(a2::text,'nul'),
      'ECHEC — second parcours non couvert');
  exception when others then
    get stacked diagnostics etat = returned_sqlstate, msg = message_text;
    select g.max into a1 from public.cel_grades g where g.attempt_id='20441487-ad38-4a25-8785-4443de7607f4';
    select g.max into a2 from public.cel_grades g where g.attempt_id='c839e6b1-5811-4054-b40e-b8ada8b9fabf';
    insert into t_res values ('12 · gatl_t_grade_set, bareme 20', 'refus NOTE (P0001)', etat||' · '||left(msg,55),
      'v1 reste '||coalesce(a1::text,'nul')||', v2 reste '||coalesce(a2::text,'nul'),
      case when etat='P0001' and msg like 'BAREME%' and a1 is not distinct from v1 and a2 is not distinct from v2
           then 'OK — les deux parcours sont couverts' else 'A EXAMINER' end);
  end;
end $$;

-- ===== E · Rapport : les douze essais doivent tous y figurer =====
select essai, attendu, sqlstate_obtenu, etat_apres, verdict from t_res order by essai;
select count(*) as essais_rapportes,
       count(*) filter (where verdict like 'OK%') as ok,
       count(*) filter (where verdict not like 'OK%') as a_examiner,
       case when count(*) = 13 then 'complet' else 'INCOMPLET — un essai manque au rapport' end as couverture
  from t_res;

-- ===== F · Etat relu avant annulation =====
select 'alpha CMD150-09 v2' as copie, g.score::text||'/'||g.max::text as note
  from public.cel_grades g where g.attempt_id='c839e6b1-5811-4054-b40e-b8ada8b9fabf'
union all select 'bravo CMD150-09 v2', g.score::text||'/'||g.max::text
  from public.cel_grades g where g.attempt_id='c70fc2f2-138e-482c-b03a-58efe45d2f74'
union all select 'alpha LOG-INV-01 (doit etre sans note)',
  coalesce((select g.score::text from public.cel_grades g where g.attempt_id='55efadac-df05-431f-b707-83a6473b2390'), 'aucune note')
union all select 'auto_max de LOG-INV-01',
  (select coalesce(t.auto_max::text,'(absent)') from public.cel_attempts t where t.id='55efadac-df05-431f-b707-83a6473b2390')
union all select 'notes en base', (select count(*)::text from public.cel_grades);

rollback;
