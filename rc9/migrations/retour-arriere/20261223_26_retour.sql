-- Retour arrière de la migration 26 : recrée à l'identique les deux surcharges supprimées.
--
-- ATTENTION : les recréer rétablit aussi l'ambiguïté PostgREST (HTTP 300 sur tout appel
-- omettant p_version). À n'utiliser que pour revenir à l'état exact d'avant la migration 26.
--
-- Les deux définitions ci-dessous sont celles relevées sur gatl-dev le 23/12/2026 à 21 h,
-- avant suppression, par pg_get_functiondef. Elles sont reproduites mot pour mot.
-- Droits d'origine : EXECUTE pour anon, authenticated et service_role, propriétaire postgres,
-- sans aucun droit PUBLIC,
-- security definer ; search_path = public pour cel_load_attempt, '' pour gatl_s_correction.

CREATE OR REPLACE FUNCTION public.cel_load_attempt(p_token text, p_mission text, p_team uuid DEFAULT NULL::uuid)
 RETURNS jsonb
 LANGUAGE plpgsql
 STABLE SECURITY DEFINER
 SET search_path TO 'public'
AS $function$
declare s public.cel_students; ok text; t public.cel_attempts;
begin
  s := public.cel__student(p_token);
  ok := public.cel__owner(s.id, p_team);
  select * into t from public.cel_attempts where owner_key = ok and mission_id = p_mission
   order by (status <> 'submitted') desc, updated_at desc limit 1;
  if not found then return null; end if;
  return jsonb_build_object('id', t.id, 'mission_id', t.mission_id, 'mission_version', t.mission_version,
    'answers', t.answers, 'current_step', t.current_step, 'steps_done', t.steps_done, 'status', t.status,
    'rev', t.rev, 'updated_at', t.updated_at, 'submitted_at', t.submitted_at);
end $function$;



-- Après la migration 26, ces fonctions n'existent plus : le CREATE ci-dessus est donc une
-- création, qui accorde EXECUTE à PUBLIC par défaut. Il faut le retirer explicitement pour
-- retrouver les ACL d'origine, qui ne comportaient aucune entrée PUBLIC.
revoke execute on function public.cel_load_attempt(text, text, uuid) from public;
grant execute on function public.cel_load_attempt(text, text, uuid) to anon, authenticated, service_role;

CREATE OR REPLACE FUNCTION public.gatl_s_correction(p_token text, p_mission text)
 RETURNS jsonb
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO ''
AS $function$
declare s public.cel_students; t public.cel_attempts; m public.cel_missions; rule public.cel_corrige_access;
        st jsonb; q jsonb; k jsonb; a jsonb; items jsonb := '[]'::jsonb; i int := 0;
begin
  s := public.cel__student(p_token);
  select * into t from public.cel_attempts x
   where x.mission_id = p_mission and x.class_id = s.class_id and x.status = 'submitted'
     and (x.student_id = s.id or x.team_id in (select tm.team_id from public.cel_team_members tm where tm.student_id = s.id))
   order by x.submitted_at desc nulls last limit 1;
  if not found then raise exception 'COPIE_NON_REMISE' using errcode = 'P0001'; end if;
  select * into rule from public.cel_corrige_access r where r.class_id = s.class_id and r.mission_id = p_mission;
  if not found or rule.mode = 'ferme' or (rule.mode = 'date' and statement_timestamp() < rule.opens_at) then
    return jsonb_build_object('ok', true, 'visible', false, 'ouvre_le', case when rule.mode = 'date' then rule.opens_at end,
      'message', case when rule.mode = 'date' then 'La correction sera disponible à la date choisie par ton professeur.' else 'Ton professeur n’a pas encore ouvert la correction.' end);
  end if;
  select * into m from public.cel_missions x where x.id = p_mission and x.version = t.mission_version;
  if not found then select * into m from public.cel_missions x where x.id = p_mission order by x.version desc limit 1; end if;
  for st in select * from jsonb_array_elements(coalesce(m.content->'steps', '[]'::jsonb)) loop
    for q in select * from jsonb_array_elements(coalesce(st->'questions', '[]'::jsonb)) loop
      k := m.answer_key -> (q->>'id'); a := t.answers -> (q->>'id');
      if k is null then continue; end if;
      items := items || jsonb_build_object(
        'etape', i, 'titre_etape', st->>'title', 'id', q->>'id', 'question', q->>'label', 'type', q->>'type', 'options', q->'options', 'rows', q->'rows',
        'ta_reponse', a,
        'attendu', case when k ? 'values' and coalesce(k->>'type','choice') = 'choice' then k->'values'
                        when k ? 'value' then k->'value' when k ? 'values' then k->'values' when k ? 'cells' then k->'cells'
                        when k ? 'criteria' then k->'criteria' else null end,
        'manuelle', coalesce((k->>'manual')::boolean, false),
        'points', public.cel__score_item(k, a), 'max', coalesce((k->>'points')::numeric, 1),
        'explication', k->>'explication');
    end loop;
    i := i + 1;
  end loop;
  return jsonb_build_object('ok', true, 'visible', true, 'mission', m.id, 'titre', m.title, 'mode', rule.mode,
    'remise_le', t.submitted_at, 'aides', coalesce(m.content->'hints', '[]'::jsonb), 'questions', items);
end $function$;

revoke execute on function public.gatl_s_correction(text, text) from public;
grant execute on function public.gatl_s_correction(text, text) to anon, authenticated, service_role;

-- ACL attendues après exécution, identiques à celles relevées avant la migration 26 :
--   cel_load_attempt(text,text,uuid)  : postgres, service_role, anon, authenticated
--   gatl_s_correction(text,text)      : postgres, anon, authenticated, service_role
-- et aucune entrée « =X/... » (PUBLIC) sur l'une ou l'autre.
