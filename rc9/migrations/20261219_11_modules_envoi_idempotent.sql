-- RC9 · Envoi des résultats de modules : identifiant unique par envoi (client_id) et accusé de réception idempotent.
-- NON ENCORE APPLIQUÉE sur gatl-dev : la demande de confirmation du serveur Supabase est restée sans réponse (19/12/2026).
alter table gatl_platform.module_runs add column if not exists client_id text check (client_id is null or client_id ~ '^[A-Za-z0-9-]{8,64}$');
create unique index if not exists module_runs_client_unique on gatl_platform.module_runs(student_id, client_id) where client_id is not null;
drop function if exists public.gatl_module_submit(text, text, numeric, numeric, jsonb);
create or replace function public.gatl_module_submit(p_token text, p_module text, p_score numeric, p_max numeric default 20, p_detail jsonb default '{}'::jsonb, p_client_id text default null)
returns jsonb language plpgsql security definer set search_path to '' as $$
declare s public.cel_students; n int; v_max numeric := coalesce(p_max, 20); r gatl_platform.module_runs;
begin
  s := public.cel__student(p_token);
  if not (public.gatl__modules_entrainement() ? p_module) then raise exception 'MODULE_INCONNU' using errcode = '22023'; end if;
  if p_score is null or v_max <= 0 or v_max > 100 or p_score < 0 or p_score > v_max then raise exception 'NOTE_INVALIDE' using errcode = '22023'; end if;
  if jsonb_typeof(coalesce(p_detail, '{}'::jsonb)) <> 'object' or length(coalesce(p_detail, '{}')::text) > 20000 then raise exception 'DETAIL_INVALIDE' using errcode = '22023'; end if;
  if p_client_id is not null and p_client_id !~ '^[A-Za-z0-9-]{8,64}$' then raise exception 'IDENTIFIANT_INVALIDE' using errcode = '22023'; end if;
  select * into r from gatl_platform.module_runs x where x.student_id = s.id and x.client_id = p_client_id;
  if found then
    select count(*) into n from gatl_platform.module_runs x where x.student_id = s.id and x.module = r.module and x.submitted_at <= r.submitted_at;
    return jsonb_build_object('ok', true, 'deja', true, 'id', r.id, 'note', round(r.score / r.max_points * 20, 2), 'tentative', n, 'recu_le', r.submitted_at);
  end if;
  if p_client_id is null and exists (select 1 from gatl_platform.module_runs x where x.student_id = s.id and x.module = p_module and x.submitted_at > now() - interval '20 seconds') then
    return jsonb_build_object('ok', true, 'doublon', true);
  end if;
  insert into gatl_platform.module_runs(student_id, class_id, module, score, max_points, detail, client_id)
  values (s.id, s.class_id, p_module, round(p_score, 2), v_max, coalesce(p_detail, '{}'::jsonb), p_client_id) returning * into r;
  select count(*) into n from gatl_platform.module_runs x where x.student_id = s.id and x.module = p_module;
  return jsonb_build_object('ok', true, 'id', r.id, 'note', round(p_score / v_max * 20, 2), 'tentative', n, 'recu_le', r.submitted_at);
end $$;
revoke all on function public.gatl_module_submit(text, text, numeric, numeric, jsonb, text) from public;
grant execute on function public.gatl_module_submit(text, text, numeric, numeric, jsonb, text) to anon, authenticated;
