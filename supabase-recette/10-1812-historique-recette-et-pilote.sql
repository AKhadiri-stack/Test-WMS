-- Ajoute les travaux de gatl-dev au relevé privé importé de gatl-pilote.
create or replace function public.gatl_t_historique_2026(p_class uuid, p_depuis timestamptz default '2026-10-01')
returns jsonb language plpgsql stable security definer set search_path = '' as $$
begin
  perform public.cel__require_teacher();
  if not exists (select 1 from public.cel_classes c where c.id = p_class and c.teacher_id = auth.uid()) then
    raise exception 'CLASSE_INACCESSIBLE' using errcode = '42501';
  end if;
  return coalesce((
    with traces as (
      select h.student_id e, h.source s, h.ref r, h.titre t, h.fait_le d,
             h.score p, h.maximum m, h.statut
        from gatl_sync.historique_eleves_2026 h
        join public.cel_students st on st.id = h.student_id
       where st.class_id = p_class and h.fait_le >= p_depuis
      union all
      select a.student_id, 'exercice', a.id::text, a.mission_id,
             coalesce(a.submitted_at, a.updated_at),
             case when g.max > 0 then g.score when a.auto_max > 0 then a.auto_score end,
             case when g.max > 0 then g.max when a.auto_max > 0 then a.auto_max end, a.status
        from public.cel_attempts a left join public.cel_grades g on g.attempt_id = a.id
       where a.class_id = p_class and a.student_id is not null
         and coalesce(a.submitted_at, a.updated_at) >= p_depuis
      union all
      select tm.student_id, 'exercice', a.id::text, a.mission_id,
             coalesce(a.submitted_at, a.updated_at),
             case when g.max > 0 then g.score when a.auto_max > 0 then a.auto_score end,
             case when g.max > 0 then g.max when a.auto_max > 0 then a.auto_max end, a.status
        from public.cel_attempts a join public.cel_team_members tm on tm.team_id = a.team_id
        left join public.cel_grades g on g.attempt_id = a.id
       where a.class_id = p_class and a.student_id is null
         and coalesce(a.submitted_at, a.updated_at) >= p_depuis
      union all
      select g.student_id, 'jeu-3d', g.id::text, g.activity_id,
             coalesce(g.submitted_at, g.saved_at),
             case when g.status = 'submitted' then g.score end,
             case when g.status = 'submitted' then coalesce(nullif(g.max_points, 0), ga.max_points) end,
             g.status
        from public.cel_game_runs g left join public.cel_game_activities ga on ga.id = g.activity_id
       where g.class_id = p_class and coalesce(g.submitted_at, g.saved_at) >= p_depuis
    )
    select jsonb_agg(jsonb_build_object('e', e, 's', s, 'r', r, 't', t,
      'd', d, 'p', p, 'm', m, 'statut', statut) order by d, s, r)
      from traces
  ), '[]'::jsonb);
end $$;
revoke all on function public.gatl_t_historique_2026(uuid,timestamptz) from public, anon;
grant execute on function public.gatl_t_historique_2026(uuid,timestamptz) to authenticated;
