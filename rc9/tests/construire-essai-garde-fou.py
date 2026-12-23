#!/usr/bin/env python3
"""Reconstruit rc9/tests/essai-garde-fou-bareme.sql en recopiant les garde-fous
depuis le fichier de migration, pour que le test et l'installation ne puissent pas diverger."""
import re, sys, pathlib
racine = pathlib.Path(__file__).resolve().parents[2]
mig = (racine/'rc9/migrations/20261224_28_garde_fou_bareme_A_VALIDER.sql').read_text(encoding='utf-8')
test = racine/'rc9/tests/essai-garde-fou-bareme.sql'
s = test.read_text(encoding='utf-8')

def fonction(nom):
    i = mig.index(f'create or replace function public.{nom}()')
    j = mig.index('$function$;', i) + len('$function$;')
    return mig[i:j] + '\n'

bloc = ('-- ===== A · Pose des deux garde-fous =====\n'
        '-- Les deux fonctions ci-dessous sont RECOPIEES MOT POUR MOT depuis\n'
        '-- rc9/migrations/20261224_28_garde_fou_bareme_A_VALIDER.sql par ce script :\n'
        '--   python3 rc9/tests/construire-essai-garde-fou.py\n'
        '-- Ne jamais les editer a la main ici : une divergence ferait tester autre chose\n'
        '-- que ce qui sera installe. C est exactement l erreur commise le 24/12.\n\n'
        + fonction('cel__bareme_inchange') + '\n'
        + fonction('cel__bareme_premiere_note') + '\n'
        + 'revoke all on function public.cel__bareme_inchange() from public, anon, authenticated, service_role;\n'
        + 'revoke all on function public.cel__bareme_premiere_note() from public, anon, authenticated, service_role;\n\n'
        + 'drop trigger if exists cel_grades_bareme_inchange on public.cel_grades;\n'
        + 'drop trigger if exists cel_grades_bareme_premiere_note on public.cel_grades;\n'
        + 'create trigger cel_grades_bareme_inchange before update of max on public.cel_grades\n'
        + '  for each row execute function public.cel__bareme_inchange();\n'
        + 'create trigger cel_grades_bareme_premiere_note before insert on public.cel_grades\n'
        + '  for each row execute function public.cel__bareme_premiere_note();\n\n')

i = s.index('-- ===== A · Pose des deux garde-fous =====')
j = s.index('-- ===== B · Donnees relevees AVANT tout changement de role =====')
test.write_text(s[:i] + bloc + s[j:], encoding='utf-8')

# Controles
neuf = test.read_text(encoding='utf-8')
f2 = neuf[neuf.index('create or replace function public.cel__bareme_premiere_note'):
          neuf.index('revoke all on function public.cel__bareme_inchange')]
assert 'raise exception' in f2 and 'BAREME_NON_VERIFIABLE' in f2, 'refus explicite absent du test'
assert not re.search(r"raise notice 'BAREME_NON_VERIFIABLE : copie[^;]*;\s*return new;", f2), 'acceptation silencieuse presente'
assert neuf.index('create or replace function public.cel__bareme_premiere_note') < neuf.index('revoke all on function public.cel__bareme_premiere_note'), 'revoke avant creation'
assert 'savepoint' not in neuf.lower().replace('rollback to savepoint » : il annulerait','') or neuf.lower().count('savepoint') <= 2
print('test reconstruit et verifie : refus explicite present, ordre correct, aucun savepoint actif')
