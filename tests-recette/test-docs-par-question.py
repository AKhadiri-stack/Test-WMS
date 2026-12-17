#!/usr/bin/env python3
"""17/12 · Les documents d'un exercice sont placés juste au-dessus des questions qui les utilisent."""
import http.server, socketserver, threading, functools, subprocess, os
from playwright.sync_api import sync_playwright
RACINE='/home/claude/pub/recette-rc8'; JETON='RC8-TEST-DOCS-1712'; R=[]
def noter(n, ok, d=''): R.append(bool(ok)); print(('✅' if ok else '❌'), n, str(d)[:220])
socketserver.TCPServer.allow_reuse_address=True
srv=socketserver.TCPServer(('127.0.0.1',8795), functools.partial(http.server.SimpleHTTPRequestHandler, directory=RACINE))
threading.Thread(target=srv.serve_forever, daemon=True).start()
BASE='http://127.0.0.1:8795/'

LIRE = """() => {
  const sheet = document.getElementById('sheet') || document.body;
  const blocs = [...sheet.querySelectorAll('.docsEtape')].map(b => ({
      titre: b.querySelector('.docsEtapeTitre')?.textContent || '',
      documents: [...b.querySelectorAll(':scope > details > summary')].map(s => s.textContent.trim().slice(0, 40)),
      rappels: [...b.querySelectorAll('.docsRappel')].map(s => s.textContent.trim().slice(0, 40)),
      etape: b.closest('section')?.querySelector('h2')?.textContent || b.previousElementSibling?.textContent || '' }));
  const haut = [...sheet.querySelectorAll('h2')].find(h => /Documents de travail|Autres documents/.test(h.textContent));
  return { blocs, haut: haut ? haut.textContent : null,
           totalDocs: sheet.querySelectorAll('.docs > details').length,
           boutonsFenetre: sheet.querySelectorAll('.gdf-btn, [data-gdf]').length };
}"""

def ouvrir(pg, titre):
    pg.goto(BASE + 'activites-gatl.html'); pg.wait_for_timeout(7000)
    ok = pg.evaluate("""t => { for (const c of document.querySelectorAll('#cards article.card')) {
        if (c.innerText.includes(t)) { const b = [...c.querySelectorAll('button')].find(x => /Ouvrir|Reprendre/.test(x.textContent));
          if (b) { b.click(); return true; } } } return false; }""", titre)
    pg.wait_for_timeout(6000)
    return ok

with sync_playwright() as p:
    b=p.chromium.launch(executable_path='/usr/bin/google-chrome', args=['--no-sandbox'])
    ctx=b.new_context(viewport={'width':1366,'height':900}, timezone_id='Europe/Paris'); err=[]
    ctx.clock.install(time='2026-12-18T09:30:00+01:00')   # heures de classe : la page élève n'est pas verrouillée
    pg=ctx.new_page(); pg.on('pageerror', lambda e: err.append(str(e)[:160]))
    pg.goto(BASE + 'activites-gatl.html'); pg.wait_for_timeout(1200)
    pg.evaluate("t => sessionStorage.setItem('gatl-portail-session', t)", JETON)

    # ---------- exercice dont les étapes déclarent leurs documents (CMD150-04)
    noter('Exercice « Réceptionner la livraison Ordivia » ouvert', ouvrir(pg, 'Réceptionner la livraison Ordivia'), '')
    pg.evaluate("() => { const b = document.querySelector('.docsEtape'); b && b.scrollIntoView({block:'center'}); }"); pg.wait_for_timeout(600)
    pg.screenshot(path='/home/claude/inventaire1712/docs-par-question.png')
    d = pg.evaluate(LIRE)
    noter('Un bloc de documents par partie, au-dessus des questions', len(d['blocs']) >= 3, [b['documents'] or b['rappels'] for b in d['blocs']])
    noter('Partie 1 : le bon de livraison est posé là', any('livraison' in x.lower() for x in (d['blocs'][0]['documents'] + d['blocs'][0]['rappels'])) if d['blocs'] else False, d['blocs'][0] if d['blocs'] else None)
    noter('Document réutilisé : rappel cliquable au lieu d’un doublon', any(b['rappels'] for b in d['blocs']), [b['rappels'] for b in d['blocs']])
    noter('Aucun gros bloc « Documents de travail » en haut', d['haut'] in (None, 'Autres documents de la mission'), d['haut'])
    noter('Tous les documents sont présents dans la page', d['totalDocs'] >= 3, d['totalDocs'])

    # ---------- exercice « banque » avec renvois DR1…DR4 (CEL-LOG-01)
    noter('Exercice « Le rack est plein » ouvert', ouvrir(pg, 'Le rack est plein'), '')
    d2 = pg.evaluate(LIRE)
    noter('Renvois DR reconnus : documents rapprochés des questions', len(d2['blocs']) >= 2, [b['documents'] + b['rappels'] for b in d2['blocs']])
    noter('AC1 reçoit bien le plan DR1', any('DR1' in x for b in d2['blocs'][:1] for x in b['documents'] + b['rappels']) if d2['blocs'] else False, d2['blocs'][0] if d2['blocs'] else None)
    noter('Les six documents restent accessibles', d2['totalDocs'] >= 6, d2['totalDocs'])
    # fenêtres flottantes toujours proposées
    pg.wait_for_timeout(1200)
    f = pg.evaluate("() => [...document.querySelectorAll('.docsEtape > details > summary')].filter(s => /Ouvrir à côté/.test(s.textContent)).length")
    noter('Bouton « Ouvrir à côté » toujours proposé sur les documents d’étape', f >= 1, f)
    # impression : les blocs de documents d'étape ne sont pas masqués par la feuille de style d'impression
    pg.emulate_media(media='print'); pg.wait_for_timeout(400)
    vis = pg.evaluate("""() => [...document.querySelectorAll('.docsEtape')].map(b => ({
            bloc: getComputedStyle(b).display, documents: [...b.querySelectorAll(':scope > details')].map(d => getComputedStyle(d).display) }))""")
    noter('Impression : les documents placés dans les étapes restent visibles',
          bool(vis) and all(v['bloc'] != 'none' and all(d != 'none' for d in v['documents']) for v in vis), vis)
    pg.emulate_media(media='screen')
    noter('Aucune erreur JavaScript', not err, err[:2])
    ctx.close(); b.close()
srv.shutdown(); print(f"{sum(R)}/{len(R)}")
