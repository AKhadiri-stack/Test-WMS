-- Définition gatl-dev avant RC9 (identique à rejouer pour annuler 20261219_04)
CREATE OR REPLACE FUNCTION public.cel__score_item(k jsonb, a jsonb)
 RETURNS numeric
 LANGUAGE plpgsql
 IMMUTABLE
 SET search_path TO 'public'
AS $function$
declare
  typ text := coalesce(k->>'type', 'choice');
  pts numeric := coalesce((k->>'points')::numeric, 1);
  tol numeric := coalesce((k->>'tol')::numeric, 0);
  ratio numeric := 0;
  n int; good int; bad int; cell text; kk jsonb; groups jsonb; g jsonb; txt text; hit boolean; w text;
begin
  if a is null or a = 'null'::jsonb then return 0; end if;
  if typ = 'variants' then
    select max(public.cel__score_item(jsonb_build_object('type','table','points',pts,'cells',v),a))
      into ratio from jsonb_array_elements(k->'variants') as variants(v);
    return coalesce(ratio,0);
  elsif typ = 'number' then
    if abs(coalesce(public.cel__num(a), 'NaN'::numeric) - (k->>'value')::numeric) <= tol then ratio := 1; end if;
  elsif typ = 'choice' then
    if public.cel__norm(a #>> '{}') = public.cel__norm(k->>'value') then ratio := 1; end if;
  elsif typ = 'multi' then
    n := jsonb_array_length(k->'values');
    select count(*) filter (where x in (select jsonb_array_elements_text(k->'values'))),
           count(*) filter (where x not in (select jsonb_array_elements_text(k->'values')))
      into good, bad from jsonb_array_elements_text(case when jsonb_typeof(a)='array' then a else '[]'::jsonb end) x;
    ratio := greatest(0, (good - bad)::numeric / greatest(n,1));
  elsif typ = 'order' then
    if a = k->'values' then ratio := 1; end if;
  elsif typ = 'table' then
    n := 0; good := 0;
    for cell, kk in select * from jsonb_each(k->'cells') loop
      n := n + 1;
      if kk ? 'value' and jsonb_typeof(kk->'value') = 'number' then
        if abs(coalesce(public.cel__num(a->cell), 'NaN'::numeric) - (kk->>'value')::numeric) <= coalesce((kk->>'tol')::numeric, 0) then good := good + 1; end if;
      else
        if public.cel__norm(a->>cell) = public.cel__norm(kk->>'value') then good := good + 1; end if;
      end if;
    end loop;
    ratio := good::numeric / greatest(n,1);
  elsif typ = 'text' then
    groups := coalesce(k->'keywords', '[]'::jsonb);
    n := jsonb_array_length(groups);
    if n = 0 then return 0; end if;
    txt := public.cel__norm(a #>> '{}');
    good := 0;
    for g in select * from jsonb_array_elements(groups) loop
      hit := false;
      for w in select jsonb_array_elements_text(g) loop
        if position(public.cel__norm(w) in txt) > 0 then hit := true; end if;
      end loop;
      if hit then good := good + 1; end if;
    end loop;
    ratio := good::numeric / n;
  end if;
  return round(pts * ratio, 2);
end $function$
;
