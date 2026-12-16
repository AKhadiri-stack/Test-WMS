#!/usr/bin/env python3
"""Portail élève : carte « Exercice retiré » en lecture seule, avant et après archivage."""
import subprocess, sys, time, json
from playwright.sync_api import sync_playwright
RACINE = '/home/claude/pub/recette-rc8'
srv = subprocess.Popen([sys.executable, '-m', 'http.server', '8809', '--bind', '127.0.0.1'], cwd=RACINE,
                       stdout=subprocess.DEVNULL, stderr=subprocess.DEVNULL); time.sleep(1)
R = []
def noter(n, ok, d=''): R.append(bool(ok)); print(('✅' if ok else '❌'), n, str(d)[:190])
etat = {'archive': False, 'note_publiee': True}
MISSION = {'id': 'CEL-LOG-01', 'version': 1, 'title': 'Essai archivage', 'service': 'Logistique', 'summary': 'Test',
           'levels': ['2'], 'duration': 60, 'module': 'Réception'}

def routeur(route):
    nom = route.request.url.rsplit('/', 1)[-1].split('?')[0]
    if nom.startswith('gatl_student_hours'):
        return route.fulfill(status=200, content_type='application/json', body='{"open":true,"server_time":"2026-12-17T09:00:00Z","next_change":"2026-12-17T17:00:00Z"}')
    if nom == 'gatl_portal_login':
        return route.fulfill(status=200, content_type='application/json', body=json.dumps({'token': 'TOK', 'student': {'id': 'e1', 'identifier': 'TEST-ECHO', 'display_name': 'Echo Test'}, 'class': {'id': 'c1', 'code': 'CAP-DEV', 'label': 'Test'}, 'teams': []}))
    if nom == 'gatl_platform_status':
        return route.fulfill(status=200, content_type='application/json', body='true')
    if nom in ('gatl_platform_catalog', 'gatl_portal_catalog'):
        return route.fulfill(status=200, content_type='application/json', body=json.dumps({'missions': [] if etat['archive'] else [MISSION], 'teams': []}))
    if nom == 'cel_catalog':
        return route.fulfill(status=200, content_type='application/json', body=json.dumps([] if etat['archive'] else [MISSION]))
    if nom == 'cel_student_dashboard':
        att = {'id': 'a1', 'mission_id': 'CEL-LOG-01', 'mission_version': 1, 'status': 'submitted', 'rev': 2,
               'current_step': 0, 'steps_done': [], 'updated_at': '2026-12-17T10:00:00Z', 'submitted_at': '2026-12-17T10:00:00Z'}
        if etat['note_publiee']: att['grade'] = {'score': 15, 'max': 20, 'comment': 'Bon travail'}
        return route.fulfill(status=200, content_type='application/json', body=json.dumps({
            'assignments': [{'mission_id': 'CEL-LOG-01', 'version': 1, 'unlocked': not etat['archive'], 'title': 'Essai archivage'}],
            'attempts': [att]}))
    if nom == 'gatl_student_open_activities':
        return route.fulfill(status=200, content_type='application/json', body='[]')
    return route.fulfill(status=200, content_type='application/json', body='null')

with sync_playwright() as p:
    b = p.chromium.launch(executable_path='/usr/bin/google-chrome', args=['--no-sandbox'])
    for w, h, nom in [(1366, 768, 'ordinateur'), (1280, 720, 'Chromebook')]:
        pg = b.new_page(viewport={'width': w, 'height': h}); err = []
        pg.on('pageerror', lambda e: err.append(str(e)[:150]))
        pg.route('https://bknuhbaitmtmtvkfeyxf.supabase.co/**', routeur)
        tag = '[%s]' % nom
        etat['archive'] = False; etat['note_publiee'] = True
        pg.goto('http://127.0.0.1:8809/plateforme-eleves.html'); pg.wait_for_timeout(1500)
        if pg.locator('#code').count():
            pg.fill('#code', 'ABCDEFGHJKLM'); pg.click('#login button'); pg.wait_for_timeout(2500)
        noter(tag + ' avant archivage : l’exercice est ouvrable', pg.locator('#cards article:not([data-retire])').count() >= 1 and pg.locator('#cards article[data-retire]').count() == 0,
              pg.locator('#cards').inner_text().replace('\n', ' ')[:90])

        etat['archive'] = True
        pg.reload(); pg.wait_for_timeout(1200)
        if pg.locator('#code').count() and pg.locator('#code').is_visible():
            pg.fill('#code', 'ABCDEFGHJKLM'); pg.click('#login button')
        pg.wait_for_timeout(2800)
        carte = pg.locator('#cards article[data-retire]')
        noter(tag + ' après archivage : carte « Exercice retiré » présente et visible', carte.count() == 1 and carte.is_visible(),
              pg.evaluate("() => { const c = document.querySelector('#cards article[data-retire]'); if (!c) return 'absente'; const r = c.getBoundingClientRect(); return {h: r.height, affichee: getComputedStyle(c).display, parent: c.parentElement.className}; }"))
        txt = carte.inner_text() if carte.count() else ''
        noter(tag + ' titre et version affichés', 'Essai archivage' in txt and 'Version 1' in txt, txt.replace('\n', ' ')[:110])
        noter(tag + ' note publiée et commentaire affichés', '15/20' in txt and 'Bon travail' in txt, txt.replace('\n', ' ')[:110])
        noter(tag + ' aucun bouton ni lien pour relancer l’exercice', carte.locator('button, a').count() == 0)
        noter(tag + ' aucun exercice ouvrable ne subsiste', pg.locator('#cards article:not([data-retire])').count() == 0)
        noter(tag + ' aucun corrigé affiché', 'corrig' not in txt.lower())
        pg.screenshot(path='/home/claude/tests-1612/portail-retire-%s.png' % w, full_page=True)

        etat['note_publiee'] = False
        pg.reload(); pg.wait_for_timeout(1200)
        if pg.locator('#code').count() and pg.locator('#code').is_visible():
            pg.fill('#code', 'ABCDEFGHJKLM'); pg.click('#login button')
        pg.wait_for_timeout(2800)
        carte = pg.locator('#cards article[data-retire]'); txt = carte.inner_text() if carte.count() else ''
        noter(tag + ' note non publiée : carte sans note ni commentaire',
              carte.count() == 1 and 'Aucune note publiée' in txt and '15/20' not in txt and 'Bon travail' not in txt, txt.replace('\n', ' ')[:110])
        noter(tag + ' aucune erreur JavaScript', not err, err[:2])
        pg.close()
    b.close()
srv.terminate(); print(f'{sum(R)}/{len(R)}')
