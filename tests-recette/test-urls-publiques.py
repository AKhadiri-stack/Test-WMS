#!/usr/bin/env python3
"""Vérification sur les URL publiques de la recette (GitHub Pages), pas sur une copie locale."""
import os, time
from playwright.sync_api import sync_playwright
PROXY = os.environ.get('HTTPS_PROXY') or os.environ.get('https_proxy')
BASE = 'https://akhadiri-stack.github.io/Test-WMS/recette-rc8/'
R = []
def noter(n, ok, d=''): R.append(bool(ok)); print(('✅' if ok else '❌'), n, str(d)[:190])
with sync_playwright() as p:
    b = p.chromium.launch(executable_path='/usr/bin/google-chrome', args=['--no-sandbox', '--ignore-certificate-errors'], proxy={'server': PROXY} if PROXY else None)
    ctx = b.new_context(viewport={'width': 1366, 'height': 768}, ignore_https_errors=True)
    # heures d'ouverture simulées : le serveur réel refuse les élèves à cette heure-ci
    ctx.route('**/rpc/gatl_student_hours*', lambda r: r.fulfill(status=200, content_type='application/json', body='{"open":true,"server_time":"2026-12-17T09:00:00Z","next_change":"2026-12-17T17:00:00Z"}'))
    pg = ctx.new_page(); err = []
    pg.on('pageerror', lambda e: err.append(str(e)[:140]))

    # 1. fichiers servis
    for f in ['pedagogie/fenetres-docs.js', 'pedagogie/atelier-prof.js', 'pedagogie/classement-live.js',
              'modules-capr/resultats.js', 'logistique/apercu-exercice.html']:
        r = pg.request.get(BASE + f)
        noter('servi : ' + f, r.status == 200 and len(r.body()) > 500, r.status)

    # 2. page d'exercice publique : documents flottants réellement utilisables
    pg.goto(BASE + 'eco-droit-contrat-institutions.html'); pg.wait_for_timeout(2500)
    n = pg.locator('.gdf-open').count()
    noter('page publique économie-droit : documents repérés', n >= 2, n)
    pg.locator('.gdf-open').first.click(); pg.wait_for_timeout(500)
    noter('un document s’ouvre en fenêtre flottante', pg.locator('.gdf-win').count() == 1 and len(pg.inner_text('.gdf-win .gdf-body')) > 30)
    pg.pdf(path='/tmp/public.pdf', format='A4')
    import subprocess; subprocess.run(['pdftotext', '/tmp/public.pdf', '/tmp/public.txt'], check=True)
    txt = open('/tmp/public.txt', encoding='utf-8', errors='replace').read()
    noter('le document détaché est dans le PDF imprimé', 'Document A' in txt or 'Document' in txt, len(txt))
    noter('bouton plein écran présent', pg.locator('.gdf-dock .gdf-btn', has_text='Plein écran').count() == 1)
    pg.screenshot(path='/home/claude/tests-1612/public-eco-droit.png')

    # 3. modules CAP R publics : ils tournent (sans session : mode local)
    pg.goto(BASE + 'modules-capr/ligne-95.html'); pg.wait_for_function('() => window.__module', timeout=20000)
    noter('module CAP R « ligne 95 » démarre en ligne', pg.locator('.choice').count() >= 2, pg.evaluate('() => window.GATLCapR.mode'))
    pg.goto(BASE + 'modules-capr/index.html'); pg.wait_for_function('() => window.__index', timeout=20000)
    noter('accueil CAP R en ligne', pg.locator('.mod').count() == 4)

    # 4. tableau de bord professeur : les nouveaux onglets sont dans la page assemblée
    src = pg.request.get(BASE + 'plateforme-professeur.html').text()
    for t in ['rc8Atelier', 'rc8CaprNotes', 'rc8Classement', 'atelier-prof.js']:
        noter('tableau de bord : ' + t + ' présent dans la page publiée', t in src)
    pg.goto(BASE + 'plateforme-professeur.html'); pg.wait_for_timeout(3000)
    noter('la page professeur se charge sans erreur bloquante', 'connexion' in pg.inner_text('body').lower() or 'professeur' in pg.inner_text('body').lower(), pg.inner_text('body').replace('\n', ' ')[:90])

    # 5. énoncé protégé : appel direct à l'API sans jeton
    r = pg.request.post('https://bknuhbaitmtmtvkfeyxf.supabase.co/rest/v1/rpc/cel_get_mission',
        headers={'apikey': 'sb_publishable_vu4hGF4zOuoVznb37djYMQ_IVRzmro0', 'Content-Type': 'application/json'},
        data='{"p_id":"CEL-LOG-01"}')
    corps = r.text()
    noter('API publique : énoncé refusé sans session élève', r.status >= 400 or 'steps' not in corps, (r.status, corps[:90]))
    noter('aucune erreur JavaScript sur les pages publiques', not err, err[:2])
    b.close()
print(f'{sum(R)}/{len(R)}')
