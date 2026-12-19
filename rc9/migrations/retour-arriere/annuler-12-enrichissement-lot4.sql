-- Annule la migration 12 : indices remis à [] là où la clé existait vide, clés retirées là où elles n'existaient pas.
update public.cel_missions set content = jsonb_set(content,'{hints}','[]'::jsonb) where id = 'CAP-BUS-27';
update public.cel_missions set content = jsonb_set(content,'{hints}','[]'::jsonb) where id = 'CEL-LOG-66';
update public.cel_missions set content = jsonb_set(content,'{hints}','[]'::jsonb) where id = 'CEL-LOG-67';
update public.cel_missions set content = jsonb_set(content,'{hints}','[]'::jsonb) where id = 'CEL-LOG-72';
update public.cel_missions set content = jsonb_set(content,'{hints}','[]'::jsonb) where id = 'CEL-LOG-75';
update public.cel_missions set content = jsonb_set(content,'{hints}','[]'::jsonb) where id = 'CEL-LOG-77';
update public.cel_missions set content = jsonb_set(content,'{hints}','[]'::jsonb) where id = 'CEL-LOG-82';
update public.cel_missions set content = ((content - 'objectives') - 'hints') where id = 'CMD150-09';
update public.cel_missions set content = ((content - 'objectives') - 'hints') where id = 'PORT-ATL-01';
update public.cel_missions set content = (content - 'hints') where id = 'PORT-INV-EXPEDITION-03';
update public.cel_missions set content = (content - 'objectives') where id = 'DST-03';
update public.cel_missions set content = (content - 'objectives') where id = 'DST-04';
