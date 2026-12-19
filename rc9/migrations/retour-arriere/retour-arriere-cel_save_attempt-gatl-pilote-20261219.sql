CREATE OR REPLACE FUNCTION public.cel_save_attempt(p_token text, p_mission text, p_version integer, p_team uuid, p_answers jsonb, p_step integer, p_steps_done jsonb, p_base_rev integer)
 RETURNS jsonb
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO 'public'
AS $function$
declare s public.cel_students; ok text; t public.cel_attempts; v int; merged boolean := false; new_answers jsonb;
begin
  s := public.cel__student(p_token);
  ok := public.cel__owner(s.id, p_team);
  if p_answers is null or jsonb_typeof(p_answers) <> 'object' then raise exception 'REPONSES_INVALIDES'; end if;
  if length(p_answers::text) > 400000 then raise exception 'COPIE_TROP_VOLUMINEUSE'; end if;

  select * into t from public.cel_attempts where owner_key = ok and mission_id = p_mission and mission_version = p_version for update;
  if not found then
    v := public.cel__resolve_version(s.class_id, p_mission);
    if p_version <> v and not exists (select 1 from public.cel_missions where id = p_mission and version = p_version and status in ('published','archived')) then
      raise exception 'VERSION_INVALIDE';
    end if;
    insert into public.cel_attempts(owner_key, student_id, team_id, class_id, mission_id, mission_version,
                                    answers, current_step, steps_done, rev, last_saved_by)
         values (ok, case when p_team is null then s.id end, p_team, s.class_id, p_mission, p_version,
                 p_answers, coalesce(p_step,0), coalesce(p_steps_done,'[]'::jsonb), 1, s.id)
      returning * into t;
    insert into public.cel_attempt_snapshots(attempt_id, rev, answers, current_step, saved_by, reason)
         values (t.id, 1, t.answers, t.current_step, s.id, 'creation');
  else
    if t.status = 'submitted' then raise exception 'COPIE_DEJA_REMISE' using errcode = '42501'; end if;
    new_answers := p_answers;
    -- Un autre appareil (binôme) a enregistré entre-temps : fusion question par question
    if coalesce(p_base_rev, 0) < t.rev and t.last_saved_by is distinct from s.id then
      new_answers := t.answers || p_answers;
      merged := true;
    end if;
    update public.cel_attempts
       set answers = new_answers,
           current_step = greatest(coalesce(p_step, current_step), 0),
           steps_done = (select coalesce(jsonb_agg(distinct x), '[]'::jsonb)
                           from jsonb_array_elements(steps_done || coalesce(p_steps_done,'[]'::jsonb)) x),
           rev = rev + 1, last_saved_by = s.id, updated_at = now()
     where id = t.id returning * into t;
    if t.rev % 10 = 0 or coalesce(p_step, -1) <> (select current_step from public.cel_attempt_snapshots
                                                   where attempt_id = t.id order by id desc limit 1) then
      insert into public.cel_attempt_snapshots(attempt_id, rev, answers, current_step, saved_by, reason)
           values (t.id, t.rev, t.answers, t.current_step, s.id, 'auto');
    end if;
  end if;
  return jsonb_build_object('attempt_id', t.id, 'rev', t.rev, 'saved_at', t.updated_at,
                            'merged', merged, 'answers', case when merged then t.answers end,
                            'status', t.status);
end $function$
;
-- droits : {postgres=X/postgres,service_role=X/postgres,anon=X/postgres,authenticated=X/postgres}
