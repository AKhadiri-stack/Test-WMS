-- RC9 lot 9 · nettoyage des deux brouillons fictifs créés pendant l'essai de versionnement.
-- Base : gatl-dev uniquement. À n'exécuter qu'après accord explicite.
--
-- Cibles, et elles seules :
--   fa77575f-7f56-4b9b-bbe6-a64addc41b4f  TEST-ALPHA  CEL-LOG-69 v2  brouillon du 23/12 18:54:54
--   3f2370a3-55fb-4fb6-8a3d-1bcb5912f176  TEST-BRAVO  CEL-LOG-69 v2  brouillon du 23/12 18:54:33
--
-- NE SONT PAS TOUCHÉS :
--   e1a1e35d-…  RC8-E2E-TEST  v1  copie remise
--   8c7cec9d-…  TEST-ALPHA    v1  copie remise et notée 3/20 publiée
--   1270b538-…  TEST-BRAVO    v1  brouillon conservé volontairement : il sert à démontrer
--                                  qu'un brouillon d'ancienne version reste repérable
--
-- Cascades déclarées sur cel_attempts (toutes ON DELETE CASCADE) et volume mesuré pour ces deux
-- identifiants : cel_attempt_snapshots 2 lignes ; cel_evaluations 0 ; cel_events 0 ;
-- cel_grade_history 0 ; cel_grades 0. Total : 2 copies + 2 instantanés = 4 lignes.

begin;

-- 1. Contrôles préalables. Toute divergence annule l'ensemble de la transaction.
do $$
declare n int;
begin
  select count(*) into n
    from public.cel_attempts t
    join public.cel_students s on s.id = t.student_id
    join public.cel_classes  c on c.id = t.class_id
   where t.id in ('fa77575f-7f56-4b9b-bbe6-a64addc41b4f', '3f2370a3-55fb-4fb6-8a3d-1bcb5912f176')
     and t.status = 'draft'
     and t.submitted_at is null
     and t.mission_id = 'CEL-LOG-69'
     and t.mission_version = 2
     and c.code = '2GATL-DEV'
     and s.display_name like '[FICTIF]%'
     and not exists (select 1 from public.cel_grades g where g.attempt_id = t.id);
  if n <> 2 then
    raise exception 'NETTOYAGE REFUSE : % copie(s) satisfont les controles au lieu de 2', n;
  end if;
end $$;

-- 2. Suppression, avec les mêmes conditions répétées sur le DELETE lui-même.
delete from public.cel_attempts t
 using public.cel_students s, public.cel_classes c
 where s.id = t.student_id
   and c.id = t.class_id
   and t.id in ('fa77575f-7f56-4b9b-bbe6-a64addc41b4f', '3f2370a3-55fb-4fb6-8a3d-1bcb5912f176')
   and t.status = 'draft'
   and t.submitted_at is null
   and t.mission_id = 'CEL-LOG-69'
   and t.mission_version = 2
   and c.code = '2GATL-DEV'
   and s.display_name like '[FICTIF]%';

-- 3. Contrôle de sortie : les deux cibles ont disparu, les trois autres copies sont intactes.
do $$
declare restant int; conserve int;
begin
  select count(*) into restant from public.cel_attempts
   where id in ('fa77575f-7f56-4b9b-bbe6-a64addc41b4f', '3f2370a3-55fb-4fb6-8a3d-1bcb5912f176');
  select count(*) into conserve from public.cel_attempts
   where id in ('e1a1e35d-4688-4c4c-b032-169138df7e3e',
                '8c7cec9d-b066-4146-a4f8-5358d823c958',
                '1270b538-068a-4f98-8ffb-cff3b35e4b67');
  if restant <> 0 then raise exception 'ECHEC : % copie(s) cible(s) subsistent', restant; end if;
  if conserve <> 3 then raise exception 'ECHEC : % copie(s) a conserver au lieu de 3', conserve; end if;
end $$;

commit;

-- 4. Lecture de contrôle, après validation de la transaction.
select s.identifier, t.mission_version, t.status, t.updated_at::timestamp(0) as derniere_maj
  from public.cel_attempts t join public.cel_students s on s.id = t.student_id
 where t.mission_id = 'CEL-LOG-69'
 order by t.mission_version, s.identifier;
