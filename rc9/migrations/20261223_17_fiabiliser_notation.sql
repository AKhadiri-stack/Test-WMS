-- RC9 lot 4 · Migration 17 · Fiabiliser la notation automatique (travail de Nova, branche audit/rc9-fiabilisation-20261223).
-- Appliquée sur gatl-dev le 23/12/2026 (migration Supabase « rc9_fiabiliser_notation »). NON appliquée sur gatl-pilote.
-- Trois défauts corrigés dans cel__score_item :
--   1. « multi » : une même case cochée plusieurs fois était comptée plusieurs fois (doublons désormais ignorés) ;
--   2. « order » : une réponse incomplète ou avec doublons recevait un crédit partiel trop généreux
--      (le dénominateur est maintenant le nombre de paires attendues, et une liste incomplète ou répétée vaut 0) ;
--   3. le score final est borné entre 0 et le barème de la question.
-- Vérifié : la liste de réponses acceptées « values » d'une question à choix (migration 13, CEL-LOG-66) continue de fonctionner,
-- et aucune des copies déjà enregistrées ne change de note.
-- Retour arrière : retour-arriere/cel__score_item-avant-migration-17.sql (rétablit la définition précédente).
-- Renumérotée 16 -> 17 à la fusion : la 16 était déjà prise par l'enrichissement du lot 4b.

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
    if abs(coalesce(public.cel__num(a), 'NaN'::numeric) - (k->>'value')::numeric) <= tol then ratio := 1;
    elsif coalesce((k->>'strict')::boolean, false) = false and (k->>'value')::numeric <> 0
          and abs(coalesce(public.cel__num(a), 'NaN'::numeric) - (k->>'value')::numeric) <= greatest(tol * 2, abs((k->>'value')::numeric) * 0.02) then
      ratio := 0.5; -- RC9 : démarche juste, écart d'arrondi ou de lecture ≤ 2 % : moitié des points
    end if;
  elsif typ = 'choice' then
    -- RC9 lot 4 : plusieurs réponses défendables (« values »), sinon la réponse unique (« value »)
    if jsonb_typeof(k->'values') = 'array' and jsonb_array_length(k->'values') > 0 then
      if exists (select 1 from jsonb_array_elements_text(k->'values') v where public.cel__norm(v) = public.cel__norm(a #>> '{}')) then ratio := 1; end if;
    elsif public.cel__norm(a #>> '{}') = public.cel__norm(k->>'value') then ratio := 1; end if;
  elsif typ = 'multi' then
    n := jsonb_array_length(k->'values');
    select count(*) filter (where x in (select jsonb_array_elements_text(k->'values'))),
           count(*) filter (where x not in (select jsonb_array_elements_text(k->'values')))
      into good, bad from (select distinct x from jsonb_array_elements_text(case when jsonb_typeof(a)='array' then a else '[]'::jsonb end) as e(x)) d;
    ratio := case when bad >= n then 0 else greatest(0, (good - 0.5 * bad)::numeric / greatest(n,1)) end; -- RC9 : une case en trop retire une demi-réponse
  elsif typ = 'order' then
    if a = k->'values' then ratio := 1;
    elsif jsonb_typeof(a) = 'array' and coalesce((k->>'strict')::boolean, false) = false and jsonb_array_length(k->'values') > 1
      and not exists (select 1 from jsonb_array_elements_text(a) x where x not in (select jsonb_array_elements_text(k->'values')))
      and (select count(*) = count(distinct x) from jsonb_array_elements_text(a) x) then
      -- RC9 : crédit partiel selon les paires dans le bon ordre (2r - 1 : un ordre au hasard vaut 0)
      select greatest(0, 2 * (count(*) filter (where pa.o < pb.o))::numeric / nullif((jsonb_array_length(k->'values') * (jsonb_array_length(k->'values') - 1) / 2), 0) - 1)
        into ratio
        from jsonb_array_elements_text(k->'values') with ordinality ka(v, i)
        join jsonb_array_elements_text(k->'values') with ordinality kb(v, j) on ka.i < kb.j
        join jsonb_array_elements_text(a) with ordinality pa(v, o) on pa.v = ka.v
        join jsonb_array_elements_text(a) with ordinality pb(v, o) on pb.v = kb.v;
      ratio := round(coalesce(ratio, 0) * 4) / 4; -- par quarts de point pour rester lisible
    end if;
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
  return round(greatest(0, least(pts, pts * ratio)), 2);
end $function$;
