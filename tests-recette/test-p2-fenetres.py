#!/usr/bin/env python3
"""P2 · Fenêtres flottantes : impression, blocage du collage, sauvegarde des réponses.
Ordinateur (1366x768) et largeur Chromebook (1280x720)."""
import subprocess, sys, time, json
from playwright.sync_api import sync_playwright
RACINE = '/home/claude/pub/recette-rc8'
srv = subprocess.Popen([sys.executable, '-m', 'http.server', '8802', '--bind', '127.0.0.1'], cwd=RACINE,
                       stdout=subprocess.DEVNULL, stderr=subprocess.DEVNULL); time.sleep(1)
U = 'http://127.0.0.1:8802/'
R = []
def noter(n, ok, d=''): R.append(bool(ok)); print(('✅' if ok else '❌'), n, str(d)[:190])
heures = lambda pg: pg.route('**/rpc/gatl_student_hours*', lambda r: r.fulfill(status=200, content_type='application/json', body='{"open":true,"server_time":"2026-12-17T09:00:00Z","next_change":"2026-12-17T17:00:00Z"}'))

def texte_pdf(chemin):
    subprocess.run(['pdftotext', '-layout', chemin, chemin + '.txt'], check=True)
    return open(chemin + '.txt', encoding='utf-8', errors='replace').read()

with sync_playwright() as p:
    b = p.chromium.launch(executable_path='/usr/bin/google-chrome', args=['--no-sandbox'])
    for w, h, nom in [(1366, 768, 'ordinateur'), (1280, 720, 'Chromebook')]:
        pg = b.new_page(viewport={'width': w, 'height': h}); err = []
        pg.on('pageerror', lambda e: err.append(str(e)[:140])); heures(pg)
        pg.goto(U + 'logistique/cel-log-01.html?apercu=1'); pg.wait_for_timeout(2000)
        tag = '[%s]' % nom
        n = pg.locator('.gdf-open').count()
        noter(tag + ' documents repérés sur un dossier élève', n >= 3, n)
        titre = pg.evaluate("() => document.querySelector('.gdf-open').parentElement.innerText.replace('🪟 Ouvrir à côté','').trim()")
        pg.locator('.gdf-open').first.click(); pg.wait_for_timeout(400)
        contenu = pg.inner_text('.gdf-win .gdf-body')[:60].strip()
        noter(tag + ' le document s’ouvre en fenêtre', pg.locator('.gdf-win').count() == 1 and len(contenu) > 15, titre)

        # --- impression : le document détaché doit revenir dans la page, donc dans le PDF
        chemin = '/tmp/p2-%s.pdf' % w
        pg.pdf(path=chemin, format='A4', print_background=True)
        txt = texte_pdf(chemin)
        noter(tag + ' le document détaché est présent dans le PDF imprimé', contenu.split('\n')[0][:25] in txt, contenu.split('\n')[0][:40])
        noter(tag + ' la fenêtre est rouverte après l’impression', pg.locator('.gdf-win').count() == 1)
        # même chose via l’événement beforeprint du navigateur
        pg.evaluate("() => dispatchEvent(new Event('beforeprint'))")
        dans_page = pg.evaluate("() => !!document.querySelector('.gdf-place') === false && document.querySelectorAll('.gdf-win').length === 0")
        noter(tag + ' beforeprint remet le document dans la page', dans_page)
        pg.evaluate("() => dispatchEvent(new Event('afterprint'))"); pg.wait_for_timeout(300)
        noter(tag + ' afterprint rouvre la fenêtre', pg.locator('.gdf-win').count() == 1)
        pg.locator('.gdf-win [data-a=x]').click(); pg.wait_for_timeout(200)

        # --- zone détachée contenant un champ de réponse
        champ = pg.locator('#sheet textarea, #sheet input[type=text], #sheet input:not([type])').first
        champ.scroll_into_view_if_needed(); champ.fill('reponse avant detachement')
        pg.wait_for_timeout(300)
        pg.locator('.gdf-dock .gdf-btn', has_text='Détacher').click()
        boite = champ.bounding_box()
        pg.mouse.click(boite['x'] + 10, boite['y'] + 8)
        pg.wait_for_timeout(400)
        dedans = pg.evaluate("() => { const f = document.querySelector('.gdf-win textarea, .gdf-win input'); return f ? f.value : null; }")
        noter(tag + ' la zone avec champs se détache et garde la saisie', dedans == 'reponse avant detachement', dedans)
        noter(tag + ' un avertissement explique que les réponses restent enregistrées', pg.locator('.gdf-note-champs').count() == 1)

        # collage bloqué dans le champ détaché
        bloque = pg.evaluate("""() => {
          const f = document.querySelector('.gdf-win textarea, .gdf-win input'); if (!f) return 'aucun champ';
          f.focus(); const dt = new DataTransfer(); dt.setData('text/plain', 'TEXTE COLLE');
          const ev = new ClipboardEvent('paste', { clipboardData: dt, bubbles: true, cancelable: true });
          const avant = f.value; const ok = f.dispatchEvent(ev);
          return { empeche: !ok || ev.defaultPrevented, valeur: f.value, inchange: f.value === avant };
        }""")
        noter(tag + ' collage toujours bloqué dans la fenêtre flottante', bloque and bloque.get('empeche') and bloque.get('inchange'), bloque)

        # saisie dans la fenêtre : la réponse est bien enregistrée côté page
        pg.evaluate("""() => { const f = document.querySelector('.gdf-win textarea, .gdf-win input'); f.focus(); }""")
        pg.keyboard.type(' suite')
        pg.wait_for_timeout(500)
        etat = pg.evaluate("""() => { const f = document.querySelector('.gdf-win textarea, .gdf-win input'); return { valeur: f.value, mode: document.getElementById('saveStatus')?.textContent }; }""")
        # en aperçu professeur la page n'enregistre rien par construction (« Mode démo ») :
        # la sauvegarde réelle depuis une fenêtre détachée est vérifiée par test-p2-sauvegarde.py
        noter(tag + ' la saisie dans la fenêtre est bien prise en compte', 'suite' in (etat.get('valeur') or ''), etat.get('mode'))
        pg.screenshot(path='/home/claude/tests-1612/p2-champ-detache-%s.png' % w)

        # déplacement, réduction, fermeture
        tete = pg.locator('.gdf-win .gdf-head'); bt = tete.bounding_box(); avant = pg.locator('.gdf-win').bounding_box()
        pg.mouse.move(bt['x'] + 50, bt['y'] + 10); pg.mouse.down(); pg.mouse.move(bt['x'] - 180, bt['y'] + 90, steps=6); pg.mouse.up()
        apres = pg.locator('.gdf-win').bounding_box()
        noter(tag + ' fenêtre déplaçable', abs(apres['x'] - avant['x']) > 100, '%.0f → %.0f' % (avant['x'], apres['x']))
        pg.locator('.gdf-win [data-a=min]').click(); pg.wait_for_timeout(200)
        noter(tag + ' fenêtre réductible', pg.locator('.gdf-win.gdf-min').count() == 1)
        pg.locator('.gdf-win [data-a=min]').click()
        pg.locator('.gdf-win [data-a=x]').click(); pg.wait_for_timeout(300)
        valeur = pg.evaluate("""() => { const f = document.querySelector('#sheet textarea, #sheet input[type=text], #sheet input:not([type])'); return f ? f.value : null; }""")
        noter(tag + ' à la fermeture, le champ revient dans la page avec sa réponse', valeur and 'suite' in valeur, valeur)
        noter(tag + ' aucune erreur JavaScript', not err, err[:2])
        pg.close()
    b.close()
srv.terminate(); print(f'{sum(R)}/{len(R)}')
