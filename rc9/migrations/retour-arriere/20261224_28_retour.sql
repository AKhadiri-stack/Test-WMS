-- Retour arrière du garde-fou de barème : retire les deux déclencheurs et leurs fonctions.
-- Aucune note n'est touchée. Après ce retour, un enregistrement peut de nouveau changer le
-- barème d'une note existante, et une première note peut en poser un faux, sans avertissement.
drop trigger if exists cel_grades_bareme_inchange on public.cel_grades;
drop trigger if exists cel_grades_bareme_premiere_note on public.cel_grades;
drop function if exists public.cel__bareme_inchange();
drop function if exists public.cel__bareme_premiere_note();
