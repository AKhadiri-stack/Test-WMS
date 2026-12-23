-- Retour arrière : supprime les versions créées par la migration 27, tant qu'aucune copie
-- n'y est rattachée. Refuse de supprimer une version qui porte des copies d'élèves.
do $$
declare r record; n int;
begin
  for r in select id, max(version) as v from public.cel_missions
            where id in ('CMD150-01','CMD150-02','CMD150-03','CMD150-04','CMD150-06',
                         'CMD150-07','CMD150-09','ECO-CONTRAT-01','LOG-INV-01','RH-ACCUEIL-01')
            group by id
  loop
    if r.v > 1 then
      select count(*) into n from public.cel_attempts
       where mission_id = r.id and mission_version = r.v;
      if n > 0 then
        raise notice 'MISSION % version % conservée : % copie(s) rattachée(s)', r.id, r.v, n;
      else
        delete from public.cel_missions where id = r.id and version = r.v;
        raise notice 'MISSION % version % supprimée', r.id, r.v;
      end if;
    end if;
  end loop;
end $$;
