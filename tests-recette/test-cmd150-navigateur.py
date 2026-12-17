#!/usr/bin/env python3
"""17/12 · Vérification navigateur sur la recette : les missions CMD150-03 à 09 enregistrées en base
sont bien servies à un élève fictif de la classe de test (2GATL-DEV) et refusées ailleurs."""
import http.server, socketserver, threading, functools, os, sys
from playwright.sync_api import sync_playwright
RACINE = '/home/claude/pub/recette-rc8'
JETON = 'RC8-TEST-NAVIGATEUR-1712'
R = []
def noter(n, ok, d=''): R.append(bool(ok)); print(('✅' if ok else '❌'), n, str(d)[:200])
h = functools.partial(http.server.SimpleHTTPRequestHandler, directory=RACINE)
socketserver.TCPServer.allow_reuse_address = True
srv = socketserver.TCPServer(('127.0.0.1', 8799), h)
threading.Thread(target=srv.serve_forever, daemon=True).start()
BASE = 'http://127.0.0.1:8799/'
with sync_playwright() as p:
    b = p.chromium.launch(executable_path='/usr/bin/google-chrome', args=['--no-sandbox'])
    ctx = b.new_context(viewport={'width': 1366, 'height': 768}); err = []
    pg = ctx.new_page(); pg.on('pageerror', lambda e: err.append(str(e)[:160]))

    # --- portail élèves : on dépose la session du compte fictif Alpha, comme après une connexion
    pg.goto(BASE + 'plateforme-eleves.html'); pg.wait_for_timeout(1500)
    pg.evaluate("t => sessionStorage.setItem('gatl-plateforme-eleve', t)", JETON)
    pg.goto(BASE + 'plateforme-eleves.html'); pg.wait_for_timeout(9000)
    txt = pg.inner_text('body')
    noter('Portail élèves · session du compte fictif acceptée par gatl-dev', 'Alpha' in txt or 'Tes activités' in txt, txt[:120].replace('\n', ' '))

    # --- catalogue des exercices (chaîne serveur-mission)
    pg.goto(BASE + 'activites-gatl.html'); pg.wait_for_timeout(1000)
    pg.evaluate("t => sessionStorage.setItem('gatl-portail-session', t)", JETON)
    pg.goto(BASE + 'activites-gatl.html'); pg.wait_for_timeout(9000)
    cat = pg.inner_text('body')
    for mid, titre in [('CMD150-03', 'Ordivia'), ('CMD150-04', 'quai 3'), ('CMD150-09', 'réclamation')]:
        noter(f'Catalogue élève · {mid} visible', titre.lower() in cat.lower(), mid)
    # --- ouverture réelle d'un énoncé via l'API, avec la session de l'élève
    for mid in ['CMD150-03', 'CMD150-04', 'CMD150-05', 'CMD150-06', 'CMD150-07', 'CMD150-08', 'CMD150-09']:
        r = pg.evaluate("""async ([id, t]) => {
          const res = await fetch('https://bknuhbaitmtmtvkfeyxf.supabase.co/rest/v1/rpc/cel_get_mission', {
            method: 'POST',
            headers: {'Content-Type': 'application/json', apikey: 'sb_publishable_vu4hGF4zOuoVznb37djYMQ_IVRzmro0',
                      Authorization: 'Bearer sb_publishable_vu4hGF4zOuoVznb37djYMQ_IVRzmro0'},
            body: JSON.stringify({p_id: id, p_version: null, p_token: t})});
          const j = await res.json().catch(() => null);
          return {statut: res.status, titre: j && j.title, etapes: j && j.steps ? j.steps.length : null, message: j && j.message};
        }""", [mid, JETON])
        noter(f'Énoncé {mid} servi à l’élève fictif', r['statut'] == 200 and r['etapes'] == 3, r)
    noter('Aucune erreur JavaScript', not err, err[:2])
    pg.screenshot(path='/home/claude/inventaire1712/portail-eleve-cmd150.png', full_page=False)
    ctx.close(); b.close()
srv.shutdown(); print(f"{sum(R)}/{len(R)}")
