-- Recette gatl-dev : traces historiques agrégées de gatl-pilote, sans réponses ni codes élèves.
-- Import privé et idempotent : une ligne par activité source et élève.
create schema if not exists gatl_sync;
create table if not exists gatl_sync.historique_eleves_2026 (
  student_id uuid not null references public.cel_students(id) on delete cascade,
  source text not null,
  ref text not null,
  titre text not null,
  fait_le timestamptz not null,
  score numeric,
  maximum numeric,
  statut text not null,
  primary key (student_id, source, ref),
  constraint historique_score_check check (score is null or (maximum > 0 and score >= 0))
);
revoke all on gatl_sync.historique_eleves_2026 from public, anon, authenticated;

create or replace function public.gatl_t_historique_2026(p_class uuid, p_depuis timestamptz default '2026-10-01')
returns jsonb language plpgsql stable security definer set search_path = '' as $$
begin
  perform public.cel__require_teacher();
  if not exists (select 1 from public.cel_classes c where c.id = p_class and c.teacher_id = auth.uid()) then
    raise exception 'CLASSE_INACCESSIBLE' using errcode = '42501';
  end if;
  return coalesce((
    select jsonb_agg(jsonb_build_object('e', h.student_id, 's', h.source, 'r', h.ref,
      't', h.titre, 'd', h.fait_le, 'p', h.score, 'm', h.maximum, 'statut', h.statut)
      order by h.fait_le, h.source, h.ref)
    from gatl_sync.historique_eleves_2026 h
    join public.cel_students st on st.id = h.student_id
    where st.class_id = p_class and h.fait_le >= p_depuis
  ), '[]'::jsonb);
end $$;
revoke all on function public.gatl_t_historique_2026(uuid,timestamptz) from public, anon;
grant execute on function public.gatl_t_historique_2026(uuid,timestamptz) to authenticated;
