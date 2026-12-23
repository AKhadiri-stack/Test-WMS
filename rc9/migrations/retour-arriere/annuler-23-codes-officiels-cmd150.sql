-- Retour arrière de la migration 23 : retire les codes officiels ajoutés à content.competences.


update public.cel_missions
   set content = jsonb_set(content, '{competences}',
         (select coalesce(jsonb_agg(c), '[]'::jsonb) from jsonb_array_elements(content->'competences') c
           where c->>'source' is distinct from 'referentiel'))
 where id = 'CMD150-01' and status = 'published';

update public.cel_missions
   set content = jsonb_set(content, '{competences}',
         (select coalesce(jsonb_agg(c), '[]'::jsonb) from jsonb_array_elements(content->'competences') c
           where c->>'source' is distinct from 'referentiel'))
 where id = 'CMD150-02' and status = 'published';

update public.cel_missions
   set content = jsonb_set(content, '{competences}',
         (select coalesce(jsonb_agg(c), '[]'::jsonb) from jsonb_array_elements(content->'competences') c
           where c->>'source' is distinct from 'referentiel'))
 where id = 'CMD150-03' and status = 'published';

update public.cel_missions
   set content = jsonb_set(content, '{competences}',
         (select coalesce(jsonb_agg(c), '[]'::jsonb) from jsonb_array_elements(content->'competences') c
           where c->>'source' is distinct from 'referentiel'))
 where id = 'CMD150-04' and status = 'published';

update public.cel_missions
   set content = jsonb_set(content, '{competences}',
         (select coalesce(jsonb_agg(c), '[]'::jsonb) from jsonb_array_elements(content->'competences') c
           where c->>'source' is distinct from 'referentiel'))
 where id = 'CMD150-05' and status = 'published';

update public.cel_missions
   set content = jsonb_set(content, '{competences}',
         (select coalesce(jsonb_agg(c), '[]'::jsonb) from jsonb_array_elements(content->'competences') c
           where c->>'source' is distinct from 'referentiel'))
 where id = 'CMD150-06' and status = 'published';

update public.cel_missions
   set content = jsonb_set(content, '{competences}',
         (select coalesce(jsonb_agg(c), '[]'::jsonb) from jsonb_array_elements(content->'competences') c
           where c->>'source' is distinct from 'referentiel'))
 where id = 'CMD150-07' and status = 'published';

update public.cel_missions
   set content = jsonb_set(content, '{competences}',
         (select coalesce(jsonb_agg(c), '[]'::jsonb) from jsonb_array_elements(content->'competences') c
           where c->>'source' is distinct from 'referentiel'))
 where id = 'CMD150-08' and status = 'published';

update public.cel_missions
   set content = jsonb_set(content, '{competences}',
         (select coalesce(jsonb_agg(c), '[]'::jsonb) from jsonb_array_elements(content->'competences') c
           where c->>'source' is distinct from 'referentiel'))
 where id = 'CMD150-09' and status = 'published';
