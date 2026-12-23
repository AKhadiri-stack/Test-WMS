-- Retour arrière de la migration 21 : rétablit la consigne AC3 d'origine de CEL-LOG-02.

update public.cel_missions
   set content = jsonb_set(content, '{steps,2,brief}', '"Saisis LIBÉRER ou ISOLER pour chaque dossier. Pour « LIBÉRER », le résultat respecte le critère étudié. Pour « ISOLER », il faut intervenir, bloquer, adapter ou vérifier suivant la procédure du dossier."'::jsonb)
 where id = 'CEL-LOG-02' and status = 'published'
   and content#>>'{steps,2,brief}' = 'Pour chaque dossier, écris LIBÉRER ou ISOLER. LIBÉRER : le résultat respecte le critère. ISOLER : il faut agir — bloquer, adapter ou vérifier — selon la procédure.';
