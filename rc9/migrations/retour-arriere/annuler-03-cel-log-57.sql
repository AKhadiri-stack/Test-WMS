update public.cel_missions m set content = jsonb_set(m.content,'{steps}', (
   select jsonb_agg(case when s ? 'questions' then jsonb_set(s,'{questions}',(select jsonb_agg(case when q->>'id'='pourquoi' then q - 'maxLength' else q end order by o2) from jsonb_array_elements(s->'questions') with ordinality x(q,o2))) else s end order by o) from jsonb_array_elements(m.content->'steps') with ordinality y(s,o)))
where m.id='CEL-LOG-57' and m.status='published';
