#!/usr/bin/env python3
"""17/12 · Entraînement « Conduite du chariot » : l'élève doit savoir dans quelle case se garer."""
import sys, pathlib
sys.path.insert(0, str(pathlib.Path(__file__).resolve().parents[1] / 'rc8'))
import harnais as H
from playwright.sync_api import sync_playwright
R = []
def noter(n, ok, d=''): R.append(bool(ok)); print(('✅' if ok else '❌'), n, str(d)[:200])
s = H.serveur()
with sync_playwright() as p:
    b = p.chromium.launch(executable_path='/usr/bin/google-chrome',
                          args=['--no-sandbox', '--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist'])
    ctx = b.new_context(viewport={'width': 1366, 'height': 768}); err = []
    pg = ctx.new_page(); pg.on('pageerror', lambda e: err.append(str(e)[:160]))
    pg.goto('http://127.0.0.1:8765/demo-chateau-3d/test-professeur.html')
    pg.evaluate("() => sessionStorage.setItem('cel:demo:teacher', '1')")
    pg.goto('http://127.0.0.1:8765/demo-chateau-3d/entrepot-v34-portail.html?demo=1&prof=1#!monde3d.html?demo=1&prof=1')
    pg.wait_for_timeout(30000)
    pg.evaluate("() => { window.__toasts = []; new MutationObserver(() => { const el = document.getElementById('game-toast'); if (el && el.textContent) window.__toasts.push(el.textContent); }).observe(document.body, { childList: true, subtree: true, characterData: true }); }")
    pg.evaluate("() => window.__cel3d.game.start('CONDUITE-1')"); pg.wait_for_timeout(3000)

    etat = pg.evaluate("""() => ({ panneau: document.getElementById('game')?.innerText || '',
                                   align: document.getElementById('g-align')?.textContent || '',
                                   etape: window.__cel3d.game.banc.etape() })""")
    case = 'P1' if 'P1' in etat['panneau'] else 'P2' if 'P2' in etat['panneau'] else '?'
    noter('Panneau : la case de stationnement est nommée', 'Case de stationnement' in etat['panneau'] and case != '?', case)
    noter('Aide permanente à l’écran : la case à viser est rappelée', case in etat['align'] and 'orange' in etat['align'], etat['align'])

    # ---- on rejoint la dernière porte (repère local → monde), puis marche arrière jusqu'au repère
    pg.evaluate("""() => { const b = window.__cel3d.game.banc, v = b.veh();
        window.__offset = { x: v.x - 28, z: v.z - 3 };           // le parcours démarre à la position locale (28, 3)
        b.placer(window.__offset.x - 19, window.__offset.z + 5, -Math.PI / 2, 0); }""")
    pg.wait_for_timeout(1500)
    pg.evaluate("() => { window.__toasts = []; }")
    pg.keyboard.down('s'); pg.wait_for_timeout(32000); pg.keyboard.up('s')   # 3 m de recul minimum, horloge ralentie en test
    for _ in range(40):                      # l'horloge de simulation tourne au ralenti dans ce navigateur de test
        pg.wait_for_timeout(1000)
        if pg.evaluate("() => window.__cel3d.game.banc.etape()") == 'parking': break
    pg.wait_for_timeout(3500)                # laisse paraître le message d'annonce de la case
    fin = pg.evaluate("""() => ({ etape: window.__cel3d.game.banc.etape(), align: document.getElementById('g-align')?.textContent || '',
                                   classe: document.getElementById('g-align')?.className || '', toasts: window.__toasts.slice(-6) })""")
    if fin['etape'] == 'parking':
        noter('Étape stationnement : la case est annoncée par un message', any(case in t and 'gare' in t.lower() for t in fin['toasts']), fin['toasts'][-2:])
        noter('Étape stationnement : l’aide indique la case et la distance', case in fin['align'] and ('m.' in fin['align'] or 'cadre' in fin['align']), fin['align'])
        noter('Étape stationnement : l’aide est mise en évidence', fin['classe'] == 'auto', fin['classe'])
    else:
        noter('Étape stationnement atteinte par la marche arrière', False, fin['etape'])
    noter('Aucune erreur JavaScript', not err, err[:2])
    pg.screenshot(path=str(H.ROOT / 'tests/3d/captures/conduite-case-17-12.png'))
    ctx.close(); b.close()
s.shutdown(); print(f"{sum(R)}/{len(R)}")
