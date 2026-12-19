-- RC9 · Dates des trimestres du portfolio, communes à tous les ordinateurs du professeur (gatl-dev, 19/12/2026).
create table if not exists public.gatl_portfolio_trimestres (
  teacher_id uuid primary key default auth.uid(),
  dates jsonb not null,
  updated_at timestamptz not null default now()
);
alter table public.gatl_portfolio_trimestres enable row level security;
revoke all on public.gatl_portfolio_trimestres from anon, authenticated;
create or replace function public.gatl_t_trimestres() returns jsonb language plpgsql stable security definer set search_path to '' as $$
begin perform public.cel__require_teacher();
  return (select t.dates from public.gatl_portfolio_trimestres t where t.teacher_id = auth.uid()); end $$;
create or replace function public.gatl_t_trimestres_set(p_dates jsonb) returns timestamptz language plpgsql security definer set search_path to '' as $$
declare t timestamptz; x jsonb;
begin perform public.cel__require_teacher();
  if p_dates is null then delete from public.gatl_portfolio_trimestres where teacher_id = auth.uid(); return null; end if;
  if jsonb_typeof(p_dates) <> 'array' or jsonb_array_length(p_dates) <> 3 then raise exception 'TRIMESTRES_INVALIDES' using errcode = '22023'; end if;
  for x in select * from jsonb_array_elements(p_dates) loop
    if jsonb_typeof(x) <> 'array' or jsonb_array_length(x) <> 3 or x->>0 !~ '^T[1-3]$' or x->>1 !~ '^\d{4}-\d\d-\d\d$' or x->>2 !~ '^\d{4}-\d\d-\d\d$' or (x->>1)::date > (x->>2)::date then
      raise exception 'TRIMESTRES_INVALIDES' using errcode = '22023'; end if;
  end loop;
  insert into public.gatl_portfolio_trimestres as a (teacher_id, dates, updated_at) values (auth.uid(), p_dates, now())
  on conflict (teacher_id) do update set dates = excluded.dates, updated_at = now() returning a.updated_at into t;
  return t; end $$;
revoke all on function public.gatl_t_trimestres() from public, anon;
revoke all on function public.gatl_t_trimestres_set(jsonb) from public, anon;
grant execute on function public.gatl_t_trimestres() to authenticated;
grant execute on function public.gatl_t_trimestres_set(jsonb) to authenticated;
