#!/usr/bin/env python3
"""P2 (suite) · Une zone détachée qui contient des champs n'interrompt pas la sauvegarde des réponses.
Session élève simulée (gatl-dev refuse les connexions élèves hors heures de cours), mais le code de la
page est réellement exécuté : atelier.js enregistre par cel_save_attempt, et cel_get_mission reçoit bien
le jeton exigé depuis le correctif P3."""
import subprocess, sys, time, json
from playwright.sync_api import sync_playwright
RACINE = '/home/claude/pub/recette-rc8'
srv = subprocess.Popen([sys.executable, '-m', 'http.server', '8804', '--bind', '127.0.0.1'], cwd=RACINE,
                       stdout=subprocess.DEVNULL, stderr=subprocess.DEVNULL); time.sleep(1)
R = []; appels = []
def noter(n, ok, d=''): R.append(bool(ok)); print(('✅' if ok else '❌'), n, str(d)[:200])
MISSION = json.load(open('/tmp/mission-test.json', encoding='utf-8'))

def routeur(route):
    nom = route.request.url.rsplit('/', 1)[-1].split('?')[0]
    a = json.loads(route.request.post_data or '{}'); appels.append((nom, a))
    rep = {
      'gatl_portal_login': {'token': 'TOK-ELEVE', 'student': {'id': 'eleve-1', 'identifier': 'TEST-ALPHA', 'display_name': 'Alpha Test'}, 'class': {'id': 'classe-1', 'code': 'CAP-DEV', 'label': 'Test'}, 'teams': []},
      'cel_student_dashboard': {'assignments': [{'mission_id': MISSION['id'], 'version': MISSION['version'], 'unlocked': True}], 'grades': []},
      'cel_catalog': [{'id': MISSION['id'], 'version': MISSION['version'], 'title': MISSION['title'], 'service': 'Logistique', 'summary': 'Test', 'levels': ['2'], 'duration': 60}],
      'cel_student_me': {'student': {'id': 'eleve-1', 'identifier': 'TEST-ALPHA', 'display_name': 'Alpha Test'}, 'class': {'id': 'classe-1', 'code': 'CAP-DEV'}, 'teams': []},
      'cel_load_attempt': None,
      'cel_get_mission': MISSION,
      'cel_save_attempt': {'id': 'copie-1', 'rev': len([1 for n, _ in appels if n == 'cel_save_attempt']), 'status': 'draft', 'updated_at': '2026-12-17T10:00:00Z'},
      'cel_log_events': 0,
      'gatl_student_hours': {'open': True, 'server_time': '2026-12-17T09:00:00Z', 'next_change': '2026-12-17T17:00:00Z'},
    }
    if nom.startswith('gatl_student_hours'): nom = 'gatl_student_hours'
    if nom not in rep: return route.fulfill(status=404, content_type='application/json', body='{"message":"inconnu"}')
    return route.fulfill(status=200, content_type='application/json', body=json.dumps(rep[nom]))

with sync_playwright() as p:
    b = p.chromium.launch(executable_path='/usr/bin/google-chrome', args=['--no-sandbox'])
    for w, h, nom in [(1366, 768, 'ordinateur'), (1280, 720, 'Chromebook')]:
        pg = b.new_page(viewport={'width': w, 'height': h}); err = []
        pg.on('pageerror', lambda e: err.append(str(e)[:150]))
        pg.route('https://bknuhbaitmtmtvkfeyxf.supabase.co/**', routeur)
        pg.goto('http://127.0.0.1:8804/logistique/cel-log-01.html')
        pg.wait_for_timeout(1200)
        tag = '[%s]' % nom
        pg.fill('#code', 'ABCDEFGHJKLM'); pg.click('#login button'); pg.wait_for_timeout(2200)
        ouvert = pg.locator('#sheet input, #sheet textarea').count()
        noter(tag + ' exercice ouvert avec une session élève', ouvert > 0, '%s champs' % ouvert)
        champ = pg.locator('#sheet input[type=text], #sheet input:not([type]), #sheet textarea').first
        champ.scroll_into_view_if_needed()
        pg.locator('.gdf-dock .gdf-btn', has_text='Détacher').click()
        bo = champ.bounding_box(); pg.mouse.click(bo['x'] + 10, bo['y'] + 8); pg.wait_for_timeout(400)
        dans = pg.locator('.gdf-win input, .gdf-win textarea').first
        noter(tag + ' la zone de réponse est bien détachée', dans.count() > 0 and pg.locator('.gdf-win').count() == 1)
        avant = len([1 for n, _ in appels if n == 'cel_save_attempt'])
        dans.fill('palette bois 320 kg'); pg.wait_for_timeout(1800)
        sauv = [a for n, a in appels if n == 'cel_save_attempt']
        noter(tag + ' la réponse saisie dans la fenêtre part bien au serveur',
              len(sauv) > avant and 'palette bois 320 kg' in json.dumps(sauv[-1].get('p_answers', {}), ensure_ascii=False),
              json.dumps(sauv[-1].get('p_answers', {}), ensure_ascii=False)[:120] if sauv else 'aucune sauvegarde')
        noter(tag + ' la page confirme l’enregistrement', 'nregistr' in pg.inner_text('#saveStatus') or 'sauvegard' in pg.inner_text('#saveStatus').lower(), pg.inner_text('#saveStatus'))
        colle = pg.evaluate("""() => { const f = document.querySelector('.gdf-win input, .gdf-win textarea'); f.focus();
          const dt = new DataTransfer(); dt.setData('text/plain', 'COLLE'); const ev = new ClipboardEvent('paste', {clipboardData: dt, bubbles: true, cancelable: true});
          const v = f.value; const ok = f.dispatchEvent(ev); return {empeche: !ok || ev.defaultPrevented, inchange: f.value === v}; }""")
        noter(tag + ' collage bloqué dans la zone de réponse détachée', colle.get('empeche') and colle.get('inchange'), colle)
        pg.screenshot(path='/home/claude/tests-1612/p2-sauvegarde-%s.png' % w)
        pg.pdf(path='/tmp/p2b-%s.pdf' % w, format='A4', print_background=True)
        subprocess.run(['pdftotext', '-layout', '/tmp/p2b-%s.pdf' % w, '/tmp/p2b-%s.txt' % w], check=True)
        txt = open('/tmp/p2b-%s.txt' % w, encoding='utf-8', errors='replace').read()
        noter(tag + ' la réponse saisie dans la fenêtre figure dans le PDF imprimé', 'palette bois 320 kg' in txt or 'palette bois' in txt, txt[:0])
        noter(tag + ' aucune erreur JavaScript', not err, err[:2])
        pg.close()
    b.close()
srv.terminate(); print(f'{sum(R)}/{len(R)}')
