-- RC9 lot 6 · migration 21 : raccourcir la consigne de l'étape AC3 de CEL-LOG-02.
-- Les deux conditions sont conservées (LIBÉRER / ISOLER) ainsi que les exemples d'action.
-- Longueur : 202 → 162 caractères. Barème, corrigé, questions et documents inchangés.
-- Retour arrière : rc9/migrations/retour-arriere/annuler-21-consigne-ac3-cel-log-02.sql

update public.cel_missions
   set content = jsonb_set(content, '{steps,2,brief}', '"Pour chaque dossier, écris LIBÉRER ou ISOLER. LIBÉRER : le résultat respecte le critère. ISOLER : il faut agir — bloquer, adapter ou vérifier — selon la procédure."'::jsonb)
 where id = 'CEL-LOG-02' and status = 'published'
   and content#>>'{steps,2,title}' = 'AC3 · Décider du sort des dossiers'
   and content#>>'{steps,2,brief}' = 'Saisis LIBÉRER ou ISOLER pour chaque dossier. Pour « LIBÉRER », le résultat respecte le critère étudié. Pour « ISOLER », il faut intervenir, bloquer, adapter ou vérifier suivant la procédure du dossier.';
