CREATE TABLE public.cel_quiz_activity (
  room_id uuid NOT NULL,
  student_id uuid NOT NULL,
  client_id uuid NOT NULL,
  tab_exits integer NOT NULL CHECK (tab_exits BETWEEN 0 AND 10000),
  hidden_ms integer NOT NULL CHECK (hidden_ms BETWEEN 0 AND 86400000),
  blocked_pastes integer NOT NULL CHECK (blocked_pastes BETWEEN 0 AND 10000),
  abrupt_inserts integer NOT NULL CHECK (abrupt_inserts BETWEEN 0 AND 10000),
  PRIMARY KEY (room_id, student_id, client_id),
  FOREIGN KEY (room_id, student_id) REFERENCES public.cel_quiz_players(room_id, student_id) ON DELETE CASCADE
);

ALTER TABLE public.cel_quiz_activity ENABLE ROW LEVEL SECURITY;
REVOKE ALL ON public.cel_quiz_activity FROM PUBLIC, anon, authenticated;

CREATE FUNCTION public.cel_quiz_report_activity(
  p_token text, p_room uuid, p_client uuid, p_exits integer, p_hidden_ms integer, p_pastes integer, p_inserts integer
) RETURNS boolean
LANGUAGE plpgsql SECURITY DEFINER SET search_path = ''
AS $function$
DECLARE
  learner public.cel_students;
BEGIN
  learner := public.cel__student(p_token);
  IF NOT EXISTS (
    SELECT 1 FROM public.cel_quiz_players
    WHERE room_id = p_room AND student_id = learner.id
  ) THEN
    RAISE EXCEPTION 'SALLE_NON_REJOINTE';
  END IF;

  INSERT INTO public.cel_quiz_activity AS old
    (room_id, student_id, client_id, tab_exits, hidden_ms, blocked_pastes, abrupt_inserts)
  VALUES (p_room, learner.id, p_client, p_exits, p_hidden_ms, p_pastes, p_inserts)
  ON CONFLICT (room_id, student_id, client_id) DO UPDATE SET
    tab_exits = greatest(old.tab_exits, excluded.tab_exits),
    hidden_ms = greatest(old.hidden_ms, excluded.hidden_ms),
    blocked_pastes = greatest(old.blocked_pastes, excluded.blocked_pastes),
    abrupt_inserts = greatest(old.abrupt_inserts, excluded.abrupt_inserts);
  RETURN true;
END
$function$;
REVOKE ALL ON FUNCTION public.cel_quiz_report_activity(text,uuid,uuid,integer,integer,integer,integer) FROM PUBLIC;
GRANT EXECUTE ON FUNCTION public.cel_quiz_report_activity(text,uuid,uuid,integer,integer,integer,integer) TO anon, authenticated;

CREATE FUNCTION public.cel_t_quiz_activity(p_room uuid)
RETURNS jsonb
LANGUAGE plpgsql STABLE SECURITY DEFINER SET search_path = ''
AS $function$
BEGIN
  IF NOT public.cel_is_teacher() OR NOT EXISTS (
    SELECT 1 FROM public.cel_quiz_rooms WHERE id = p_room AND teacher = auth.uid()
  ) THEN
    RAISE EXCEPTION 'ACCES_PROFESSEUR_REQUIS';
  END IF;

  RETURN coalesce((
    SELECT jsonb_agg(to_jsonb(summary) ORDER BY summary.pseudo)
    FROM (
      SELECT p.pseudo, sum(a.tab_exits) AS tab_exits, sum(a.hidden_ms) AS hidden_ms,
             sum(a.blocked_pastes) AS blocked_pastes, sum(a.abrupt_inserts) AS abrupt_inserts
      FROM public.cel_quiz_activity a
      JOIN public.cel_quiz_players p USING (room_id, student_id)
      WHERE a.room_id = p_room
      GROUP BY p.pseudo
    ) summary
  ), '[]'::jsonb);
END
$function$;
REVOKE ALL ON FUNCTION public.cel_t_quiz_activity(uuid) FROM PUBLIC, anon;
GRANT EXECUTE ON FUNCTION public.cel_t_quiz_activity(uuid) TO authenticated;

CREATE OR REPLACE FUNCTION public.cel_t_live_bank(p_class uuid DEFAULT NULL::uuid, p_mission text DEFAULT NULL::text)
 RETURNS jsonb
 LANGUAGE plpgsql
 STABLE
 SET search_path TO ''
AS $function$
begin
  perform public.cel__require_teacher();
  return coalesce((
    select jsonb_agg(to_jsonb(t) order by t.class_code,t.student)
    from (
      select c.code as class_code, coalesce(s.display_name,s.identifier) as student, a.id as attempt_id,
             a.mission_id, m.title as mission, coalesce(a.status,'not_started') as state, a.updated_at,
             a.current_step, coalesce(progress.n,0) as answered, coalesce(progress.total,0) as total,
             a.auto_score, a.auto_max,
             (select count(*) from public.cel_events e where e.attempt_id=a.id and e.student_id=s.id and e.kind='paste_blocked') as blocked_paste,
             (select count(*) from public.cel_events e where e.attempt_id=a.id and e.student_id=s.id and e.kind='bulk_insert') as bulk_insert,
             (select count(*) from public.cel_events e where e.attempt_id=a.id and e.student_id=s.id and e.kind in ('focus_lost','blur')) as tab_exits,
             (select coalesce(sum(least(86400, greatest(0, (e.detail->>'seconds')::numeric))), 0)
                from public.cel_events e where e.attempt_id=a.id and e.student_id=s.id
                and e.kind in ('focus_gained','return','blur_long') and jsonb_typeof(e.detail->'seconds') = 'number') as hidden_seconds
        from public.cel_classes c
        join public.cel_students s on s.class_id=c.id and s.active
        left join lateral (
          select a.* from public.cel_attempts a
           where (a.student_id=s.id or (a.mission_id='CAP-BUS-27' and exists (
               select 1 from public.cel_team_members tm where tm.team_id=a.team_id and tm.student_id=s.id
             ))) and a.class_id=c.id and exists (select 1 from public.cel_missions m where m.id=a.mission_id and m.version=a.mission_version and m.content @> '{"bank":true}'::jsonb)
             and (p_mission is null or a.mission_id=p_mission)
           order by a.updated_at desc limit 1
        ) a on true
        left join public.cel_missions m on m.id=a.mission_id and m.version=a.mission_version
        left join lateral (
          select count(*) total, count(*) filter (where
            case jsonb_typeof(a.answers->(q.val->>'id'))
            when 'object' then exists (select 1 from jsonb_each_text(a.answers->(q.val->>'id')) x where btrim(x.value)<>'')
            when 'array' then exists (select 1 from jsonb_array_elements_text(a.answers->(q.val->>'id')) x(v) where btrim(x.v)<>'')
            else coalesce(btrim(a.answers->>(q.val->>'id')),'')<>'' end
          ) n
          from jsonb_array_elements(m.content->'steps') st(val)
          cross join lateral jsonb_array_elements(st.val->'questions') q(val)
        ) progress on a.id is not null
       where c.teacher_id=auth.uid() and not c.archived and (p_class is null or c.id=p_class)
         and exists (select 1 from public.cel_assignments x where x.class_id=c.id
           and exists (select 1 from public.cel_missions m where m.id=x.mission_id and (x.version is null or m.version=x.version) and m.content @> '{"bank":true}'::jsonb) and (p_mission is null or x.mission_id=p_mission))
    ) t
  ), '[]'::jsonb);
end $function$;
