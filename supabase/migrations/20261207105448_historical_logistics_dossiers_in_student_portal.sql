-- Make the existing class openings for historical logistics dossiers visible
-- in the unified portal. Keep the original mission IDs and assignment versions.
create or replace function gatl_platform.student_catalog_missions(p_student uuid, p_class uuid)
returns setof public.cel_missions
language sql stable
set search_path = ''
as $$
  select m.*
  from public.cel_missions m
  where left(m.id,5)='PORT-' and m.status='published'
    and gatl_platform.allowed(p_student,p_class,m.id)
  union all
  select m.*
  from public.cel_assignments a
  join lateral (
    select candidate.*
    from public.cel_missions candidate
    where candidate.id=a.mission_id and (
      (a.version is null and candidate.status='published')
      or (candidate.version=a.version and candidate.status in ('published','archived'))
    )
    order by candidate.version desc
    limit 1
  ) m on true
  where a.class_id=p_class and a.unlocked and left(a.mission_id,8)='CEL-LOG-';
$$;

revoke all on function gatl_platform.student_catalog_missions(uuid,uuid) from public, anon, authenticated;

CREATE OR REPLACE FUNCTION public.gatl_platform_catalog(p_token text)
 RETURNS jsonb
 LANGUAGE plpgsql
 STABLE SECURITY DEFINER
 SET search_path TO ''
AS $function$
declare s public.cel_students;
begin
  s := public.cel__student(p_token);
  return jsonb_build_object(
    'missions',coalesce((
      select jsonb_agg(jsonb_build_object('id',m.id,'version',m.version,'title',m.title,'service',m.service,
        'duration',m.content->'duration','summary',m.content->'summary','module',case when left(m.id,8)='CEL-LOG-' then to_jsonb('Dossiers de logistique historiques'::text) else m.content->'module' end,'bank',m.content->'bank') order by m.id)
      from gatl_platform.student_catalog_missions(s.id,s.class_id) m
    ),'[]'::jsonb),
    'teams',coalesce((
      select jsonb_agg(jsonb_build_object('id',t.id,'label',t.label)) from public.cel_teams t
      join public.cel_team_members tm on tm.team_id=t.id and tm.student_id=s.id
      where t.class_id=s.class_id and (select count(*) from public.cel_team_members x where x.team_id=t.id)=2
    ),'[]'::jsonb));
end;
$function$;

CREATE OR REPLACE FUNCTION public.gatl_platform_open(p_token text, p_mission text, p_version integer, p_team uuid DEFAULT NULL::uuid)
 RETURNS jsonb
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO ''
AS $function$
declare s public.cel_students; m public.cel_missions;
begin
  s := public.cel__student(p_token);
  select * into m from gatl_platform.student_catalog_missions(s.id,s.class_id)
  where id=p_mission and version=p_version;
  if not found then raise exception 'MISSION_NON_AFFECTEE' using errcode='42501'; end if;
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
