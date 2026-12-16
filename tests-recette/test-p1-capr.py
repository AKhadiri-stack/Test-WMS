#!/usr/bin/env python3
"""P1 · Résultats CAP R côté serveur : deux comptes fictifs successifs dans le même navigateur.
Les réponses du serveur sont simulées (gatl-dev n'accepte les connexions élèves qu'en heures de cours),
mais TOUT le code de la page est réellement exécuté : resultats.js, les 4 modules, l'accueil CAP R."""
import subprocess, sys, time, json, uuid
from playwright.sync_api import sync_playwright
RACINE = '/home/claude/pub/recette-rc8'
srv = subprocess.Popen([sys.executable, '-m', 'http.server', '8801', '--bind', '127.0.0.1'], cwd=RACINE,
                       stdout=subprocess.DEVNULL, stderr=subprocess.DEVNULL); time.sleep(1)
U = 'http://127.0.0.1:8801/'
R = []
def noter(n, ok, d=''): R.append(bool(ok)); print(('✅' if ok else '❌'), n, str(d)[:190])

class Serveur:
    """Petit faux Supabase : garde l'état par élève, comme gatl_platform.capr_runs."""
    def __init__(self):
        self.eleves = {'TOK-ECHO': {'id': 'eleve-echo', 'nom': 'Echo Test', 'classe': 'CAP-DEV'},
                       'TOK-FOX':  {'id': 'eleve-fox',  'nom': 'Foxtrot Test', 'classe': 'CAP-DEV'}}
        self.runs = {}      # run_id -> dict
        self.notes = {}     # (eleve, module) -> [notes]
        self.appels = []
    def route(self, route):
        req = route.request
        nom = req.url.rsplit('/', 1)[-1].split('?')[0]
        a = json.loads(req.post_data or '{}')
        self.appels.append((nom, a))
        tok = a.get('p_token')
        if nom == 'gatl_student_hours' or nom.startswith('gatl_student_hours'):
            return route.fulfill(status=200, content_type='application/json', body='{"open":true,"server_time":"2026-12-17T09:00:00Z","next_change":"2026-12-17T17:00:00Z"}')
        e = self.eleves.get(tok)
        if nom == 'capr_mine':
            if not e: return route.fulfill(status=400, content_type='application/json', body='{"message":"SESSION_INVALIDE"}')
            mods = {}
            for (eid, m), l in self.notes.items():
                if eid == e['id'] and l: mods[m] = {'note': max(l), 'max': 20, 'tentatives': len(l), 'derniere': '2026-12-17T10:00:00Z', 'serie': 1}
            return route.fulfill(status=200, content_type='application/json', body=json.dumps({'eleve': {'id': e['id'], 'nom': e['nom']}, 'classe': e['classe'], 'modules': mods}))
        if nom == 'capr_open':
            if not e: return route.fulfill(status=400, content_type='application/json', body='{"message":"SESSION_INVALIDE"}')
            cle = (e['id'], a['p_module'])
            ouvert = [r for r in self.runs.values() if r['eleve'] == e['id'] and r['module'] == a['p_module'] and r['statut'] == 'en_cours']
            if ouvert: r0 = ouvert[-1]
            else:
                r0 = {'id': str(uuid.uuid4()), 'eleve': e['id'], 'module': a['p_module'], 'statut': 'en_cours',
                      'tentative': len([r for r in self.runs.values() if r['eleve'] == e['id'] and r['module'] == a['p_module']]) + 1,
                      'etat': {}, 'serie': None}
                self.runs[r0['id']] = r0
            return route.fulfill(status=200, content_type='application/json', body=json.dumps({'run': r0['id'], 'tentative': r0['tentative'], 'serie': r0['serie'], 'etat': r0['etat'], 'statut': r0['statut'], 'eleve': {'id': e['id'], 'nom': e['nom']}, 'classe': e['classe'], 'remises': [{'tentative': i+1, 'note': v} for i, v in enumerate(self.notes.get(cle, []))], 'meilleure': max(self.notes.get(cle, []), default=None)}))
        if nom == 'capr_save':
            r0 = self.runs.get(a['p_run'])
            if not e or not r0 or r0['eleve'] != e['id']: return route.fulfill(status=400, content_type='application/json', body='{"message":"TENTATIVE_INTROUVABLE"}')
            r0['etat'] = a['p_state']; r0['serie'] = a.get('p_serie')
            return route.fulfill(status=200, content_type='application/json', body='{"enregistre_a":"2026-12-17T10:00:00Z","tentative":1}')
        if nom == 'capr_submit':
            r0 = self.runs.get(a['p_run'])
            if not e or not r0 or r0['eleve'] != e['id']: return route.fulfill(status=400, content_type='application/json', body='{"message":"TENTATIVE_INTROUVABLE"}')
            brut = max(0, min(20, a['p_score'])); note = round(min(20, round(20 * (brut / 20) ** 0.7 * 2) / 2), 1)
            r0['statut'] = 'remis'; r0['note'] = note; r0['detail'] = a.get('p_detail')
            self.notes.setdefault((e['id'], r0['module']), []).append(note)
            return route.fulfill(status=200, content_type='application/json', body=json.dumps({'note': note, 'max': 20, 'brut': brut, 'tentative': r0['tentative'], 'le': '2026-12-17T10:00:00Z'}))
        if nom == 'gatl_student_open_activities':
            return route.fulfill(status=200, content_type='application/json', body=json.dumps([{'activity_id': x} for x in ['CAPR-LIGNE95', 'CAPR-MOTS', 'CAPR-INFO', 'CAPR-RECLAM']]))
        if nom == 'cel_student_me':
            return route.fulfill(status=200, content_type='application/json', body=json.dumps({'student': {'id': e['id'], 'display_name': e['nom'], 'identifier': 'X'}, 'class': {'code': e['classe']}}) if e else '{}')
        return route.fulfill(status=404, content_type='application/json', body='{"message":"inconnu"}')

S = Serveur()
with sync_playwright() as p:
    b = p.chromium.launch(executable_path='/usr/bin/google-chrome', args=['--no-sandbox'])
    ctx = b.new_context(viewport={'width': 1366, 'height': 768})
    ctx.route('https://bknuhbaitmtmtvkfeyxf.supabase.co/**', S.route)
    err = []
    ctx.on('weberror', lambda e: err.append(str(e.error)[:150]))

    def session(pg, tok):
        pg.add_init_script("sessionStorage.setItem('gatl-plateforme-eleve', %s);" % json.dumps(tok))

    # ---------- élève 1 : Echo ----------
    pg = ctx.new_page(); session(pg, 'TOK-ECHO')
    pg.goto(U + 'modules-capr/ligne-95.html?serie=1234'); pg.wait_for_function("() => window.__module", timeout=15000)
    noter('Echo · le module démarre après la reprise serveur', pg.evaluate("() => window.GATLCapR.mode") == 'serveur', pg.evaluate("() => window.GATLCapR.mode"))
    noter('Echo · capr_open appelé pour capr-ligne95', any(n == 'capr_open' and a.get('p_module') == 'capr-ligne95' for n, a in S.appels))
    J = pg.evaluate("() => window.__module.JOUR")
    for s in J[:4]:
        pg.locator('.choice').filter(has_text=s['o'][s['best']][:40]).first.click(); pg.click('#next')
    pg.wait_for_timeout(3600)
    noter('Echo · brouillon envoyé au serveur pendant la partie', any(n == 'capr_save' for n, a in S.appels), [a for n, a in S.appels if n == 'capr_save'][:1])
    for s in J[4:]:
        pg.locator('.choice').filter(has_text=s['o'][s['best']][:40]).first.click(); pg.click('#next')
    pg.wait_for_timeout(1200)
    sub = [a for n, a in S.appels if n == 'capr_submit']
    noter('Echo · note remise au serveur (parcours parfait)', len(sub) == 1 and sub[0]['p_score'] == 20, sub[:1])
    noter('Echo · le détail des réponses accompagne la note', bool(sub and isinstance(sub[0].get('p_detail'), dict)), list((sub[0].get('p_detail') or {}).keys())[:4] if sub else '')
    cles = pg.evaluate("() => Object.keys(localStorage).filter(k => k.startsWith('gatl-modules:'))")
    noter('Echo · stockage local rangé par élève', all('e eleve-echo'.replace(' ', '') in k or ':eeleve-echo:' in k for k in cles) and cles, cles[:3])
    pg.close()

    # ---------- Echo reprend une partie interrompue ----------
    pg = ctx.new_page(); session(pg, 'TOK-ECHO')
    pg.goto(U + 'modules-capr/info-voyageurs.html?serie=1234'); pg.wait_for_function("() => window.__module", timeout=15000)
    Q = pg.evaluate("() => window.__module.Q1")
    for x in Q[:5]:
        pg.click('#r1 .ans[data-o="%s"]' % x['ok'].replace('"', '&quot;')); pg.click('#n1')
    pg.wait_for_timeout(3600)
    avance = pg.evaluate("() => window.__module.st.r1.length")
    pg.close()
    pg = ctx.new_page(); session(pg, 'TOK-ECHO')      # nouvel onglet : le stockage local est le même, on le vide pour prouver la reprise serveur
    pg.add_init_script("for (const k of Object.keys(localStorage)) if (k.startsWith('gatl-modules:')) localStorage.removeItem(k);")
    pg.goto(U + 'modules-capr/info-voyageurs.html?serie=1234'); pg.wait_for_function("() => window.__module", timeout=15000)
    repris = pg.evaluate("() => window.__module.st.r1.length")
    noter('Echo · partie interrompue reprise depuis le serveur (poste vidé)', repris == avance and avance == 5, 'avant %s, après %s' % (avance, repris))
    pg.close()

    # ---------- élève 2 : Foxtrot, même navigateur ----------
    pg = ctx.new_page(); session(pg, 'TOK-FOX')
    pg.goto(U + 'modules-capr/index.html'); pg.wait_for_function("() => window.__index", timeout=15000)
    txt = pg.inner_text('#tb')
    noter('Foxtrot · ne voit aucune note d’Echo', '20' not in txt and '/ 20' not in txt.replace('— ', ''), txt.replace('\n', ' ')[:120])
    noter('Foxtrot · son nom et sa classe sont préremplis', pg.input_value('#nom') == 'Foxtrot Test' and pg.input_value('#classe') == 'CAP-DEV')
    pg.goto(U + 'modules-capr/bons-mots.html?serie=777'); pg.wait_for_function("() => window.__module", timeout=15000)
    M1 = pg.evaluate("() => window.__module.M1")
    for t, v in M1[:3]:
        pg.click('.say' if v else '.nosay'); pg.click('#n1')
    pg.wait_for_timeout(3600)
    sv = [a for n, a in S.appels if n == 'capr_save']
    noter('Foxtrot · son brouillon part sur SA tentative', bool(sv) and S.runs[sv[-1]['p_run']]['eleve'] == 'eleve-fox', sv[-1]['p_run'] if sv else '')
    pg.close()

    # ---------- retour d'Echo : ses notes et son brouillon reviennent ----------
    pg = ctx.new_page(); session(pg, 'TOK-ECHO')
    pg.goto(U + 'modules-capr/index.html'); pg.wait_for_function("() => window.__index", timeout=15000)
    noter('Echo · retrouve sa note 20 / 20 en revenant', '20 / 20' in pg.inner_text('#tb'), pg.inner_text('#tb').replace('\n', ' ')[:140])
    noter('Echo · les réponses de Foxtrot ne sont pas effacées',
          pg.evaluate("() => Object.keys(localStorage).some(k => k.includes('eleve-fox'))"))
    noter('Echo · message « enregistré sur le serveur » affiché', 'serveur du lycée' in pg.inner_text('#bil'))
    pg.screenshot(path='/home/claude/tests-1612/capr-index-serveur.png', full_page=True)
    pg.close()

    # ---------- aperçu professeur : aucun appel serveur, tout reste local ----------
    avant = len(S.appels)
    pg = ctx.new_page()
    pg.goto(U + 'modules-capr/ligne-95.html?prof=1'); pg.wait_for_function("() => window.__module", timeout=15000)
    noter('Aperçu professeur · fonctionne sans session et sans appel serveur',
          pg.evaluate("() => window.GATLCapR.mode") == 'local' and not [n for n, a in S.appels[avant:] if n.startswith('capr_')],
          [n for n, a in S.appels[avant:]])
    pg.close()
    noter('Aucune erreur JavaScript', not err, err[:2])
    b.close()
srv.terminate(); print(f'{sum(R)}/{len(R)}')
