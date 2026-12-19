-- Définition de gatl_module_submit avant la migration 11 (gatl-dev, 19/12/2026)
CREATE OR REPLACE FUNCTION public.gatl_module_submit(p_token text, p_module text, p_score numeric, p_max numeric DEFAULT 20, p_detail jsonb DEFAULT '{}'::jsonb)
 RETURNS jsonb
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO ''
AS $function$
declare s public.cel_students; n int; v_max numeric := coalesce(p_max, 20);
begin
  s := public.cel__student(p_token);
  if not (public.gatl__modules_entrainement() ? p_module) then raise exception 'MODULE_INCONNU' using errcode = '22023'; end if;
  if p_score is null or v_max <= 0 or v_max > 100 or p_score < 0 or p_score > v_max then raise exception 'NOTE_INVALIDE' using errcode = '22023'; end if;
  if jsonb_typeof(coalesce(p_detail, '{}'::jsonb)) <> 'object' or length(coalesce(p_detail, '{}')::text) > 20000 then raise exception 'DETAIL_INVALIDE' using errcode = '22023'; end if;
  if exists (select 1 from gatl_platform.module_runs r where r.student_id = s.id and r.module = p_module and r.submitted_at > now() - interval '20 seconds') then
    return jsonb_build_object('ok', true, 'doublon', true);
  end if;
  insert into gatl_platform.module_runs(student_id, class_id, module, score, max_points, detail)
  values (s.id, s.class_id, p_module, round(p_score, 2), v_max, coalesce(p_detail, '{}'::jsonb));
  select count(*) into n from gatl_platform.module_runs r where r.student_id = s.id and r.module = p_module;
  return jsonb_build_object('ok', true, 'note', round(p_score / v_max * 20, 2), 'tentative', n);
end $function$
;
revoke all on function public.gatl_module_submit(p_token text, p_module text, p_score numeric, p_max numeric, p_detail jsonb) from public;
grant execute on function public.gatl_module_submit(p_token text, p_module text, p_score numeric, p_max numeric, p_detail jsonb) to anon, authenticated;
