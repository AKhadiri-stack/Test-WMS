-- RC9 lot 7 · migration 22 (PROPOSÉE, NON APPLIQUÉE) : rendre aux productions écrites les points
-- déjà annoncés à l'élève dans l'énoncé.
--
-- Pourquoi. Dans la série CEL-LOG, une question notée à la main porte ses points dans le corrigé :
-- elle compte dans le total et le professeur la note. Dans les missions ci-dessous, ces mêmes
-- questions portent « points: 0 » : les points affichés à l'élève n'existent pas dans le barème.
-- Cette migration ne change aucun poids choisi par le professeur : elle recopie dans le corrigé
-- le nombre de points que l'énoncé annonce déjà. Aucune réponse attendue n'est touchée.
--
-- Effet sur les copies déjà remises : le score enregistré à la remise (auto_score) n'est PAS
-- recalculé — seul cel_submit_attempt appelle le calcul, et uniquement au moment de la remise.
-- En revanche gatl_s_correction relit le corrigé de la version de la copie. Sur une base où des
-- copies existent déjà (production : 27 copies remises, aucune note saisie), appliquer ceci en
-- place changerait l'affichage de « Ma correction » de ces copies. Sur cette base, publier plutôt
-- une version 2 des missions : les copies remises restent rattachées à la version 1.
--
-- Retour arrière : rc9/migrations/retour-arriere/annuler-22-points-redactions.sql


update public.cel_missions
   set answer_key = jsonb_set(answer_key, '{q5,points}', '6'::jsonb)
 where id = 'CMD150-01' and status = 'published'
   and coalesce((answer_key#>>'{q5,manual}')::boolean, false) = true
   and coalesce((answer_key#>>'{q5,points}')::numeric, 0) = 0;

update public.cel_missions
   set answer_key = jsonb_set(answer_key, '{q7,points}', '5'::jsonb)
 where id = 'CMD150-02' and status = 'published'
   and coalesce((answer_key#>>'{q7,manual}')::boolean, false) = true
   and coalesce((answer_key#>>'{q7,points}')::numeric, 0) = 0;

update public.cel_missions
   set answer_key = jsonb_set(answer_key, '{q8,points}', '5'::jsonb)
 where id = 'CMD150-03' and status = 'published'
   and coalesce((answer_key#>>'{q8,manual}')::boolean, false) = true
   and coalesce((answer_key#>>'{q8,points}')::numeric, 0) = 0;

update public.cel_missions
   set answer_key = jsonb_set(answer_key, '{q5,points}', '5'::jsonb)
 where id = 'CMD150-04' and status = 'published'
   and coalesce((answer_key#>>'{q5,manual}')::boolean, false) = true
   and coalesce((answer_key#>>'{q5,points}')::numeric, 0) = 0;

update public.cel_missions
   set answer_key = jsonb_set(answer_key, '{q6,points}', '5'::jsonb)
 where id = 'CMD150-06' and status = 'published'
   and coalesce((answer_key#>>'{q6,manual}')::boolean, false) = true
   and coalesce((answer_key#>>'{q6,points}')::numeric, 0) = 0;

update public.cel_missions
   set answer_key = jsonb_set(answer_key, '{q2,points}', '3'::jsonb)
 where id = 'CMD150-07' and status = 'published'
   and coalesce((answer_key#>>'{q2,manual}')::boolean, false) = true
   and coalesce((answer_key#>>'{q2,points}')::numeric, 0) = 0;

update public.cel_missions
   set answer_key = jsonb_set(answer_key, '{q5,points}', '8'::jsonb)
 where id = 'CMD150-09' and status = 'published'
   and coalesce((answer_key#>>'{q5,manual}')::boolean, false) = true
   and coalesce((answer_key#>>'{q5,points}')::numeric, 0) = 0;

update public.cel_missions
   set answer_key = jsonb_set(answer_key, '{q4,points}', '3'::jsonb)
 where id = 'ECO-CONTRAT-01' and status = 'published'
   and coalesce((answer_key#>>'{q4,manual}')::boolean, false) = true
   and coalesce((answer_key#>>'{q4,points}')::numeric, 0) = 0;

update public.cel_missions
   set answer_key = jsonb_set(answer_key, '{q6,points}', '5'::jsonb)
 where id = 'ECO-CONTRAT-01' and status = 'published'
   and coalesce((answer_key#>>'{q6,manual}')::boolean, false) = true
   and coalesce((answer_key#>>'{q6,points}')::numeric, 0) = 0;

update public.cel_missions
   set answer_key = jsonb_set(answer_key, '{q4,points}', '4'::jsonb)
 where id = 'LOG-INV-01' and status = 'published'
   and coalesce((answer_key#>>'{q4,manual}')::boolean, false) = true
   and coalesce((answer_key#>>'{q4,points}')::numeric, 0) = 0;

update public.cel_missions
   set answer_key = jsonb_set(answer_key, '{q5,points}', '5'::jsonb)
 where id = 'RH-ACCUEIL-01' and status = 'published'
   and coalesce((answer_key#>>'{q5,manual}')::boolean, false) = true
   and coalesce((answer_key#>>'{q5,points}')::numeric, 0) = 0;
