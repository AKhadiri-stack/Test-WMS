-- RC9 · Réponses courtes : limite par défaut de 40 caractères appliquée par l'interface aux questions de type « short ».
-- Exception : la justification CEL-LOG-57 / pourquoi garde 100 caractères. Appliquée sur gatl-dev le 19/12/2026.
update public.cel_missions m set content = jsonb_set(m.content,'{steps}', (
   select jsonb_agg(case when s ? 'questions' then jsonb_set(s,'{questions}',(select jsonb_agg(case when q->>'id'='pourquoi' and q->>'type'='short' then q || '{"maxLength":100}'::jsonb else q end order by o2) from jsonb_array_elements(s->'questions') with ordinality x(q,o2))) else s end order by o) from jsonb_array_elements(m.content->'steps') with ordinality y(s,o)))
where m.id='CEL-LOG-57' and m.status='published';
