-- RC9 · Appréciations et positionnements du portfolio par trimestre (appliquée sur gatl-dev le 19/12/2026).
create table if not exists public.gatl_portfolio_appreciations (
  student_id uuid not null references public.cel_students(id) on delete cascade,
  periode text not null check (periode ~ '^(T[1-3]|ANNEE)-[0-9]{4}$'),
  texte text not null default '' check (char_length(texte) <= 3000),
  niveaux jsonb not null default '{}'::jsonb,
  teacher_id uuid not null default auth.uid(),
  updated_at timestamptz not null default now(),
  primary key (student_id, periode)
);
alter table public.gatl_portfolio_appreciations enable row level security;
revoke all on public.gatl_portfolio_appreciations from anon, authenticated;

create or replace function public.gatl_t_portfolio_appreciations(p_class uuid)
returns jsonb language plpgsql stable security definer set search_path to '' as $$
begin
  perform public.cel__require_teacher();
  if not exists (select 1 from public.cel_classes c where c.id = p_class and c.teacher_id = auth.uid()) then
    raise exception 'CLASSE_INACCESSIBLE' using errcode = '42501';
  end if;
  return coalesce((select jsonb_agg(jsonb_build_object('e', a.student_id, 'periode', a.periode, 'texte', a.texte, 'niveaux', a.niveaux, 'maj', a.updated_at))
    from public.gatl_portfolio_appreciations a join public.cel_students s on s.id = a.student_id where s.class_id = p_class), '[]'::jsonb);
end $$;

create or replace function public.gatl_t_portfolio_appreciation_set(p_student uuid, p_periode text, p_texte text, p_niveaux jsonb default '{}'::jsonb)
returns timestamptz language plpgsql security definer set search_path to '' as $$
declare t timestamptz;
begin
  perform public.cel__require_teacher();
  if not exists (select 1 from public.cel_students s join public.cel_classes c on c.id = s.class_id where s.id = p_student and c.teacher_id = auth.uid()) then
    raise exception 'ELEVE_INACCESSIBLE' using errcode = '42501';
  end if;
  if jsonb_typeof(coalesce(p_niveaux, '{}'::jsonb)) <> 'object' then raise exception 'NIVEAUX_INVALIDES' using errcode = '22023'; end if;
  insert into public.gatl_portfolio_appreciations as a (student_id, periode, texte, niveaux, teacher_id, updated_at)
  values (p_student, p_periode, coalesce(p_texte, ''), coalesce(p_niveaux, '{}'::jsonb), auth.uid(), now())
  on conflict (student_id, periode) do update set texte = excluded.texte, niveaux = excluded.niveaux, teacher_id = excluded.teacher_id, updated_at = now()
  returning a.updated_at into t;
  return t;
end $$;

revoke all on function public.gatl_t_portfolio_appreciations(uuid) from public, anon;
revoke all on function public.gatl_t_portfolio_appreciation_set(uuid, text, text, jsonb) from public, anon;
grant execute on function public.gatl_t_portfolio_appreciations(uuid) to authenticated;
grant execute on function public.gatl_t_portfolio_appreciation_set(uuid, text, text, jsonb) to authenticated;
