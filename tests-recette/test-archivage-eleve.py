#!/usr/bin/env python3
"""Circuit « Archiver » vu par un compte élève fictif : l'exercice disparaît du catalogue et son
ouverture directe est refusée avec un message clair, la copie et la note restent visibles.
Le serveur est simulé ici ; le même scénario a été joué pour de vrai sur gatl-dev avec un élève
fictif de CAP-DEV (voir supabase-recette/05-p4-archivage.sql)."""
import subprocess, sys, time, json
from playwright.sync_api import sync_playwright
RACINE = '/home/claude/pub/recette-rc8'
srv = subprocess.Popen([sys.executable, '-m', 'http.server', '8808', '--bind', '127.0.0.1'], cwd=RACINE,
                       stdout=subprocess.DEVNULL, stderr=subprocess.DEVNULL); time.sleep(1)
R = []
def noter(n, ok, d=''): R.append(bool(ok)); print(('✅' if ok else '❌'), n, str(d)[:190])
MISSION = {'id': 'CEL-LOG-01', 'version': 1, 'status': 'published', 'title': 'Essai archivage', 'service': 'Logistique',
           'summary': 'Test', 'steps': [{'title': 'E1', 'brief': 'b', 'questions': [{'id': 'q1', 'type': 'short', 'label': 'Réponse ?'}]}],
           'documents': [], 'objectives': [], 'competences': [], 'reflection': [], 'consolidation': [], 'rubric': [], 'hints': [], 'intro': []}
etat = {'archive': False, 'note_publiee': True}

def routeur(route):
    nom = route.request.url.rsplit('/', 1)[-1].split('?')[0]
    a = json.loads(route.request.post_data or '{}')
    if nom.startswith('gatl_student_hours'):
        return route.fulfill(status=200, content_type='application/json', body='{"open":true,"server_time":"2026-12-17T09:00:00Z","next_change":"2026-12-17T17:00:00Z"}')
    if nom == 'gatl_portal_login':
        return route.fulfill(status=200, content_type='application/json', body=json.dumps({'token': 'TOK', 'student': {'id': 'e1', 'identifier': 'TEST-ECHO', 'display_name': 'Echo Test'}, 'class': {'id': 'c1', 'code': 'CAP-DEV', 'label': 'Test'}, 'teams': []}))
    if nom == 'cel_catalog':
        # cel_catalog ne liste que les versions publiées : une version archivée en disparaît
        return route.fulfill(status=200, content_type='application/json', body=json.dumps([] if etat['archive'] else [{'id': 'CEL-LOG-01', 'version': 1, 'title': 'Essai archivage', 'service': 'Logistique', 'summary': 'Test', 'levels': ['2'], 'duration': 60}]))
    if nom == 'cel_student_dashboard':
        return route.fulfill(status=200, content_type='application/json', body=json.dumps({
            'assignments': [{'mission_id': 'CEL-LOG-01', 'version': 1, 'unlocked': not etat['archive'], 'title': 'Essai archivage'}],
            'attempts': [dict({'id': 'a1', 'mission_id': 'CEL-LOG-01', 'mission_version': 1, 'status': 'submitted', 'rev': 2,
                          'current_step': 0, 'steps_done': [], 'updated_at': '2026-12-17T10:00:00Z', 'submitted_at': '2026-12-17T10:00:00Z'},
                          **({'grade': {'score': 15, 'max': 20, 'comment': 'Bon travail'}} if etat['note_publiee'] else {}))]}))
    if nom == 'cel_get_mission':
        if etat['archive']:
            return route.fulfill(status=400, content_type='application/json', body='{"message":"EXERCICE_ARCHIVE"}')
        return route.fulfill(status=200, content_type='application/json', body=json.dumps(MISSION))
    if nom in ('cel_load_attempt',):
        return route.fulfill(status=200, content_type='application/json', body='null')
    return route.fulfill(status=200, content_type='application/json', body='{}')

with sync_playwright() as p:
    b = p.chromium.launch(executable_path='/usr/bin/google-chrome', args=['--no-sandbox'])
    for w, h, nom in [(1366, 768, 'ordinateur'), (1280, 720, 'Chromebook')]:
        pg = b.new_page(viewport={'width': w, 'height': h}); err = []
        pg.on('pageerror', lambda e: err.append(str(e)[:140]))
        pg.route('https://bknuhbaitmtmtvkfeyxf.supabase.co/**', routeur)
        tag = '[%s]' % nom
        etat['archive'] = False
        pg.goto('http://127.0.0.1:8808/activites-gatl.html'); pg.wait_for_timeout(1200)
        pg.fill('#code', 'ABCDEFGHJKLM'); pg.click('#login button'); pg.wait_for_timeout(1800)
        noter(tag + ' avant archivage : l’exercice est au catalogue de l’élève', pg.locator('#cards').inner_text().count('Essai archivage') >= 1, pg.locator('#cards').inner_text().replace('\n', ' ')[:80])

        # le professeur archive
        etat['archive'] = True
        pg.reload(); pg.wait_for_timeout(2200)
        noter(tag + ' après archivage : plus d’exercice ouvrable au catalogue',
              pg.locator('#cards article:not([data-retire])').count() == 0 and pg.locator('#cards button').count() == 0,
              pg.locator('#cards').inner_text().replace('\n', ' ')[:110])
        # carte « Exercice retiré » en lecture seule
        carte = pg.locator('#cards article[data-retire]')
        noter(tag + ' après archivage : une carte « Exercice retiré » remplace l’exercice', carte.count() == 1, pg.locator('#cards').inner_text().replace('\n', ' ')[:120])
        txt_c = carte.inner_text()
        noter(tag + ' la carte montre le titre et la version', 'Essai archivage' in txt_c and 'Version 1' in txt_c, txt_c.replace('\n', ' ')[:120])
        noter(tag + ' la note publiée et le commentaire restent visibles', '15/20' in txt_c and 'Bon travail' in txt_c, txt_c.replace('\n', ' ')[:120])
        noter(tag + ' la carte dit que l’énoncé n’est plus accessible', 'n’est plus accessible' in txt_c)
        noter(tag + ' aucun bouton pour relancer l’exercice', carte.locator('button, a').count() == 0, carte.locator('button, a').count())
        noter(tag + ' aucun corrigé affiché', 'corrig' not in txt_c.lower())

        # ouverture directe forcée (comme un lien gardé ou un appel direct)
        msg = pg.evaluate("""async () => {
          const r = await fetch('https://bknuhbaitmtmtvkfeyxf.supabase.co/rest/v1/rpc/cel_get_mission', {method:'POST',
            headers:{apikey:'x','Content-Type':'application/json'}, body: JSON.stringify({p_id:'CEL-LOG-01', p_token:'TOK'})});
          return [r.status, (await r.json()).message]; }""")
        noter(tag + ' ouverture directe refusée par le serveur', msg[0] >= 400 and msg[1] == 'EXERCICE_ARCHIVE', msg)
        affiche = pg.evaluate("() => typeof texteAcces === 'function' ? texteAcces(new Error('EXERCICE_ARCHIVE')) : null")
        noter(tag + ' la page traduit le refus en message clair pour l’élève', affiche and 'retiré par ton professeur' in affiche and 'conservées' in affiche, affiche)
        pg.screenshot(path='/home/claude/tests-1612/archivage-eleve-%s.png' % w)

        # --- note NON publiée : rien de la correction ne doit apparaître
        etat['note_publiee'] = False
        pg.reload(); pg.wait_for_timeout(2200)
        carte = pg.locator('#cards article[data-retire]')
        txt_n = carte.inner_text() if carte.count() else ''
        noter(tag + ' note non publiée : la carte reste, sans note ni commentaire',
              carte.count() == 1 and 'Aucune note publiée' in txt_n and '15/20' not in txt_n and 'Bon travail' not in txt_n, txt_n.replace('\n', ' ')[:120])
        etat['note_publiee'] = True
        noter(tag + ' aucune erreur JavaScript', not err, err[:2])
        pg.close()
    b.close()
srv.terminate(); print(f'{sum(R)}/{len(R)}')
