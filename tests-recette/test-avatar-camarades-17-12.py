#!/usr/bin/env python3
"""17/12 · Le conducteur d'un engin est l'avatar de l'élève, et les camarades se déplacent sans à-coups."""
import sys, pathlib, json, statistics
sys.path.insert(0, str(pathlib.Path(__file__).resolve().parents[1] / 'rc8'))
import harnais as H
from playwright.sync_api import sync_playwright
R = []
def noter(n, ok, d=''): R.append(bool(ok)); print(('✅' if ok else '❌'), n, str(d)[:200])
JETON = 'RC8-TEST-3D-1712'
ELEVE = 'ffdf7776-0d16-4fd9-a702-e2e0e8e44f43'
BASE = 'http://127.0.0.1:8765/demo-chateau-3d/entrepot-v34-portail.html'
s = H.serveur()
etat = {'n': 0, 'base': None}

with sync_playwright() as p:
    b = p.chromium.launch(executable_path='/usr/bin/google-chrome',
                          args=['--no-sandbox', '--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist'])
    ctx = b.new_context(viewport={'width': 1366, 'height': 768}); err = []
    pg = ctx.new_page(); pg.on('pageerror', lambda e: err.append(str(e)[:160]))

    def repondre(route):
        etat['n'] += 1
        bx, bz = etat['base'] or (0, 0)
        corps = {'self': {'peer_id': 'test-local', 'company': 'CEL', 'revision': None},
                 'cursor': etat['n'],
                 'players': [{'id': 'CAMARADE-TEST', 'name': 'Camarade test', 'co': 'CEL',
                              'av': {'skin': '#c68e62', 'hair': '#1d1310', 'outfit': 'polo', 'color': '#2e4a6b'},
                              'xp': 180, 'n': 3,
                              'pose': {'x': bx + 3 + 2.4 * etat['n'], 'z': bz + 2, 'ry': 1.57, 'sp': 1.4}}],
                 'orders': [], 'events': []}
        route.fulfill(status=200, content_type='application/json', body=json.dumps(corps))

    pg.goto(BASE)                      # on pose la session élève fictive et un avatar reconnaissable
    pg.evaluate("""([t, c]) => { sessionStorage.setItem('cel:student:chateau-3d', t);
        localStorage.setItem('cel:avatar:v1:' + c, JSON.stringify({ name: 'Alpha Test', sex: 'f', height: 1.04, build: 1,
          skin: '#8a5634', hair: '#b5401f', hairStyle: 'long', beard: '', glasses: false, outfit: 'polo',
          top: '#7d3c98', pants: '#2b3a52', shoesColor: '#3a2a1e' })); }""", [JETON, ELEVE])
    pg.goto(BASE + '#!monde3d.html'); pg.wait_for_timeout(32000)
    av = pg.evaluate("c => { try { return JSON.parse(localStorage.getItem('cel:avatar:v1:' + c) || 'null'); } catch { return null; } }", ELEVE)
    noter('Avatar de l’élève enregistré', bool(av and av.get('skin')), av and {k: av[k] for k in ('skin', 'hair', 'outfit') if k in av})

    # ---------- l'élève peut refaire son avatar quand il veut, depuis le menu
    pg.evaluate("() => document.querySelector('.ui-menu')?.click()"); pg.wait_for_timeout(700)
    trouve = pg.evaluate("() => [...document.querySelectorAll('#ui-tiroir button')].find(b => /avatar/i.test(b.textContent))?.textContent || null")
    noter('Menu : entrée « créer ou modifier mon avatar »', bool(trouve), trouve)
    pg.evaluate("() => [...document.querySelectorAll('#ui-tiroir button')].find(b => /avatar/i.test(b.textContent))?.click()")
    pg.wait_for_timeout(1500)
    ouvert = pg.evaluate("() => !!document.getElementById('avatar-ed')")
    noter('L’éditeur d’avatar s’ouvre depuis le menu', ouvert, ouvert)
    pg.evaluate("() => document.getElementById('av-ok')?.click()"); pg.wait_for_timeout(1200)
    pg.evaluate("() => document.querySelector('#ui-tiroir') && (document.querySelector('#ui-tiroir').hidden = true)")

    # ---------- le conducteur de l'engin porte cet avatar
    pg.evaluate("() => window.__cel3d.game.start('ENGIN-1', { dockMode: 'load' })"); pg.wait_for_timeout(3500)
    couleurs = pg.evaluate("() => window.__cel3d.game.banc.conducteur()")
    noter('Un conducteur est bien présent sur l’engin', bool(couleurs), couleurs and len(couleurs))
    noter('Le conducteur a la peau de l’avatar de l’élève', bool(av and couleurs and av['skin'].lower() in [c.lower() for c in couleurs]), {'avatar': av and av['skin'], 'engin': couleurs})
    noter('Le conducteur a les cheveux de l’avatar de l’élève', bool(av and couleurs and av['hair'].lower() in [c.lower() for c in couleurs]), {'avatar': av and av['hair'], 'engin': couleurs})
    pg.screenshot(path=str(H.ROOT / 'tests/3d/captures/conducteur-avatar-17-12.png'))
    pg.evaluate("() => document.getElementById('g-stop')?.click()"); pg.wait_for_timeout(2000)   # on quitte l'entraînement
    pg.evaluate("() => { const d = document.querySelector('dialog[open], .st-card'); d?.querySelector('button')?.click(); }"); pg.wait_for_timeout(1500)

    # ---------- déplacement d'un camarade
    etat['base'] = pg.evaluate("() => [window.__cel3d.player.g.position.x, window.__cel3d.player.g.position.z]")
    pg.route('**/rest/v1/rpc/cel_sim_sync_v28', repondre)
    pg.wait_for_timeout(6000)
    presence = pg.evaluate("() => [...document.querySelectorAll('.npc-label')].some(t => t.textContent.includes('Camarade test'))")
    noter('Le camarade fictif apparaît dans la scène', presence, presence)
    releves, horodatage = [], []
    import time
    for _ in range(60):
        pg.wait_for_timeout(120)
        p0 = pg.evaluate("() => window.__cel3d.multi.positionsCamarades()[0] || null")
        if p0: releves.append((p0['x'], p0['z'])); horodatage.append(time.time())
    vitesses = []
    for i in range(1, len(releves)):
        d = ((releves[i][0] - releves[i-1][0]) ** 2 + (releves[i][1] - releves[i-1][1]) ** 2) ** 0.5
        dt = max(horodatage[i] - horodatage[i-1], 0.001)
        vitesses.append(d / dt)
    noter('Le camarade est suivi dans la scène', len(releves) > 20, f'{len(releves)} relevés')
    if vitesses:
        enMarche = [v for v in vitesses if v > 0.05]
        noter('Déplacement à allure humaine : jamais de bond', max(vitesses) <= 3.2, f'vitesse maxi {max(vitesses):.2f} m/s')
        noter('Déplacement continu : pas de pause puis sprint', len(enMarche) >= 0.5 * len(vitesses),
              f'{len(enMarche)}/{len(vitesses)} intervalles en mouvement · moyenne {sum(enMarche)/max(1,len(enMarche)):.2f} m/s')
    # ---------- rappel spontané du classement
    r = pg.evaluate("""() => { const w = document.getElementById('walk-status'); if (w) w.textContent = '';
        const ok = window.__cel3d.multi?.rappelClassement?.();
        return { lance: ok, message: document.getElementById('walk-status')?.textContent || '' }; }""")
    noter('Classement spontané : message affiché avec la place de l’élève',
          r['lance'] is True and 'Classement du moment' in r['message'], {'retour': r['lance'], 'message': r['message'][:140]})
    noter('Classement spontané : le camarade est nommé', 'Camarade test' in r['message'], r['message'][:150])
    noter('Aucune erreur JavaScript', not err, err[:2])
    ctx.close(); b.close()
s.shutdown(); print(f"{sum(R)}/{len(R)}")
