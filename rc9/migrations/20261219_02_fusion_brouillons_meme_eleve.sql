-- RC9 · Correctif perte de données : deux onglets ou appareils du même élève.
-- Avant : la fusion question par question n'avait lieu que si la sauvegarde précédente venait d'un autre membre du binôme ;
-- une sauvegarde partie d'une révision dépassée remplaçait tout le brouillon. Après : fusion dès que p_base_rev < rev.
-- Appliquée sur gatl-dev le 19/12/2026 (migration rc9_fusion_brouillons_meme_eleve), testée par l'API réelle.
do $$
declare d text; n text;
begin
  d := pg_get_functiondef('public.cel_save_attempt(text,text,integer,uuid,jsonb,integer,jsonb,integer)'::regprocedure);
  n := replace(d, 'if coalesce(p_base_rev, 0) < t.rev and t.last_saved_by is distinct from s.id then',
                  'if coalesce(p_base_rev, 0) < t.rev then -- RC9 : fusion aussi pour le même élève (deux onglets ou deux appareils)');
  if n = d then raise exception 'RC9 : motif introuvable dans cel_save_attempt, rien modifié'; end if;
  execute n;
end $$;
