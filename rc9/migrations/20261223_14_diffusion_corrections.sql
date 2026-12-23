-- RC9 lot 4 · Migration 14 · Le professeur décide quand corrigés et explications deviennent visibles.
-- Par défaut AUCUNE correction n'est accessible à l'élève (aucune ligne = rien de visible).
-- Le serveur ne renvoie le corrigé qu'à un élève dont la copie est définitivement remise ET dont la classe
-- a reçu l'ouverture de la correction par le professeur. Les corrigés restent en base, jamais dans les fichiers publics.
-- Ajout seulement : une table, trois fonctions. Aucune donnée existante modifiée ou supprimée.
-- Appliquée sur gatl-dev le 23/12/2026 (non appliquée sur gatl-pilote). Retour arrière : retour-arriere/annuler-14-diffusion-corrections.sql

create table if not exists gatl_platform.correction_releases (
  class_id uuid not null,
  mission_id text not null, -- cel_missions a une clé (id, version) : l'existence est vérifiée par la fonction
  released_at timestamptz not null default now(),
  released_by uuid,
  primary key (class_id, mission_id)
);
alter table gatl_platform.correction_releases enable row level security;
revoke all on gatl_platform.correction_releases from public, anon, authenticated;

-- Professeur : ouvrir (p_visible = true) ou refermer (false) la correction d'une mission pour une de ses classes.
create or replace function public.gatl_t_correction_set(p_class uuid, p_mission text, p_visible boolean)
returns jsonb language plpgsql security definer set search_path to '' as $$
begin
  perform public.gatl__own_class(p_class);
  if not exists (select 1 from public.cel_missions where id = p_mission) then raise exception 'MISSION_INCONNUE' using errcode = '22023'; end if;
  if coalesce(p_visible, false) then
    insert into gatl_platform.correction_releases(class_id, mission_id, released_by) values (p_class, p_mission, auth.uid())
    on conflict (class_id, mission_id) do update set released_at = now(), released_by = auth.uid();
  else
    delete from gatl_platform.correction_releases where class_id = p_class and mission_id = p_mission;
  end if;
  return jsonb_build_object('ok', true, 'mission', p_mission, 'visible', coalesce(p_visible, false));
end $$;

-- Professeur : état de diffusion des missions affectées à une classe, avec le nombre de copies remises.
create or replace function public.gatl_t_corrections(p_class uuid)
returns jsonb language plpgsql security definer set search_path to '' as $$
declare r jsonb;
begin
  perform public.gatl__own_class(p_class);
  select coalesce(jsonb_agg(jsonb_build_object(
      'mission', m.id, 'titre', m.title, 'dst', m.id like 'DST-%',
      'visible', cr.mission_id is not null, 'ouverte_le', cr.released_at,
      'remises', (select count(*) from public.cel_attempts t where t.mission_id = m.id and t.class_id = p_class and t.status = 'submitted'))
      order by m.id), '[]'::jsonb) into r
  from public.cel_assignments a join public.cel_missions m on m.id = a.mission_id and m.version = a.version
  left join gatl_platform.correction_releases cr on cr.class_id = p_class and cr.mission_id = m.id
  where a.class_id = p_class;
  return r;
end $$;

-- Élève : sa correction, seulement après remise définitive ET ouverture par le professeur.
create or replace function public.gatl_s_correction(p_token text, p_mission text)
returns jsonb language plpgsql security definer set search_path to '' as $$
declare s public.cel_students; t public.cel_attempts; m public.cel_missions; rel gatl_platform.correction_releases;
        st jsonb; q jsonb; k jsonb; a jsonb; items jsonb := '[]'::jsonb; i int := 0;
begin
  s := public.cel__student(p_token);
  select * into t from public.cel_attempts x
   where x.mission_id = p_mission and x.status = 'submitted'
     and (x.student_id = s.id or x.team_id in (select tm.team_id from public.cel_team_members tm where tm.student_id = s.id))
   order by x.submitted_at desc nulls last limit 1;
  if not found then raise exception 'COPIE_NON_REMISE' using errcode = 'P0001'; end if;
  select * into rel from gatl_platform.correction_releases r where r.class_id = s.class_id and r.mission_id = p_mission;
  if not found then return jsonb_build_object('ok', true, 'visible', false, 'message', 'Ton professeur n’a pas encore ouvert la correction.'); end if;
  select * into m from public.cel_missions x where x.id = p_mission and x.version = t.mission_version;
  if not found then select * into m from public.cel_missions x where x.id = p_mission order by x.version desc limit 1; end if;
  for st in select * from jsonb_array_elements(coalesce(m.content->'steps', '[]'::jsonb)) loop
    for q in select * from jsonb_array_elements(coalesce(st->'questions', '[]'::jsonb)) loop
      k := m.answer_key -> (q->>'id'); a := t.answers -> (q->>'id');
      if k is null then continue; end if;
      items := items || jsonb_build_object(
        'etape', i, 'id', q->>'id', 'question', q->>'label', 'type', q->>'type', 'options', q->'options', 'rows', q->'rows',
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
  return jsonb_build_object('ok', true, 'visible', true, 'mission', m.id, 'titre', m.title, 'ouverte_le', rel.released_at,
    'remise_le', t.submitted_at, 'aides', coalesce(m.content->'hints', '[]'::jsonb), 'questions', items);
end $$;

revoke all on function public.gatl_t_correction_set(uuid, text, boolean) from public, anon;
revoke all on function public.gatl_t_corrections(uuid) from public, anon;
revoke all on function public.gatl_s_correction(text, text) from public;
grant execute on function public.gatl_t_correction_set(uuid, text, boolean) to authenticated;
grant execute on function public.gatl_t_corrections(uuid) to authenticated;
grant execute on function public.gatl_s_correction(text, text) to anon, authenticated;

-- 14b (appliquée le 23/12/2026) : la liste professeur inclut aussi les missions ayant des copies remises dans la classe
-- et celles déjà ouvertes (certaines missions sont proposées hors cel_assignments). Définition en base : voir gatl_t_corrections.
