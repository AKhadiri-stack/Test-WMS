#!/usr/bin/env python3
"""17/12 · Entraînement « Manutention au quai → Charger un camion » :
scan, insertion des fourches sans incident, prise automatique, prise manuelle avec R, mauvais alignement,
et accueil « Jour de stage » qui ne reste pas au-dessus d'un entraînement lancé."""
import sys, pathlib
sys.path.insert(0, str(pathlib.Path(__file__).resolve().parents[1] / 'rc8'))
import harnais as H
from playwright.sync_api import sync_playwright
R = []
def noter(n, ok, d=''): R.append(bool(ok)); print(('✅' if ok else '❌'), n, str(d)[:200])
BASE = 'http://127.0.0.1:8765/demo-chateau-3d/entrepot-v34-portail.html'
s = H.serveur()

PREP = """() => {
  window.__incidents = [];
  addEventListener('cel:incident', e => window.__incidents.push(e.detail && (e.detail.label || e.detail.kind)));
  const t = document.getElementById('game-toast');
  window.__toasts = [];
  new MutationObserver(() => { const el = document.getElementById('game-toast'); if (el && el.textContent) window.__toasts.push(el.textContent); })
    .observe(document.body, { childList: true, subtree: true, characterData: true });
}"""

def demarrer(pg, dock='load'):
    pg.evaluate("d => window.__cel3d.game.start('ENGIN-1', { dockMode: d })", dock)
    pg.wait_for_timeout(2500)

def cible(pg):
    """Palette au sol la plus proche de l'engin, avec sa pose d'approche alignée."""
    return pg.evaluate("""() => {
      const b = window.__cel3d.game.banc, v = b.veh(), ps = b.palettes().filter(p => !p.carried && !p.onRack);
      ps.sort((a, c) => Math.hypot(a.x - v.x, a.z - v.z) - Math.hypot(c.x - v.x, c.z - v.z));
      return { p: ps[0], veh: v };
    }""")

with sync_playwright() as p:
    b = p.chromium.launch(executable_path='/usr/bin/google-chrome',
                          args=['--no-sandbox', '--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist'])
    ctx = b.new_context(viewport={'width': 1366, 'height': 768}); err = []
    pg = ctx.new_page(); pg.on('pageerror', lambda e: err.append(str(e)[:160]))
    pg.goto('http://127.0.0.1:8765/demo-chateau-3d/test-professeur.html')
    pg.evaluate("() => sessionStorage.setItem('cel:demo:teacher', '1')")
    pg.goto(BASE + '?demo=1&prof=1#!monde3d.html?demo=1&prof=1'); pg.wait_for_timeout(30000)
    pg.evaluate(PREP)

    # ---------- 1. accueil « Jour de stage » : il ne doit pas rester au-dessus de l'entraînement
    pose = pg.evaluate("""() => { if (document.getElementById('st-day')) return 'déjà affiché';
        const el = document.createElement('div'); el.id = 'st-day'; el.innerHTML = '<div class=\\"big\\">Jour 1 de stage</div>';
        document.body.append(el); return 'simulé'; }""")
    demarrer(pg)
    etat = pg.evaluate("() => ({ accueil: !!document.getElementById('st-day'), actif: window.__cel3d.game.active, quai: window.__cel3d.game.banc.quai() })")
    noter('Accueil « Jour de stage » refermé par le lancement de l’entraînement', not etat['accueil'], {**etat, 'origine': pose})
    noter('Entraînement « Charger un camion » lancé', etat['actif'] and etat['quai'] == 'load', etat)

    # ---------- 2. scan de la palette
    c = cible(pg)
    pg.evaluate("""([p]) => window.__cel3d.game.banc.placer(p.x, p.z - 2.9, 0, p.y + 0.035)""", [c['p']])
    pg.wait_for_timeout(400)
    pg.evaluate("() => document.getElementById('g-scan')?.click()")
    pg.wait_for_timeout(800)
    m = pg.evaluate("() => ({ mesures: window.__cel3d.game.banc.mesures(), etape: window.__cel3d.game.banc.etape(), scan: document.querySelector('#game .scan')?.textContent || '' })")
    noter('Scan : la palette est lue et affichée', bool(m['mesures'].get('scanned_pallet')) and 'SSCC' in m['scan'], m['scan'][:60].replace('\n', ' '))

    # ---------- 3. insertion des fourches, alignement correct
    pg.evaluate("() => { window.__incidents = []; }")
    pg.evaluate("""([p]) => window.__cel3d.game.banc.placer(p.x, p.z - 2.9, 0, p.y + 0.035)""", [c['p']])
    pg.wait_for_timeout(300)
    pg.keyboard.down('z')
    profondeur = 0
    for _ in range(60):
        pg.wait_for_timeout(100)
        e = pg.evaluate("() => window.__cel3d.game.banc.engagement()")
        if e and e['depth'] >= 0.56: profondeur = e['depth']; break
    pg.keyboard.up('z')
    pg.keyboard.down(' '); pg.wait_for_timeout(500); pg.keyboard.up(' ')
    inc = pg.evaluate("() => window.__incidents.slice()")
    noter('Insertion valide : fourches engagées dans les ouvertures', profondeur >= 0.56, f'profondeur {profondeur:.2f} m')
    noter('Insertion valide : aucun « Contact avec : palette »', not any('palette' in str(i) for i in inc), inc)
    noter('Insertion valide : aucun incident facturé 25 €', not inc, inc)

    # ---------- 4. prise automatique
    dispo = False
    for _ in range(20):                      # on attend l'arrêt complet, comme le ferait l'élève
        pg.wait_for_timeout(200)
        dispo = pg.evaluate("() => window.__cel3d.game.banc.priseAuto()")
        if dispo: break
    aff = pg.evaluate("""() => { const a = document.getElementById('g-align');
        return { texte: a?.textContent || '', classe: a?.className || '', barre: document.body.innerText.includes('Prise automatique disponible') }; }""")
    pg.screenshot(path=str(H.ROOT / 'tests/3d/captures/quai-prise-auto-17-12.png'))
    noter('Prise automatique annoncée à l’écran (barre de guidage et fiche)', dispo and aff['barre'] and 'automatique' in aff['texte'] and aff['classe'] == 'auto', aff)
    pris = None
    for _ in range(30):
        pg.wait_for_timeout(300)
        pris = pg.evaluate("() => window.__cel3d.game.banc.veh().carried")
        if pris: break
    noter('Prise automatique : la palette est chargée sans toucher aux commandes', bool(pris), pris)
    noter('Prise automatique : toujours aucun incident', not pg.evaluate("() => window.__incidents.length"), pg.evaluate("() => window.__incidents.slice()"))

    # ---------- 5. prise manuelle avec R (nouvel essai, R appuyé avant le délai automatique)
    demarrer(pg)
    pg.evaluate("() => { window.__incidents = []; }")
    c2 = cible(pg)
    pg.evaluate("""([p]) => window.__cel3d.game.banc.placer(p.x, p.z - 2.1, 0, p.y + 0.035)""", [c2['p']])
    pg.wait_for_timeout(300)
    e = pg.evaluate("() => window.__cel3d.game.banc.engagement()")
    pg.keyboard.down('r'); pg.wait_for_timeout(1200); pg.keyboard.up('r')
    pris2 = pg.evaluate("() => window.__cel3d.game.banc.veh().carried")
    noter('Prise manuelle : R lève la palette comme avant', bool(pris2), {'engagement': e, 'palette': pris2})

    # ---------- 6. mauvais alignement : refus clair, sans incident facturé
    demarrer(pg)
    pg.evaluate("() => { window.__incidents = []; window.__toasts = []; }")
    c3 = cible(pg)
    pg.evaluate("""([p]) => window.__cel3d.game.banc.placer(p.x + 0.78, p.z - 2.9, 0, p.y + 0.035)""", [c3['p']])
    pg.wait_for_timeout(300)
    pg.keyboard.down('z'); pg.wait_for_timeout(5000); pg.keyboard.up('z')
    pg.wait_for_timeout(600)
    r = pg.evaluate("""() => ({ engagement: window.__cel3d.game.banc.engagement(), auto: window.__cel3d.game.banc.priseAuto(),
                                 carried: window.__cel3d.game.banc.veh().carried, incidents: window.__incidents.slice(),
                                 toasts: window.__toasts.slice(-4), align: document.getElementById('g-align')?.textContent || '' })""")
    noter('Mauvais alignement : pas d’engagement annoncé', not r['engagement'], r['engagement'])
    noter('Mauvais alignement : pas de prise automatique', not r['auto'] and not r['carried'], {'auto': r['auto'], 'palette': r['carried']})
    noter('Mauvais alignement : aucun incident facturé', not r['incidents'], r['incidents'])
    noter('Mauvais alignement : conseil affiché à l’élève', any('ouvertures' in t for t in r['toasts']) or 'décalage' in r['align'] or 'viser' in r['align'], (r['toasts'][-1:], r['align'][:90]))
    noter('Aucune erreur JavaScript', not err, err[:2])
    pg.screenshot(path=str(H.ROOT / 'tests/3d/captures/quai-17-12.png'))
    ctx.close(); b.close()
s.shutdown(); print(f"{sum(R)}/{len(R)}")
