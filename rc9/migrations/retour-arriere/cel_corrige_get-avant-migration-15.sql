-- Définition de cel_corrige_get avant la migration 15 (gatl-dev, 23/12/2026) : les modes « ouvert » et « date »
-- envoyaient le corrigé même sans copie remise.
CREATE OR REPLACE FUNCTION public.cel_corrige_get(p_token text, p_mission text)
 RETURNS jsonb LANGUAGE plpgsql STABLE SECURITY DEFINER SET search_path TO ''
AS $function$
declare
  learner public.cel_students;
  rule public.cel_corrige_access;
  assigned boolean;
  submitted boolean;
  key jsonb;
begin
  learner := public.cel__student(p_token);
  select * into rule from public.cel_corrige_access a where a.class_id = learner.class_id and a.mission_id = p_mission;
  if not found or rule.mode = 'ferme' then return null; end if;
  assigned := exists (select 1 from public.cel_assignments a where a.class_id = learner.class_id and a.mission_id = p_mission)
    or exists (select 1 from gatl_platform.assignments g
                where g.class_id = learner.class_id and g.mission_id = p_mission and g.enabled
                  and (g.scope = 'class'
                       or (g.scope = 'student' and g.target = learner.id)
                       or (g.scope = 'team' and exists (select 1 from public.cel_team_members m where m.team_id = g.target and m.student_id = learner.id))))
    or exists (select 1 from public.cel_attempts t
                where t.mission_id = p_mission and t.class_id = learner.class_id
                  and (t.student_id = learner.id or exists (select 1 from public.cel_team_members m where m.team_id = t.team_id and m.student_id = learner.id)));
  if not assigned then return null; end if;
  submitted := exists (select 1 from public.cel_attempts t
                        where t.mission_id = p_mission and t.class_id = learner.class_id and t.status = 'submitted'
                          and (t.student_id = learner.id or exists (select 1 from public.cel_team_members m where m.team_id = t.team_id and m.student_id = learner.id)));
  if rule.mode = 'apres_remise' and not submitted then return null; end if;
  if rule.mode = 'date' and statement_timestamp() < rule.opens_at then return null; end if;
  select m.answer_key into key from public.cel_missions m
   where m.id = p_mission and m.status = 'published' order by m.version desc limit 1;
  if key is null then return null; end if;
  return jsonb_build_object('mission_id', p_mission, 'answer_key', key, 'mode', rule.mode);
end
$function$;
