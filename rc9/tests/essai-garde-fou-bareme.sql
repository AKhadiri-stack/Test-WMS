-- RC9 · essai des garde-fous de barème, sur gatl-dev, en transaction annulée.
-- Chaque essai est isolé par un point de reprise : il part de l'état initial et y revient,
-- donc aucun essai ne dépend du précédent.
-- Verdict « OK » seulement si le code d'erreur attendu ET l'état réellement enregistré
-- correspondent tous les deux.

begin;

-- ===== A · Pose des deux garde-fous =====
create or replace function public.cel__bareme_inchange() returns trigger language plpgsql as $function$
begin
  if new.max is distinct from old.max then
    if coalesce(current_setting('cel.bareme_change', true), '') = old.attempt_id::text then
      raise notice 'BAREME_CHANGE assume : copie %, bareme % -> %', old.attempt_id, old.max, new.max;
      perform set_config('cel.bareme_change', '', true);
    else
      raise exception 'BAREME_DIFFERENT : copie notee sur %, l''enregistrement propose %.',
        old.max, new.max using errcode = 'P0001';
    end if;
  end if;
  return new;
end $function$;

create or replace function public.cel__bareme_premiere_note() returns trigger language plpgsql as $function$
declare auto numeric;
begin
  -- cel_t_grade enregistre par « insert ... on conflict do update » : les deux declencheurs
  -- se declenchent. Si une note existe deja, ce controle n'a rien a faire ici, et surtout
  -- il ne doit pas consommer le temoin avant le declencheur de modification.
  if exists (select 1 from public.cel_grades g where g.attempt_id = new.attempt_id) then return new; end if;
  select t.auto_max into auto from public.cel_attempts t where t.id = new.attempt_id;
  if auto is null then
    raise notice 'BAREME_NON_VERIFIABLE : copie %, aucun bareme automatique ; note posee sur % sans controle', new.attempt_id, new.max;
    return new;
  end if;
  if auto = 0 then
    raise notice 'BAREME_NON_VERIFIABLE : copie %, bareme automatique nul ; note posee sur % sans controle', new.attempt_id, new.max;
    return new;
  end if;
  if new.max = auto then return new; end if;
  if coalesce(current_setting('cel.bareme_change', true), '') = new.attempt_id::text then
    raise notice 'BAREME_PREMIERE_NOTE assume : auto %, note sur %', auto, new.max;
    perform set_config('cel.bareme_change', '', true);
    return new;
  end if;
  raise exception 'BAREME_PREMIERE_NOTE : bareme automatique %, la note propose %.', auto, new.max
    using errcode = 'P0001';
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

-- Controle que l'etat de depart est bien celui-la, sinon on arrete tout.
do $$ declare r record; begin
  for r in select * from t_ids loop
    if (select count(*) from public.cel_attempts t where t.id = r.copie) <> 1 then
      raise exception 'ETAT INATTENDU : copie % introuvable', r.etiquette; end if;
    if (select coalesce(max(g.max), -1) from public.cel_grades g where g.attempt_id = r.copie)
       is distinct from coalesce(r.max_initial, -1) then
      raise exception 'ETAT INATTENDU : copie %, bareme en base different de l''attendu', r.etiquette; end if;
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

-- ===== D · Essai 1 · utilisateur NON autorise posant lui-meme le temoin =====
savepoint e1;
set local role anon;
select set_config('request.jwt.claims', '{"role":"anon"}', true);
do $$ declare a uuid; etat text; msg text; apres text; begin
  select copie into a from t_ids where etiquette='alpha_cmd150_v2';
  perform set_config('cel.bareme_change', a::text, true);
  begin
    perform public.cel_t_grade(a, 13.5, 20, 'tentative non autorisee', true);
    insert into t_res values ('01 · non-autorise avec temoin', 'refus d ACCES (42501)', 'aucune erreur', 'accepte', 'ECHEC — faille');
  exception when others then
    get stacked diagnostics etat = returned_sqlstate, msg = message_text;
    insert into t_res values ('01 · non-autorise avec temoin', 'refus d ACCES (42501)', etat||' · '||left(msg,55), 'non enregistre',
      case when etat = '42501' then 'OK — bloque par les droits, pas par le declencheur'
           when etat = 'P0001' then 'A REVOIR — bloque par le declencheur, donc les droits ne suffisaient pas'
           else 'A EXAMINER' end);
  end;
  perform set_config('cel.bareme_change', '', true);
end $$;
reset role;
rollback to savepoint e1;

-- ===== E · Role professeur =====
select set_config('request.jwt.claims','{"sub":"359801ab-a578-42e1-a4a3-afa263695a2d","role":"authenticated"}',true);
set local role authenticated;

-- Essai 2 · appel direct d'une fonction interne
savepoint e2;
do $$ declare etat text; msg text; begin
  begin
    perform public.cel__bareme_inchange();
    insert into t_res values ('02 · appel direct fonction interne', 'refus (42501 / 0A000 / 42883)', 'aucune erreur', '-', 'ECHEC');
  exception when others then
    get stacked diagnostics etat = returned_sqlstate, msg = message_text;
    insert into t_res values ('02 · appel direct fonction interne', 'refus (42501 / 0A000 / 42883)', etat||' · '||left(msg,50), '-',
      case when etat in ('42501','0A000','42883') then 'OK' else 'A EXAMINER' end);
  end;
end $$;
rollback to savepoint e2;

-- Essai 3 · reenregistrement au MEME bareme (passe par on conflict do update)
savepoint e3;
do $$ declare a uuid; m numeric; sc numeric; begin
  select copie into a from t_ids where etiquette='alpha_cmd150_v2';
  perform public.cel_t_grade(a, 13.5, 17, 'meme bareme', true);
  select g.max, g.score into m, sc from public.cel_grades g where g.attempt_id=a;
  insert into t_res values ('03 · reenregistrement 13,5/17', 'accepte, etat inchange 13,5/17', '-',
    sc::text||'/'||m::text, case when m=17 and sc=13.5 then 'OK' else 'ECHEC — etat different de l attendu' end);
end $$;
rollback to savepoint e3;

-- Essai 4 · changement de bareme NON declare
savepoint e4;
do $$ declare a uuid; etat text; msg text; m numeric; begin
  select copie into a from t_ids where etiquette='alpha_cmd150_v2';
  begin
    perform public.cel_t_grade(a, 13.5, 20, 'en douce', true);
    insert into t_res values ('04 · 13,5/20 non declare', 'refus NOTE (P0001)', 'aucune erreur', 'accepte', 'ECHEC');
  exception when others then
    get stacked diagnostics etat = returned_sqlstate, msg = message_text;
    select g.max into m from public.cel_grades g where g.attempt_id=a;
    insert into t_res values ('04 · 13,5/20 non declare', 'refus NOTE (P0001)', etat||' · '||left(msg,60),
      'bareme reste '||coalesce(m::text,'(nul)'),
      case when etat='P0001' and msg like 'BAREME_DIFFERENT%' and m=17 then 'OK' else 'A EXAMINER' end);
  end;
end $$;
rollback to savepoint e4;

-- Essai 5 · changement DECLARE pour cette copie, via on conflict do update
savepoint e5;
do $$ declare a uuid; m numeric; sc numeric; begin
  select copie into a from t_ids where etiquette='alpha_cmd150_v2';
  perform set_config('cel.bareme_change', a::text, true);
  perform public.cel_t_grade(a, 13.5, 20, 'assume', true);
  select g.max, g.score into m, sc from public.cel_grades g where g.attempt_id=a;
  insert into t_res values ('05 · 13,5/20 declare', 'accepte, bareme 20', '-', sc::text||'/'||m::text,
    case when m=20 and sc=13.5 then 'OK — temoin honore malgre les deux declencheurs' else 'ECHEC' end);
end $$;
rollback to savepoint e5;

-- Essai 6 · DEUXIEME changement apres consommation du temoin
savepoint e6;
do $$ declare a uuid; etat text; msg text; m numeric; begin
  select copie into a from t_ids where etiquette='alpha_cmd150_v2';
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
    insert into t_res values ('06 · 2e changement, temoin consomme', 'refus NOTE (P0001)', etat||' · '||left(msg,55),
      'bareme reste '||m::text, case when etat='P0001' and m=20 then 'OK — autorisation a usage unique' else 'A EXAMINER' end);
  end;
end $$;
rollback to savepoint e6;

-- Essai 7 · temoin d'une copie utilise sur UNE AUTRE copie
savepoint e7;
do $$ declare a uuid; b uuid; etat text; msg text; m numeric; begin
  select copie into a from t_ids where etiquette='alpha_cmd150_v2';
  select copie into b from t_ids where etiquette='bravo_cmd150_v2';
  perform set_config('cel.bareme_change', a::text, true);
  begin
    perform public.cel_t_grade(b, 12, 25, 'autre copie', true);
    select g.max into m from public.cel_grades g where g.attempt_id=b;
    insert into t_res values ('07 · temoin d une copie sur une autre', 'refus NOTE (P0001)', 'aucune erreur',
      'bareme passe a '||m::text, 'ECHEC — autorisation trop large');
  exception when others then
    get stacked diagnostics etat = returned_sqlstate, msg = message_text;
    select g.max into m from public.cel_grades g where g.attempt_id=b;
    insert into t_res values ('07 · temoin d une copie sur une autre', 'refus NOTE (P0001)', etat||' · '||left(msg,55),
      'bareme reste '||m::text, case when etat='P0001' and m=17 then 'OK — autorisation nominative' else 'A EXAMINER' end);
  end;
  perform set_config('cel.bareme_change', '', true);
end $$;
rollback to savepoint e7;

-- Essai 8 · PREMIERE note AU bareme de la copie, sur une copie reellement sans note
savepoint e8;
do $$ declare a uuid; auto numeric; m numeric; begin
  select copie, auto_max into a, auto from t_ids where etiquette='alpha_loginv_v1';
  perform public.cel_t_grade(a, 6, auto, 'premiere note au bon bareme', false);
  select g.max into m from public.cel_grades g where g.attempt_id=a;
  insert into t_res values ('08 · premiere note au bareme de la copie', 'accepte, bareme = auto_max', '-',
    'bareme '||m::text||' pour auto_max '||auto::text, case when m=auto then 'OK' else 'ECHEC' end);
end $$;
rollback to savepoint e8;

-- Essai 9 · PREMIERE note AVEC UN MAUVAIS bareme, sans suppression d'aucune note
savepoint e9;
do $$ declare a uuid; auto numeric; etat text; msg text; n int; begin
  select copie, auto_max into a, auto from t_ids where etiquette='alpha_loginv_v1';
  begin
    perform public.cel_t_grade(a, 12, 20, 'premiere note au mauvais bareme', false);
    select count(*) into n from public.cel_grades g where g.attempt_id=a;
    insert into t_res values ('09 · premiere note au mauvais bareme', 'refus NOTE (P0001)', 'aucune erreur',
      n||' note(s) creee(s) alors que auto_max = '||auto::text, 'ECHEC — premiere note non protegee');
  exception when others then
    get stacked diagnostics etat = returned_sqlstate, msg = message_text;
    select count(*) into n from public.cel_grades g where g.attempt_id=a;
    insert into t_res values ('09 · premiere note au mauvais bareme', 'refus NOTE (P0001)', etat||' · '||left(msg,55),
      n||' note(s) en base', case when etat='P0001' and msg like 'BAREME_PREMIERE_NOTE%' and n=0 then 'OK' else 'A EXAMINER' end);
  end;
end $$;
rollback to savepoint e9;

-- Essai 10 · PREMIERE note au mauvais bareme, mais DECLAREE
savepoint e10;
do $$ declare a uuid; auto numeric; m numeric; begin
  select copie, auto_max into a, auto from t_ids where etiquette='alpha_loginv_v1';
  perform set_config('cel.bareme_change', a::text, true);
  perform public.cel_t_grade(a, 12, 20, 'premiere note declaree', false);
  select g.max into m from public.cel_grades g where g.attempt_id=a;
  insert into t_res values ('10 · premiere note declaree', 'accepte, bareme 20 malgre auto_max '||auto::text, '-',
    'bareme '||m::text, case when m=20 then 'OK' else 'ECHEC' end);
end $$;
rollback to savepoint e10;

-- Essai 11 · second parcours de notation, gatl_t_grade_set : quelle copie vise-t-il ?
savepoint e11;
do $$ declare etat text; msg text; v1 numeric; v2 numeric; cible text; begin
  select g.max into v1 from public.cel_grades g where g.attempt_id='20441487-ad38-4a25-8785-4443de7607f4';
  select g.max into v2 from public.cel_grades g where g.attempt_id='c839e6b1-5811-4054-b40e-b8ada8b9fabf';
  begin
    perform public.gatl_t_grade_set('a66136ef-042f-4c6e-b483-e53a0c8bf5d7'::uuid,
      'ffdf7776-0d16-4fd9-a702-e2e0e8e44f43'::uuid, 'CMD150-09', 13.5, 20, 'parcours copie papier', '{}'::jsonb, 'copie papier');
    select case when (select g.max from public.cel_grades g where g.attempt_id='20441487-ad38-4a25-8785-4443de7607f4') is distinct from v1
                then 'version 1 (bareme 9)'
                when (select g.max from public.cel_grades g where g.attempt_id='c839e6b1-5811-4054-b40e-b8ada8b9fabf') is distinct from v2
                then 'version 2 (bareme 17)' else 'aucune copie modifiee' end into cible;
    insert into t_res values ('11 · gatl_t_grade_set, bareme 20', 'refus NOTE (P0001)', 'aucune erreur',
      'copie touchee : '||cible, 'ECHEC — second parcours non couvert');
  exception when others then
    get stacked diagnostics etat = returned_sqlstate, msg = message_text;
    insert into t_res values ('11 · gatl_t_grade_set, bareme 20', 'refus NOTE (P0001)', etat||' · '||left(msg,70),
      'baremes inchanges : v1='||coalesce(v1::text,'nul')||', v2='||coalesce(v2::text,'nul'),
      case when etat='P0001' and msg like 'BAREME%' then 'OK — les deux parcours sont couverts' else 'A EXAMINER' end);
  end;
end $$;
rollback to savepoint e11;

-- Essai 12 · bareme automatique absent ou nul : aucune copie fictive n'est dans ce cas.
insert into t_res values ('12 · bareme automatique absent ou nul', 'notice BAREME_NON_VERIFIABLE, note acceptee', '-',
  'aucune copie fictive avec auto_max nul ou absent : branche NON EXECUTEE, verifiee par lecture du code seulement',
  'NON TESTE');

select essai, attendu, sqlstate_obtenu, etat_apres, verdict from t_res order by essai;

rollback;
