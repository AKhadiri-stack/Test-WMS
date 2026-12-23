-- RC9 lot 9 · migration 24 : garder l'accès d'un élève à ses copies d'une version antérieure.
--
-- Problème corrigé. Quand une classe passe à une nouvelle version d'une mission, le catalogue
-- de l'élève ne propose plus que cette version. Sa copie précédente, sa note et sa correction
-- existent toujours en base mais deviennent inatteignables : le bouton redevient « Ouvrir
-- l'exercice » et la note publiée disparaît.
--
-- Deux ajustements, tous deux strictement limités aux copies de l'élève concerné :
--   1. gatl_platform_open accepte une version hors catalogue SI et SEULEMENT SI l'élève, ou
--      son binôme, possède déjà une copie sur cette version de cette mission ;
--   2. cel_load_attempt accepte une version facultative, pour charger la bonne copie quand
--      l'élève ouvre explicitement une version antérieure.
--
-- Aucune copie, aucune note et aucun corrigé ne sont modifiés. Aucun droit n'est élargi :
-- un élève sans copie sur une version n'y accède pas.
--
-- Retour arrière : rc9/migrations/retour-arriere/annuler-24-acces-copies.sql

create or replace function public.gatl_platform_open(p_token text, p_mission text, p_version integer, p_team uuid default null)
 returns jsonb
 language plpgsql
 security definer
 set search_path to ''
as $function$
declare s public.cel_students; m public.cel_missions;
begin
  s := public.cel__student(p_token);
  select * into m from gatl_platform.student_catalog_missions(s.id, s.class_id)
   where id = p_mission and version = p_version;
  if not found then
    -- L'élève garde l'accès à la version sur laquelle il a déjà travaillé.
    select * into m from public.cel_missions mm
     where mm.id = p_mission and mm.version = p_version
       and exists (select 1 from public.cel_attempts t
                    where t.mission_id = p_mission and t.mission_version = p_version
                      and (t.student_id = s.id
                           or t.team_id in (select tm.team_id from public.cel_team_members tm
                                             where tm.student_id = s.id)));
    if not found then raise exception 'MISSION_NON_AFFECTEE' using errcode='42501'; end if;
  end if;
  if p_team is not null and (
    not exists(select 1 from public.cel_teams t join public.cel_team_members x on x.team_id=t.id where t.id=p_team and t.class_id=s.class_id and x.student_id=s.id)
    or (select count(*) from public.cel_team_members where team_id=p_team) <> 2
    or exists(select 1 from public.cel_team_members x where x.team_id=p_team and left(p_mission,5)='PORT-' and not gatl_platform.allowed(x.student_id,s.class_id,p_mission))
  ) then raise exception 'BINOME_NON_AFFECTE' using errcode='42501'; end if;
  insert into gatl_platform.visits(student_id,mission_id,class_id) values(s.id,p_mission,s.class_id)
  on conflict(student_id,mission_id) do update set
    views=gatl_platform.visits.views+case when gatl_platform.visits.last_at < now()-interval '10 seconds' then 1 else 0 end,
    last_at=now();
  return m.content || jsonb_build_object('id',m.id,'version',m.version);
end;
$function$;

create or replace function public.cel_load_attempt(p_token text, p_mission text, p_team uuid default null, p_version integer default null)
 returns jsonb
 language plpgsql
 stable security definer
 set search_path to 'public'
as $function$
declare s public.cel_students; ok text; t public.cel_attempts;
begin
  s := public.cel__student(p_token);
  ok := public.cel__owner(s.id, p_team);
  select * into t from public.cel_attempts
   where owner_key = ok and mission_id = p_mission
     and (p_version is null or mission_version = p_version)
   order by (status <> 'submitted') desc, updated_at desc limit 1;
  if not found then return null; end if;
  return jsonb_build_object('id', t.id, 'mission_id', t.mission_id, 'mission_version', t.mission_version,
    'answers', t.answers, 'current_step', t.current_step, 'steps_done', t.steps_done, 'status', t.status,
    'rev', t.rev, 'updated_at', t.updated_at, 'submitted_at', t.submitted_at);
end $function$;
