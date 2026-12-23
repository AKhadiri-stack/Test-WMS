-- Retour arrière de la migration 27.
--
-- Principe : ne supprimer que les versions que la migration 27 a créées, c'est-à-dire
-- celles qui sont en « draft » ET sans aucune copie. Toute version publiée, et toute
-- version portant ne serait-ce qu'une copie, est laissée en place avec un avertissement.
-- Les copies, leurs notes et le barème de leur version ne sont donc jamais touchés.
--
-- À exécuter avant toute publication des nouvelles versions. Après publication et bascule
-- d'une classe, ce script refusera de supprimer, et c'est voulu : il faudra alors
-- repasser l'affectation sur la version précédente plutôt que supprimer quoi que ce soit.

do $$
declare r record; n_copies int;
begin
  for r in
    select m.id, m.version
      from public.cel_missions m
     where m.id in ('CMD150-01','CMD150-02','CMD150-03','CMD150-04','CMD150-06','CMD150-07',
                    'CMD150-09','ECO-CONTRAT-01','LOG-INV-01','RH-ACCUEIL-01')
       and m.version > 1
     order by m.id, m.version desc
  loop
    select count(*) into n_copies from public.cel_attempts
     where mission_id = r.id and mission_version = r.version;

    if n_copies > 0 then
      raise notice 'CONSERVÉE · % version % : % copie(s) rattachée(s)', r.id, r.version, n_copies;
    elsif (select status from public.cel_missions where id = r.id and version = r.version) <> 'draft' then
      raise notice 'CONSERVÉE · % version % : déjà publiée, suppression refusée', r.id, r.version;
    elsif exists (select 1 from public.cel_assignments a where a.mission_id = r.id and a.version = r.version) then
      raise notice 'CONSERVÉE · % version % : une affectation l''épingle', r.id, r.version;
    else
      delete from public.cel_missions where id = r.id and version = r.version;
      raise notice 'SUPPRIMÉE · % version % : brouillon sans copie', r.id, r.version;
    end if;
  end loop;
end $$;

-- Contrôle de sortie : aucune copie ni note n'a disparu.
select (select count(*) from public.cel_attempts) as copies,
       (select count(*) from public.cel_grades)   as notes,
       (select count(*) from public.cel_missions) as versions_de_mission;
