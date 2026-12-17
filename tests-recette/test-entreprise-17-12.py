#!/usr/bin/env python3
"""17/12 · Un élève ne se déplace que dans SON entreprise.
Un élève de Noroît Distribution ne doit pas pouvoir se rendre à Château d'Épluches Log, et inversement.
Le professeur en mode test garde les deux sites, pour pouvoir les vérifier."""
import sys, pathlib
sys.path.insert(0, str(pathlib.Path(__file__).resolve().parents[1] / 'rc8'))
import harnais as H
from playwright.sync_api import sync_playwright
R = []
def noter(n, ok, d=''): R.append(bool(ok)); print(('✅' if ok else '❌'), n, str(d)[:190])
BASE = 'http://127.0.0.1:8765/demo-chateau-3d/entrepot-v34-portail.html'
s = H.serveur()

def valider_avatar(pg):
    """L'éditeur d'avatar reste ouvert au premier lancement et fige l'élève : on le valide comme le ferait l'élève."""
    if pg.locator('#av-ok').count():
        try:
            pg.locator('#av-name').scroll_into_view_if_needed(timeout=3000)
            pg.fill('#av-name', 'Test', timeout=5000)
        except Exception:                    # éditeur encore en cours d'affichage : on saisit à la main
            pg.evaluate("() => { const n = document.getElementById('av-name'); if (n) { n.value = 'Test'; n.dispatchEvent(new Event('input', { bubbles: true })); } }")
        pg.evaluate("() => document.getElementById('av-ok')?.click()"); pg.wait_for_timeout(3000)

def attendre_hud(pg, secondes=45):
    """Le monde 3D met du temps à se charger sur ce poste : on attend le menu « Se rendre à… »."""
    for _ in range(secondes * 2):
        if pg.evaluate("() => !!document.getElementById('goto')"): return True
        pg.wait_for_timeout(500)
    return False

def destinations(pg):
    return pg.evaluate("""() => {
      const sel = document.getElementById('goto'); if (!sel) return null;
      const grp = sel.querySelector('optgroup');
      return { simples: [...sel.children].filter(n => n.tagName === 'OPTION' && n.value).map(o => o.value),
               groupe: grp ? grp.label : null,
               noroit: grp ? [...grp.children].map(o => o.value) : [] };
    }""")

with sync_playwright() as p:
    b = p.chromium.launch(executable_path='/usr/bin/google-chrome',
                          args=['--no-sandbox', '--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist'])
    # ---------- élève de Noroît Distribution ----------
    ctx = b.new_context(viewport={'width': 1280, 'height': 720}); err = []
    pg = ctx.new_page(); pg.on('pageerror', lambda e: err.append(str(e)[:150]))
    pg.goto(BASE + '?demo=1&entreprise=NOR#!monde3d.html?demo=1&entreprise=NOR'); attendre_hud(pg); pg.wait_for_timeout(3000); valider_avatar(pg)
    d = destinations(pg)
    noter('Noroît · aucune destination de Château d’Épluches dans le menu', d and d['simples'] == [], d)
    noter('Noroît · ses propres destinations sont proposées', d and len(d['noroit']) >= 3 and all(v.startswith('n-') for v in d['noroit']), d['noroit'][:4] if d else None)
    noter('Noroît · le menu ne parle plus de navette entre sites', d and d['groupe'] == 'Noroît Distribution', d['groupe'] if d else None)
    avant = pg.evaluate("() => window.__cel3d.player.g.position.x")
    refus = pg.evaluate("""() => { const sel = document.getElementById('goto');
      const o = document.createElement('option'); o.value = 'accueil'; sel.append(o);   // on force une destination de l'autre site
      sel.value = 'accueil'; sel.dispatchEvent(new Event('change'));
      return document.getElementById('walk-status').textContent; }""")
    pg.wait_for_timeout(600)
    apres = pg.evaluate("() => window.__cel3d.player.g.position.x")
    noter('Noroît · une destination de l’autre site est refusée avec un message', 'autre site' in (refus or ''), refus)
    noter('Noroît · le choix refusé ne déplace pas l’élève', abs(apres - avant) < 5, f'x {avant:.0f} → {apres:.0f}')
    pg.wait_for_timeout(9000)
    noter('Noroît · l’élève est bien ramené sur le site de son entreprise', pg.evaluate("() => window.__cel3d.player.g.position.x") > 300, pg.evaluate("() => window.__cel3d.player.g.position.x"))
    pg.evaluate("() => window.__cel3d.teleport('accueil')")        # on le force sur l'autre site
    pg.wait_for_timeout(6000)
    noter('Noroît · un passage par la route sur l’autre site est annulé', pg.evaluate("() => window.__cel3d.player.g.position.x") > 300,
          {'x': round(pg.evaluate("() => window.__cel3d.player.g.position.x")), 'message': pg.evaluate("() => document.getElementById('walk-status').textContent")})
    noter('Noroît · aucune erreur JavaScript', not err, err[:2])
    ctx.close()

    # ---------- élève de Château d'Épluches ----------
    ctx = b.new_context(viewport={'width': 1280, 'height': 720}); err2 = []
    pg = ctx.new_page(); pg.on('pageerror', lambda e: err2.append(str(e)[:150]))
    pg.goto(BASE + '?demo=1&entreprise=CEL#!monde3d.html?demo=1&entreprise=CEL'); attendre_hud(pg); pg.wait_for_timeout(3000); valider_avatar(pg)
    d = destinations(pg)
    noter('Château d’Épluches · aucune destination Noroît dans le menu', d and d['groupe'] is None and not d['noroit'], d)
    noter('Château d’Épluches · ses propres destinations sont proposées', d and len(d['simples']) >= 3, d['simples'][:4] if d else None)
    x0 = pg.evaluate("() => window.__cel3d.player.g.position.x")
    noter('Château d’Épluches · l’élève démarre bien sur son site', x0 < 300, x0)
    pg.evaluate("() => window.__cel3d.teleport('n-accueil')")      # on le force chez Noroît
    pg.wait_for_timeout(6000)
    noter('Château d’Épluches · un passage chez Noroît est annulé', pg.evaluate("() => window.__cel3d.player.g.position.x") < 300,
          {'x': round(pg.evaluate("() => window.__cel3d.player.g.position.x")), 'message': pg.evaluate("() => document.getElementById('walk-status').textContent")})
    noter('Château d’Épluches · aucune erreur JavaScript', not err2, err2[:2])
    ctx.close()

    # ---------- lien direct vers l'autre site ----------
    ctx = b.new_context(viewport={'width': 1280, 'height': 720})
    pg = ctx.new_page()
    pg.goto(BASE + '?demo=1&entreprise=CEL&goto=n-accueil#!monde3d.html?demo=1&entreprise=CEL&goto=n-accueil'); attendre_hud(pg); pg.wait_for_timeout(3000); valider_avatar(pg)
    x = pg.evaluate("() => window.__cel3d.player.g.position.x")
    noter('Lien direct vers l’autre site : sans effet pour l’élève', x < 300, f'x = {x:.0f}')
    ctx.close()

    # ---------- professeur en mode test : les deux sites ----------
    ctx = b.new_context(viewport={'width': 1280, 'height': 720})
    pg = ctx.new_page()
    pg.goto('http://127.0.0.1:8765/demo-chateau-3d/test-professeur.html')
    pg.evaluate("() => sessionStorage.setItem('cel:demo:teacher', '1')")
    pg.goto(BASE + '?demo=1&prof=1#!monde3d.html?demo=1&prof=1'); attendre_hud(pg); pg.wait_for_timeout(3000); valider_avatar(pg)
    d = destinations(pg)
    noter('Professeur · les deux entreprises restent accessibles', d and len(d['simples']) >= 3 and len(d['noroit']) >= 3, {'cel': len(d['simples']), 'nor': len(d['noroit'])} if d else None)
    pg.screenshot(path=str(H.ROOT / 'tests/3d/captures/entreprise-17-12.png'))
    ctx.close()
    b.close()
s.shutdown(); print(f"{sum(R)}/{len(R)}")
