-- Retour arrière de la migration 22 : remet « points: 0 » sur les productions écrites concernées.


update public.cel_missions
   set answer_key = jsonb_set(answer_key, '{q5,points}', '0'::jsonb)
 where id = 'CMD150-01' and status = 'published'
   and coalesce((answer_key#>>'{q5,points}')::numeric, 0) = 6;

update public.cel_missions
   set answer_key = jsonb_set(answer_key, '{q7,points}', '0'::jsonb)
 where id = 'CMD150-02' and status = 'published'
   and coalesce((answer_key#>>'{q7,points}')::numeric, 0) = 5;

update public.cel_missions
   set answer_key = jsonb_set(answer_key, '{q8,points}', '0'::jsonb)
 where id = 'CMD150-03' and status = 'published'
   and coalesce((answer_key#>>'{q8,points}')::numeric, 0) = 5;

update public.cel_missions
   set answer_key = jsonb_set(answer_key, '{q5,points}', '0'::jsonb)
 where id = 'CMD150-04' and status = 'published'
   and coalesce((answer_key#>>'{q5,points}')::numeric, 0) = 5;

update public.cel_missions
   set answer_key = jsonb_set(answer_key, '{q6,points}', '0'::jsonb)
 where id = 'CMD150-06' and status = 'published'
   and coalesce((answer_key#>>'{q6,points}')::numeric, 0) = 5;

update public.cel_missions
   set answer_key = jsonb_set(answer_key, '{q2,points}', '0'::jsonb)
 where id = 'CMD150-07' and status = 'published'
   and coalesce((answer_key#>>'{q2,points}')::numeric, 0) = 3;

update public.cel_missions
   set answer_key = jsonb_set(answer_key, '{q5,points}', '0'::jsonb)
 where id = 'CMD150-09' and status = 'published'
   and coalesce((answer_key#>>'{q5,points}')::numeric, 0) = 8;

update public.cel_missions
   set answer_key = jsonb_set(answer_key, '{q4,points}', '0'::jsonb)
 where id = 'ECO-CONTRAT-01' and status = 'published'
   and coalesce((answer_key#>>'{q4,points}')::numeric, 0) = 3;

update public.cel_missions
   set answer_key = jsonb_set(answer_key, '{q6,points}', '0'::jsonb)
 where id = 'ECO-CONTRAT-01' and status = 'published'
   and coalesce((answer_key#>>'{q6,points}')::numeric, 0) = 5;

update public.cel_missions
   set answer_key = jsonb_set(answer_key, '{q4,points}', '0'::jsonb)
 where id = 'LOG-INV-01' and status = 'published'
   and coalesce((answer_key#>>'{q4,points}')::numeric, 0) = 4;

update public.cel_missions
   set answer_key = jsonb_set(answer_key, '{q5,points}', '0'::jsonb)
 where id = 'RH-ACCUEIL-01' and status = 'published'
   and coalesce((answer_key#>>'{q5,points}')::numeric, 0) = 5;
