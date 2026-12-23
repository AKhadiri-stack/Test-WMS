-- RC9 lot 9 · « Ma correction » doit relire la copie de la version demandée.
-- Défaut : gatl_s_correction(p_token, p_mission) retient la copie remise la plus récente
-- (order by submitted_at desc limit 1), quelle que soit sa version. Quand un élève a remis
-- la version 1 puis la version 2, l'ouverture de la copie de version 1 affiche la correction
-- de la version 2 : réponses, barème par question et date de remise de l'autre copie.
-- La note affichée, elle, vient du tableau de bord et reste correcte.
-- Correctif : paramètre de version facultatif. Sans lui, le comportement actuel est conservé.

create or replace function public.gatl_s_correction(p_token text, p_mission text, p_version integer default null)
returns jsonb language plpgsql security definer set search_path = '' as $function$
declare s record; t record; rule record; m record; st jsonb; q jsonb; k jsonb; a jsonb;
        items jsonb := '[]'::jsonb; i int := 0;
begin
  s := public.cel__student(p_token);
  select * into t from public.cel_attempts x
   where x.mission_id = p_mission and x.class_id = s.class_id and x.status = 'submitted'
     and (x.student_id = s.id or x.team_id in (select tm.team_id from public.cel_team_members tm where tm.student_id = s.id))
     and (p_version is null or x.mission_version = p_version)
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
  return jsonb_build_object('ok', true, 'visible', true, 'mission', m.id, 'titre', m.title, 'version', m.version, 'mode', rule.mode,
    'remise_le', t.submitted_at, 'aides', coalesce(m.content->'hints', '[]'::jsonb), 'questions', items);
end $function$;

revoke execute on function public.gatl_s_correction(text, text, integer) from public;
grant execute on function public.gatl_s_correction(text, text, integer) to anon, authenticated, service_role;
