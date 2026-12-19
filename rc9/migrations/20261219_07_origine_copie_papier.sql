-- RC9 · Notes : origine « copie papier » conservée (au lieu de « saisie »).
alter table public.gatl_grades drop constraint gatl_grades_based_on_check;
alter table public.gatl_grades add constraint gatl_grades_based_on_check check (based_on = any (array['saisie','proposition-validee','copie papier']));
do $$ declare d text; n text; begin
  d := pg_get_functiondef('public.gatl_t_grade_set(uuid, uuid, text, numeric, numeric, text, jsonb, text)'::regprocedure);
  n := replace(d, $a$case when p_based_on = 'proposition-validee' then 'proposition-validee' else 'saisie' end$a$,
                  $a$case when p_based_on in ('proposition-validee', 'copie papier') then p_based_on else 'saisie' end$a$);
  if n = d then raise exception 'motif introuvable'; end if; execute n; end $$;
