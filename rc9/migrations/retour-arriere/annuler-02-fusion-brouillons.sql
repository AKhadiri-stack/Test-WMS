-- Remet l'ancienne condition (fusion seulement entre membres d'un binôme). Aucune donnée modifiée.
do $$ declare d text; n text; begin
  d := pg_get_functiondef('public.cel_save_attempt(text,text,integer,uuid,jsonb,integer,jsonb,integer)'::regprocedure);
  n := replace(d, 'if coalesce(p_base_rev, 0) < t.rev then -- RC9 : fusion aussi pour le même élève (deux onglets ou deux appareils)',
                  'if coalesce(p_base_rev, 0) < t.rev and t.last_saved_by is distinct from s.id then');
  if n = d then raise exception 'motif RC9 introuvable'; end if; execute n; end $$;
-- Pour gatl-pilote, la définition complète d'origine est aussi conservée : retour-arriere-cel_save_attempt-gatl-pilote-20261219.sql
