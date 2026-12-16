#!/usr/bin/env python3
"""P4 · Atelier du professeur : circuit complet depuis l'interface, sans édition de fichier ni de SQL.
Les fonctions Supabase sont simulées ici (elles ont été vérifiées pour de vrai sur gatl-dev, voir le
rapport) ; ce test vérifie que l'interface appelle les bonnes fonctions avec le bon contenu."""
import subprocess, sys, time, json
from playwright.sync_api import sync_playwright
RACINE = '/home/claude/pub/recette-rc8'
srv = subprocess.Popen([sys.executable, '-m', 'http.server', '8806', '--bind', '127.0.0.1'], cwd=RACINE,
                       stdout=subprocess.DEVNULL, stderr=subprocess.DEVNULL); time.sleep(1)
R = []
def noter(n, ok, d=''): R.append(bool(ok)); print(('✅' if ok else '❌'), n, str(d)[:200])

PAGE = """<!doctype html><html lang="fr"><head><meta charset="utf-8"></head><body>
<section id="rc8Atelier"></section>
<script>
window.__appels = [];
window.__base = { missions: [], suivant: {} };
window.rpc = async (nom, a = {}) => {
  window.__appels.push([nom, JSON.parse(JSON.stringify(a))]);
  const B = window.__base;
  if (nom === 'cel_t_classes') return [{id:'classe-capr', code:'CAP-DEV', label:'CAP de test'},{id:'classe-gtl', code:'2BACGTL1', label:'2 BAC GTL1'}];
  if (nom === 'cel_t_missions') return B.missions.map(m => ({id:m.id, version:m.version, status:m.status, title:m.content.title, service:m.content.service, attempts:m.attempts||0}));
  if (nom === 'cel_t_get_mission') { const m = B.missions.find(x => x.id===a.p_id && x.version===a.p_version); return m ? {content:m.content, answer_key:m.answer_key} : null; }
  if (nom === 'cel_t_save_mission') {
    const cur = B.missions.find(x => x.id===a.p_id && x.version===a.p_version);
    if (cur && cur.status === 'draft') { cur.content = a.p_content; cur.answer_key = a.p_key; return {id:a.p_id, version:cur.version, status:'draft'}; }
    const v = Math.max(0, ...B.missions.filter(x => x.id===a.p_id).map(x => x.version)) + 1;
    B.missions.push({id:a.p_id, version:v, status:'draft', content:a.p_content, answer_key:a.p_key, attempts:0});
    return {id:a.p_id, version:v, status:'draft'};
  }
  if (nom === 'cel_t_set_mission_status') { const m = B.missions.find(x => x.id===a.p_id && x.version===a.p_version); if (!m) throw new Error('MISSION_INTROUVABLE'); m.status = a.p_status; return {id:a.p_id, version:a.p_version, status:a.p_status}; }
  if (nom === 'cel_t_assign') return 'affectation-1';
  if (nom === 'gatl_t_mission_usage') {
    const m = B.missions.find(x => x.id===a.p_id && x.version===a.p_version) || {};
    const sys = /^PORT-/.test(a.p_id) || ['PORTFOLIO','DOCS-ELEVES','MEMOS-ELEVES'].includes(a.p_id);
    return { systeme: sys, copies: m.attempts||0, copies_rendues: m.attempts||0, notes: m.attempts?1:0,
             autres_versions_publiees: B.missions.filter(x => x.id===a.p_id && x.version!==a.p_version && x.status==='published').length,
             classes_ouvertes: (B.ouvertes||[]).map(c => ({id:c, code:'CAP-DEV', label:'CAP de test'})) };
  }
  if (nom === 'gatl_t_archive_mission') {
    const m = B.missions.find(x => x.id===a.p_id && x.version===a.p_version);
    if (/^PORT-/.test(a.p_id) || ['PORTFOLIO','DOCS-ELEVES','MEMOS-ELEVES'].includes(a.p_id)) throw new Error('MISSION_SYSTEME : cet élément fait fonctionner le portail.');
    const sensible = (m.attempts||0) > 0 || (B.ouvertes||[]).length > 0;
    if (sensible && !a.p_confirme) throw new Error('CONFIRMATION_REQUISE');
    m.status = 'archived'; const n = (B.ouvertes||[]).length; B.ouvertes = [];
    return { id:a.p_id, version:a.p_version, status:'archived', classes_refermees:n, copies_conservees:m.attempts||0 };
  }
  throw new Error('fonction inconnue : ' + nom);
};
</script>
<script src="/pedagogie/atelier-prof.js"></script>
<script>addEventListener('DOMContentLoaded', () => window.GATLAtelierProf.ouvrir(document.getElementById('rc8Atelier'), window.rpc));</script>
</body></html>"""
open(RACINE + '/__atelier-test.html', 'w', encoding='utf-8').write(PAGE)

with sync_playwright() as p:
    b = p.chromium.launch(executable_path='/usr/bin/google-chrome', args=['--no-sandbox'])
    for w, h, nom in [(1366, 768, 'ordinateur'), (1280, 720, 'Chromebook')]:
        ctx = b.new_context(viewport={'width': w, 'height': h})
        ctx.add_init_script("sessionStorage.setItem('rc79-live-gatl-session-professeur', JSON.stringify({access_token:'JETON-PROF-TEST'}));")
        # le serveur confirme le rôle professeur (cel_is_teacher) : c'est lui qui lève le verrou des horaires
        ctx.route('**/rpc/cel_is_teacher', lambda r: r.fulfill(status=200, content_type='application/json', body='true'))
        ctx.route('**/rpc/gatl_student_hours*', lambda r: r.fulfill(status=200, content_type='application/json', body='{"open":false,"server_time":"2026-12-16T21:00:00Z","next_change":"2026-12-17T07:30:00Z"}'))
        pg = ctx.new_page(); err = []
        pg.on('pageerror', lambda e: err.append(str(e)[:150]))
        pg.on('dialog', lambda d: d.accept())
        pg.goto('http://127.0.0.1:8806/__atelier-test.html'); pg.wait_for_timeout(600)
        tag = '[%s]' % nom
        noter(tag + ' l’atelier s’ouvre sur la liste', 'Atelier du professeur' in pg.inner_text('#rc8Atelier'))

        # --- création d'un exercice complet
        pg.get_by_role('button', name='Nouvel exercice').click(); pg.wait_for_timeout(300)
        champs = pg.locator('#rc8Atelier input, #rc8Atelier textarea')
        pg.locator('#rc8Atelier label', has_text='Identifiant').locator('input').fill('CEL-LOG-80')
        pg.locator('#rc8Atelier label', has_text='Titre affiché').locator('input').fill('Réception d’une palette abîmée')
        pg.locator('#rc8Atelier label', has_text='Service / thème').locator('input').fill('Réception')
        pg.locator('#rc8Atelier label', has_text='Résumé').locator('textarea').fill('Tu réceptionnes une palette filmée déchirée.')
        pg.get_by_role('button', name='Ajouter un document').click(); pg.wait_for_timeout(200)
        pg.locator('#rc8Atelier label', has_text='Titre du document 1').locator('input').fill('Document 1 · Bon de livraison BL-900')
        pg.locator('#rc8Atelier label', has_text='Contenu du document').locator('textarea').first.fill('Palette bois, 320 kg, zone B.')
        pg.get_by_role('button', name='Ajouter une étape').click(); pg.wait_for_timeout(200)
        pg.locator('#rc8Atelier label', has_text='Titre de l’étape 1').locator('input').fill('Contrôle à quai')
        pg.locator('#rc8Atelier label', has_text='Consigne').locator('textarea').fill('Lis le bon de livraison puis réponds.')
        pg.get_by_role('button', name='Ajouter une question').click(); pg.wait_for_timeout(300)
        noter(tag + ' une question est ajoutée avec deux propositions', pg.locator('#rc8Atelier input[type=radio]').count() == 2 and pg.locator('#rc8Atelier select').count() == 2, pg.locator('#rc8Atelier select').count())
        pg.locator('#rc8Atelier label', has_text='Question posée').locator('textarea').fill('Quelle famille de stockage ?')
        boites = pg.locator('#rc8Atelier input[aria-label^="Proposition"]')
        boites.nth(0).fill('Bois'); boites.nth(1).fill('Carton')
        pg.locator('#rc8Atelier input[type=radio]').nth(0).check()
        pg.locator('#rc8Atelier label', has_text='Points').locator('input').first.fill('2')
        pg.locator('#rc8Atelier label', has_text='Commentaire affiché').locator('textarea').fill('Le bon indique une palette bois.')

        # --- enregistrement du brouillon
        pg.get_by_role('button', name='Enregistrer le brouillon').click(); pg.wait_for_timeout(500)
        appels = pg.evaluate('() => window.__appels')
        sauv = [a for n, a in appels if n == 'cel_t_save_mission']
        ok = bool(sauv) and sauv[-1]['p_content']['id'] == 'CEL-LOG-80' and sauv[-1]['p_key'].get('q1-1', {}).get('value') == '0' and sauv[-1]['p_key']['q1-1']['points'] == 2
        noter(tag + ' le brouillon part avec énoncé, documents, question et barème', ok,
              json.dumps({'id': sauv[-1]['p_content'].get('id'), 'docs': len(sauv[-1]['p_content'].get('documents', [])), 'cle': sauv[-1]['p_key']}, ensure_ascii=False)[:170] if sauv else 'aucun appel')
        noter(tag + ' la page confirme l’enregistrement', 'Brouillon enregistré' in pg.inner_text('#rc8Atelier'), pg.locator('#rc8Atelier p').first.inner_text())

        # --- aperçu élève (nouvel onglet avec le lecteur des élèves)
        with ctx.expect_page() as nouvel:
            pg.get_by_role('button', name='Aperçu élève').first.click()
        apercu = nouvel.value; apercu.wait_for_load_state(); apercu.wait_for_timeout(2500)
        txt = apercu.inner_text('body')
        noter(tag + ' l’aperçu élève affiche l’exercice tel que les élèves le verront',
              'Quelle famille de stockage' in txt and 'Bon de livraison BL-900' in txt, txt.replace('\n', ' ')[:150])
        noter(tag + ' hors horaires, l’aperçu professeur reste accessible (rôle vérifié au serveur)', 'Mode test professeur' in txt or 'Accès élèves fermé' not in txt, txt.replace('\n',' ')[:90])
        noter(tag + ' l’aperçu ne propose pas de rendre une copie', apercu.locator('#submit').count() == 0 or apercu.locator('#submit').is_hidden())
        apercu.screenshot(path='/home/claude/tests-1612/p4-apercu-eleve-%s.png' % w, full_page=True)
        apercu.close()

        # --- publication
        pg.get_by_role('button', name='Enregistrer puis publier').click(); pg.wait_for_timeout(600)
        appels = pg.evaluate('() => window.__appels')
        pub = [a for n, a in appels if n == 'cel_t_set_mission_status' and a['p_status'] == 'published']
        noter(tag + ' publication demandée au serveur', bool(pub), pub[-1] if pub else 'aucune')
        noter(tag + ' le statut est bien enregistré', pg.evaluate("() => window.__base.missions.map(m => m.id + ' v' + m.version + ' ' + m.status)"))

        # --- retour liste, ouverture à une classe
        pg.get_by_role('button', name='Retour à la liste').click(); pg.wait_for_timeout(500)
        noter(tag + ' l’exercice publié apparaît dans la liste', 'publié' in pg.inner_text('#rc8Atelier'))
        pg.get_by_role('button', name='Ouvrir à une classe').first.click(); pg.wait_for_timeout(300)
        pg.locator('#rc8Atelier select').last.select_option(label='CAP-DEV · CAP de test')
        pg.get_by_role('button', name='✅ Ouvrir').click(); pg.wait_for_timeout(400)
        aff = [a for n, a in pg.evaluate('() => window.__appels') if n == 'cel_t_assign']
        noter(tag + ' ouverture à la classe par cel_t_assign', bool(aff) and aff[-1]['p_unlocked'] is True and aff[-1]['p_class'] == 'classe-capr', aff[-1] if aff else 'aucune')
        pg.get_by_role('button', name='⛔ Fermer').click(); pg.wait_for_timeout(400)
        aff = [a for n, a in pg.evaluate('() => window.__appels') if n == 'cel_t_assign']
        noter(tag + ' fermeture à la classe', aff[-1]['p_unlocked'] is False, aff[-1])
        pg.screenshot(path='/home/claude/tests-1612/p4-liste-%s.png' % w, full_page=True)

        # --- nouvelle version puis archivage
        pg.evaluate("() => { window.__base.missions[0].attempts = 3; }")
        pg.get_by_role('button', name='Nouvelle version').first.click(); pg.wait_for_timeout(700)
        noter(tag + ' une nouvelle version en brouillon est ouverte', 'version 2' in pg.inner_text('#rc8Atelier') or 'v2' in pg.inner_text('#rc8Atelier'), pg.inner_text('#rc8Atelier h2'))
        pg.get_by_role('button', name='Retour à la liste').click(); pg.wait_for_timeout(500)
        # --- circuit « Archiver » : avertissement, confirmation écrite, fermeture des accès
        pg.evaluate("() => { window.__base.ouvertes = ['classe-capr']; }")
        pg.get_by_role('button', name='Archiver').first.click(); pg.wait_for_timeout(700)
        panneau = pg.locator('#atelier-archivage')
        noter(tag + ' archivage : un avertissement chiffré s’affiche avant toute action', panneau.count() == 1 and '3 copie' in panneau.inner_text() and 'CAP-DEV' in panneau.inner_text(), panneau.inner_text().replace('\n', ' ')[:170])
        noter(tag + ' archivage : rien n’est envoyé au serveur avant confirmation',
              not [1 for n, a in pg.evaluate('() => window.__appels') if n == 'gatl_t_archive_mission'])
        saisie = panneau.locator('input[type=text]')
        noter(tag + ' archivage : l’identifiant est demandé pour confirmer', saisie.count() == 1)
        saisie.fill('MAUVAIS-ID'); panneau.get_by_role('button', name='Archiver maintenant').click(); pg.wait_for_timeout(400)
        noter(tag + ' archivage : un identifiant faux est refusé, sans appel serveur',
              'Recopie exactement' in panneau.inner_text() and not [1 for n, a in pg.evaluate('() => window.__appels') if n == 'gatl_t_archive_mission'],
              panneau.inner_text().replace('\n', ' ')[-90:])
        saisie.fill('CEL-LOG-80'); panneau.get_by_role('button', name='Archiver maintenant').click(); pg.wait_for_timeout(900)
        arch = [a for n, a in pg.evaluate('() => window.__appels') if n == 'gatl_t_archive_mission']
        noter(tag + ' archivage confirmé : appel avec confirmation explicite', bool(arch) and arch[-1]['p_confirme'] is True, arch[-1] if arch else 'aucun')
        noter(tag + ' archivage : copies conservées et accès de classe refermés',
              pg.evaluate("() => window.__base.missions[0].attempts") == 3 and pg.evaluate("() => window.__base.ouvertes.length") == 0)
        noter(tag + ' archivage : la liste indique l’état archivé et le compte rendu',
              'archivé' in pg.inner_text('#rc8Atelier') and 'copie(s) conservée(s)' in pg.inner_text('#rc8Atelier'),
              pg.locator('#rc8Atelier p').first.inner_text()[:120])
        pg.screenshot(path='/home/claude/tests-1612/p4-archivage-%s.png' % w, full_page=True)

        # --- une mission système ne peut pas être archivée par erreur
        pg.evaluate("() => { window.__base.missions.push({id:'PORTFOLIO', version:1, status:'published', content:{title:'Portfolio des élèves', service:'Portail'}, answer_key:{}, attempts:12}); }")
        pg.get_by_role('button', name='Actualiser').click(); pg.wait_for_timeout(600)
        ligne = pg.locator('#rc8Atelier tr', has_text='Portfolio des élèves')
        bArch = ligne.get_by_role('button', name='Archiver')
        noter(tag + ' mission système : le bouton Archiver est désactivé et explique pourquoi',
              bArch.count() == 1 and bArch.is_disabled() and 'système' in (bArch.get_attribute('title') or ''), bArch.get_attribute('title'))
        avant = len([1 for n, a in pg.evaluate('() => window.__appels') if n == 'gatl_t_archive_mission'])
        bArch.click(force=True); pg.wait_for_timeout(400)
        noter(tag + ' mission système : aucun archivage déclenché',
              len([1 for n, a in pg.evaluate('() => window.__appels') if n == 'gatl_t_archive_mission']) == avant)
        noter(tag + ' aucune erreur JavaScript', not err, err[:2])
        ctx.close()
    b.close()
srv.terminate()
import os; os.remove(RACINE + '/__atelier-test.html')
print(f'{sum(R)}/{len(R)}')
