#!/usr/bin/env python3
"""17/12 · Rendu élève des énoncés CMD150 dans le catalogue de la recette (classe fictive 2GATL-DEV)."""
import http.server, socketserver, threading, functools
from playwright.sync_api import sync_playwright
RACINE='/home/claude/pub/recette-rc8'; JETON='RC8-TEST-NAVIGATEUR-1712'; R=[]
def noter(n, ok, d=''): R.append(bool(ok)); print(('✅' if ok else '❌'), n, str(d)[:190])
socketserver.TCPServer.allow_reuse_address=True
srv=socketserver.TCPServer(('127.0.0.1',8798), functools.partial(http.server.SimpleHTTPRequestHandler, directory=RACINE))
threading.Thread(target=srv.serve_forever, daemon=True).start()
BASE='http://127.0.0.1:8798/'
with sync_playwright() as p:
    b=p.chromium.launch(executable_path='/usr/bin/google-chrome', args=['--no-sandbox'])
    ctx=b.new_context(viewport={'width':1366,'height':768}); err=[]
    pg=ctx.new_page(); pg.on('pageerror', lambda e: err.append(str(e)[:150]))
    pg.goto(BASE+'activites-gatl.html'); pg.wait_for_timeout(1200)
    pg.evaluate("t => sessionStorage.setItem('gatl-portail-session', t)", JETON)
    for mid, attendu, libelle, repere in [('Ranger les ordinateurs','96','CMD150-05','Construire la palette'), ('expédier la commande','134','CMD150-06','Reliquat')]:
        pg.goto(BASE+'activites-gatl.html'); pg.wait_for_timeout(8000)
        ouvert = pg.evaluate("""id => { for (const c of document.querySelectorAll('#cards article.card')) {
              if (c.innerText.includes(id)) { const b=[...c.querySelectorAll('button')].find(x=>/Ouvrir|Reprendre|copie/.test(x.textContent));
                if (b) { b.click(); return true; } } } return false; }""", mid)
        noter(libelle + " · bouton « Ouvrir la mission » trouvé dans le catalogue", ouvert, mid)
        if not ouvert: continue
        pg.wait_for_timeout(7000)
        corps = pg.inner_text('body')
        # les documents sont dans des blocs dépliables : on les ouvre tous
        pg.evaluate("() => document.querySelectorAll('details').forEach(d => d.open = true)")
        pg.wait_for_timeout(800)
        corps = pg.inner_text('body')
        noter(libelle + " · aucune accolade de simulateur affichée à l’élève", '{{' not in corps, corps[corps.find('{{')-40:corps.find('{{')+60] if '{{' in corps else 'aucune')
        noter(libelle + " · valeur par défaut affichée (" + attendu + ")", attendu in corps, attendu)
        noter(libelle + " · énoncé, documents et questions affichés", repere.lower() in corps.lower(), repere)
    noter('Aucune erreur JavaScript', not err, err[:2])
    pg.screenshot(path='/home/claude/inventaire1712/rendu-cmd150-06.png')
    ctx.close(); b.close()
srv.shutdown(); print(f"{sum(R)}/{len(R)}")
