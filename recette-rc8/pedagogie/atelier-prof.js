'use strict';
/* P4 · 16/12 · Atelier du professeur : créer et corriger un exercice sans toucher au code ni au SQL.
   Réutilise les fonctions Supabase déjà en place :
     cel_t_missions / cel_t_get_mission  → lister et relire
     cel_t_save_mission                  → brouillon (nouvelle version si la version visée est publiée)
     cel_t_set_mission_status            → publier, archiver, repasser en brouillon
     cel_t_duplicate_mission             → copier sous un autre identifiant
     cel_t_assign + gatl_t_activity_access_set → attribuer à une classe et ouvrir / fermer
   Les copies des élèves sont rattachées à (exercice, version) : archiver une version ne les efface pas,
   et corriger un exercice publié crée une NOUVELLE version, ce qui laisse les copies existantes intactes.
   L'aperçu élève ouvre le lecteur des élèves (logistique/apercu-exercice.html) avec le brouillon. */
(() => {
  if (window.GATLAtelierProf) return;
  const TYPES = {
    choice: 'Choix unique', multi: 'Choix multiples', order: 'Remise en ordre',
    number: 'Nombre', short: 'Réponse courte', long: 'Réponse rédigée'
  };
  const el = (t, txt, cls) => { const e = document.createElement(t); if (txt != null) e.textContent = txt; if (cls) e.className = cls; return e; };
  const champ = (lib, val, attrs = {}) => {
    const w = el('label'); w.style.cssText = 'display:block;margin:6px 0;font:600 13px system-ui,sans-serif';
    w.append(el('span', lib));
    const i = el(attrs.multi ? 'textarea' : 'input');
    if (attrs.multi) i.rows = attrs.rows || 3;
    if (!attrs.multi) i.type = attrs.type || 'text';
    if (attrs.placeholder) i.placeholder = attrs.placeholder;
    i.value = val ?? '';
    i.style.cssText = 'display:block;width:100%;margin-top:3px;padding:7px 9px;border:1px solid #aebdcb;border-radius:8px;font:400 14px system-ui,sans-serif';
    w.append(i); w._i = i; return w;
  };
  const bouton = (txt, fn, style = 'sec') => {
    const b = el('button', txt); b.type = 'button';
    b.style.cssText = 'border:1px solid #0d628d;border-radius:9px;padding:7px 12px;cursor:pointer;font:600 13.5px system-ui,sans-serif;margin:0 6px 6px 0;' +
      (style === 'ok' ? 'background:#0d628d;color:#fff' : style === 'or' ? 'background:#f07628;border-color:#f07628;color:#fff' : 'background:#fff;color:#0d628d');
    b.onclick = fn; return b;
  };
  const carte = () => { const d = el('div'); d.style.cssText = 'background:#fff;border:1px solid #d6e0ea;border-radius:12px;padding:12px 14px;margin:10px 0'; return d; };

  let rpc = null, racine = null, etat = null, msg = null;
  // Éléments qui font fonctionner le portail ou qui sont gérés ailleurs : l'atelier ne les archive pas.
  // Le serveur applique la même règle (gatl__mission_systeme), y compris pour les pages partagées.
  const systeme = id => /^PORT-/.test(id || '') || ['PORTFOLIO', 'DOCS-ELEVES', 'MEMOS-ELEVES'].includes(id);
  const dire = (t, souci) => { if (!msg) return; msg.textContent = t; msg.style.color = souci ? '#922b21' : '#175b38'; };

  // ---------------- liste ----------------
  async function liste() {
    racine.replaceChildren(el('h2', '🧰 Atelier du professeur · exercices'), el('p', 'Chargement…'));
    let missions, classes;
    try { [missions, classes] = await Promise.all([rpc('cel_t_missions'), rpc('cel_t_classes')]); }
    catch (e) { racine.lastChild.textContent = 'Liste indisponible : ' + (e?.message || 'réessaie.'); return; }
    etat = { classes: (classes || []).filter(c => !c.archived), missions };
    const barre = el('div');
    barre.append(bouton('➕ Nouvel exercice', () => editeur(null), 'or'),
                 bouton('↻ Actualiser', liste));
    msg = el('p', '', 'subtle'); msg.style.minHeight = '20px';
    const t = el('table'); t.style.cssText = 'width:100%;border-collapse:collapse';
    const th = el('tr');
    for (const h of ['Exercice', 'Version', 'État', 'Copies', 'Actions']) { const c = el('th', h); c.style.cssText = 'text-align:left;padding:6px;border-bottom:2px solid #d6e0ea;font-size:.95rem'; th.append(c); }
    t.append(th);
    const parId = new Map();
    for (const m of missions) { if (!parId.has(m.id)) parId.set(m.id, []); parId.get(m.id).push(m); }
    for (const [id, versions] of parId) {
      for (const m of versions) {
        const tr = el('tr');
        const tdNom = el('td'); tdNom.style.cssText = 'padding:6px;border-bottom:1px solid #eef2f6';
        tdNom.append(el('strong', m.title || id), el('br'), el('small', id + (m.service ? ' · ' + m.service : '')));
        const etatTxt = { draft: '📝 brouillon', published: '✅ publié', archived: '📦 archivé' }[m.status] || m.status;
        const cells = [tdNom, el('td', 'v' + m.version), el('td', etatTxt), el('td', String(m.attempts ?? 0))];
        const actions = el('td');
        actions.append(bouton(m.status === 'draft' ? '✏️ Modifier' : '👁 Voir', () => editeur(m)));
        actions.append(bouton('🧪 Aperçu élève', () => apercu(m)));
        if (m.status === 'draft') {
          actions.append(bouton('🚀 Publier', () => statut(m, 'published'), 'ok'));
        } else if (m.status === 'published') {
          actions.append(bouton('🆕 Nouvelle version', () => nouvelleVersion(m), 'or'));
          const bArch = bouton('📦 Archiver', () => archiver(m));
          if (systeme(m.id)) { bArch.disabled = true; bArch.style.opacity = '.45'; bArch.style.cursor = 'not-allowed';
            bArch.title = 'Élément système du portail : il ne s’archive pas depuis l’atelier.'; }
          actions.append(bArch);
          actions.append(bouton('👥 Ouvrir à une classe', () => ouverture(m)));
        } else if (m.status === 'archived') {
          actions.append(bouton('↩ Republier', () => republier(m)));
        }
        cells.push(actions);
        for (const c of cells) { if (c.tagName === 'TD') c.style.cssText = c.style.cssText || 'padding:6px;border-bottom:1px solid #eef2f6'; tr.append(c); }
        for (const c of tr.children) if (!c.style.padding) c.style.cssText = 'padding:6px;border-bottom:1px solid #eef2f6;vertical-align:top';
        t.append(tr);
      }
    }
    racine.replaceChildren(el('h2', '🧰 Atelier du professeur · exercices'), barre, msg,
      missions.length ? t : el('p', 'Aucun exercice pour l’instant. Clique sur « Nouvel exercice ».'),
      el('p', 'Corriger un exercice déjà publié crée une nouvelle version : les copies déjà rendues restent rattachées à l’ancienne et ne sont pas perdues. Archiver retire l’exercice du catalogue des élèves et referme les accès de classe ; les copies et les notes restent dans « Copies ». Les éléments qui font fonctionner le portail (portfolio, index des documents, mémos, catalogue 3D) ne s’archivent pas ici.', 'subtle'));
  }

  // ---------------- éditeur ----------------
  async function editeur(m) {
    racine.replaceChildren(el('h2', m ? '✏️ ' + (m.title || m.id) + ' · v' + m.version : '➕ Nouvel exercice'), el('p', 'Chargement…'));
    let contenu = { steps: [], documents: [] }, cle = {}, bloque = false;
    if (m) {
      try {
        contenu = await rpc('cel_t_get_mission', { p_id: m.id, p_version: m.version }) || {};
        cle = contenu.answer_key || contenu.cle || {};
        if (contenu.content) { cle = contenu.answer_key || {}; contenu = contenu.content; }
      } catch (e) { racine.lastChild.textContent = 'Exercice illisible : ' + (e?.message || 'réessaie.'); return; }
      bloque = m.status !== 'draft';
    }
    let version = m?.version ?? null, statutCourant = m?.status || 'draft';
    contenu.steps = Array.isArray(contenu.steps) ? contenu.steps : [];
    contenu.documents = Array.isArray(contenu.documents) ? contenu.documents : [];

    msg = el('p', '', 'subtle'); msg.style.minHeight = '20px';
    const form = el('div');
    const idC = champ('Identifiant (lettres majuscules, chiffres et tirets)', m?.id || '', { placeholder: 'CEL-LOG-80' });
    if (m) idC._i.disabled = true;
    const titreC = champ('Titre affiché aux élèves', contenu.title || '');
    const serviceC = champ('Service / thème', contenu.service || '', { placeholder: 'Réception' });
    const resumeC = champ('Résumé (une ou deux phrases)', contenu.summary || '', { multi: true, rows: 2 });
    const dureeC = champ('Durée indicative en minutes', contenu.duration || 60, { type: 'number' });
    const niveauC = champ('Niveaux (séparés par une virgule)', (contenu.levels || []).join(', '), { placeholder: '2, CAP' });
    const objectifsC = champ('Objectifs (un par ligne)', (contenu.objectives || []).join('\n'), { multi: true });
    const competencesC = champ('Compétences travaillées (une par ligne)',
      (window.GATLCompetences?.liste(contenu.competences) || []).join('\n'), { multi: true });
    const idBloc = carte(); idBloc.append(el('h3', '1. Identité de l’exercice'), idC, titreC, serviceC, resumeC, dureeC, niveauC, objectifsC, competencesC);

    // --- documents
    const docsBloc = carte(); docsBloc.append(el('h3', '2. Documents remis aux élèves'));
    const docsListe = el('div'); docsBloc.append(docsListe);
    const dessinerDocs = () => {
      docsListe.replaceChildren();
      contenu.documents.forEach((d, i) => {
        if (d.titre && !d.title) { d.title = d.titre; delete d.titre; }   // reprise d'un ancien brouillon
        const b = el('div'); b.style.cssText = 'border-left:3px solid #f07628;padding-left:10px;margin:10px 0';
        const t = champ('Titre du document ' + (i + 1), d.title || '', { placeholder: 'Document 1 · Bon de livraison BL-900' });
        t._i.oninput = () => { d.title = t._i.value; };
        const sel = el('select'); sel.style.cssText = 'padding:6px;border-radius:8px;border:1px solid #aebdcb;margin:4px 0';
        sel.append(new Option('Texte', 'texte'), new Option('Tableau', 'table'));
        sel.value = d.kind === 'table' ? 'table' : 'texte';
        const zone = el('div');
        const dessiner = () => {
          zone.replaceChildren();
          if (sel.value === 'table') {
            d.kind = 'table'; delete d.html;
            const cols = champ('Colonnes (séparées par « ; »)', (d.columns || []).join(' ; '), { placeholder: 'Référence ; Quantité ; Emplacement' });
            const lignes = champ('Lignes · une par ligne, cellules séparées par « ; »', (d.rows || []).map(r => r.join(' ; ')).join('\n'), { multi: true, rows: 5, placeholder: 'REF-120 ; 24 ; A-02-1' });
            const maj = () => {
              d.columns = cols._i.value.split(';').map(x => x.trim()).filter(Boolean);
              d.rows = lignes._i.value.split('\n').map(l => l.split(';').map(x => x.trim())).filter(r => r.some(Boolean));
            };
            cols._i.oninput = lignes._i.oninput = maj; maj();
            zone.append(cols, lignes);
          } else {
            delete d.kind; delete d.columns; delete d.rows;
            const c = champ('Contenu du document (texte ; les balises simples sont acceptées : <p>, <ul>, <strong>)', d.html || d.text || '', { multi: true, rows: 4 });
            c._i.oninput = () => { d.html = c._i.value; delete d.text; };
            if (!d.html && d.text) { d.html = d.text; delete d.text; }
            zone.append(c);
          }
        };
        sel.onchange = dessiner; dessiner();
        const note = champ('Note sous le document (facultatif)', d.note || '');
        note._i.oninput = () => { d.note = note._i.value || undefined; };
        b.append(t, el('div', 'Présentation :'), sel, zone, note, bouton('🗑 Retirer ce document', () => { contenu.documents.splice(i, 1); dessinerDocs(); }));
        docsListe.append(b);
      });
      docsListe.append(bouton('➕ Ajouter un document', () => { contenu.documents.push({ title: '', html: '' }); dessinerDocs(); }));
    };
    dessinerDocs();

    // --- étapes et questions
    const etapesBloc = carte(); etapesBloc.append(el('h3', '3. Étapes, questions, réponses et barème'));
    const etapesListe = el('div'); etapesBloc.append(etapesListe);
    const dessinerEtapes = () => {
      etapesListe.replaceChildren();
      contenu.steps.forEach((st, si) => {
        st.questions = Array.isArray(st.questions) ? st.questions : [];
        const bloc = carte(); bloc.style.background = '#f6f9fc';
        const t = champ('Titre de l’étape ' + (si + 1), st.title || '');
        const br = champ('Consigne / mise en situation', st.brief || '', { multi: true, rows: 2 });
        t._i.oninput = () => { st.title = t._i.value; };
        br._i.oninput = () => { st.brief = br._i.value; };
        bloc.append(t, br);
        st.questions.forEach((q, qi) => {
          const k = cle[q.id] || (cle[q.id] = { type: q.type === 'short' || q.type === 'long' ? 'text' : (q.type || 'choice'), points: 1 });
          const qb = el('div'); qb.style.cssText = 'background:#fff;border:1px solid #d6e0ea;border-radius:10px;padding:10px;margin:8px 0';
          const qid = champ('Repère de la question (sans espace)', q.id || '', { placeholder: 'q' + (qi + 1) });
          const sel = el('select'); sel.style.cssText = 'padding:6px;border-radius:8px;border:1px solid #aebdcb;margin:4px 0';
          for (const [v, lib] of Object.entries(TYPES)) { const o = new Option(lib, v); sel.append(o); }
          sel.value = TYPES[q.type] ? q.type : 'choice';
          const lab = champ('Question posée', q.label || '', { multi: true, rows: 2 });
          const pts = champ('Points', k.points ?? 1, { type: 'number' });
          const fb = champ('Commentaire affiché après la réponse', k.feedback || '', { multi: true, rows: 2 });
          const comp = champ('Compétence (facultatif)', k.competence || '');
          const zoneRep = el('div');
          const majId = (ancien, nouveau) => { if (ancien !== nouveau && cle[ancien]) { cle[nouveau] = cle[ancien]; delete cle[ancien]; } };
          qid._i.oninput = () => { const a = q.id; q.id = qid._i.value.trim(); majId(a, q.id); };
          lab._i.oninput = () => { q.label = lab._i.value; };
          pts._i.oninput = () => { k.points = Number(pts._i.value) || 1; };
          fb._i.oninput = () => { k.feedback = fb._i.value; };
          comp._i.oninput = () => { k.competence = comp._i.value || undefined; };
          const dessinerReponse = () => {
            zoneRep.replaceChildren();
            const type = sel.value;
            q.type = type;
            if (type === 'choice' || type === 'multi' || type === 'order') {
              const champsListe = type === 'order' ? 'items' : 'options';
              q[champsListe] = Array.isArray(q[champsListe]) ? q[champsListe] : [];
              k.type = type;
              const l = el('div');
              q[champsListe].forEach((o, oi) => {
                const ligne = el('div'); ligne.style.cssText = 'display:flex;gap:8px;align-items:center;margin:4px 0';
                const txt = el('input'); txt.type = 'text'; txt.setAttribute('aria-label', 'Proposition ' + String.fromCharCode(65 + oi)); txt.value = o.label || ''; txt.style.cssText = 'flex:1;padding:6px 8px;border:1px solid #aebdcb;border-radius:8px';
                txt.oninput = () => { o.label = txt.value; };
                ligne.append(el('span', String.fromCharCode(65 + oi)), txt);
                if (type !== 'order') {
                  const coche = el('input'); coche.type = type === 'multi' ? 'checkbox' : 'radio'; coche.name = 'rep-' + si + '-' + qi;
                  const vals = type === 'multi' ? (Array.isArray(k.values) ? k.values : []) : [k.value];
                  coche.checked = vals.includes(String(o.v));
                  coche.onchange = () => {
                    if (type === 'multi') k.values = [...l.querySelectorAll('input[type=checkbox]')].map((c, j) => c.checked ? String(q[champsListe][j].v) : null).filter(Boolean);
                    else k.value = String(o.v);
                  };
                  ligne.append(coche, el('small', 'bonne réponse'));
                }
                ligne.append(bouton('✕', () => { q[champsListe].splice(oi, 1); dessinerReponse(); }));
                l.append(ligne);
              });
              zoneRep.append(el('p', type === 'order' ? 'Écris les éléments DANS LE BON ORDRE : c’est cet ordre qui sera attendu.' : 'Coche la ou les bonnes réponses.', 'subtle'), l,
                bouton('➕ Ajouter une proposition', () => { q[champsListe].push({ v: String(q[champsListe].length), label: '' }); dessinerReponse(); }));
              if (type === 'order') k.values = q.items.map(o => String(o.v));
            } else if (type === 'number') {
              k.type = 'number';
              const v = champ('Réponse attendue', k.value ?? '', { type: 'number' });
              const tol = champ('Tolérance acceptée (+/-)', k.tol ?? 0, { type: 'number' });
              v._i.oninput = () => { k.value = Number(v._i.value); };
              tol._i.oninput = () => { k.tol = Number(tol._i.value) || 0; };
              zoneRep.append(v, tol);
            } else {
              // réponse rédigée : mots-clés attendus, ou correction à la main
              const manuel = el('label'); manuel.style.cssText = 'display:block;margin:6px 0;font:600 13px system-ui';
              const c = el('input'); c.type = 'checkbox'; c.checked = !!k.manual;
              manuel.append(c, el('span', ' Je corrige cette réponse moi-même (aucun point automatique)'));
              const mc = champ('Mots-clés attendus · un groupe par ligne, synonymes séparés par « | »', (k.keywords || []).map(g => g.join(' | ')).join('\n'), { multi: true, rows: 3, placeholder: 'palette | support\nfilmer | housser' });
              const maj = () => {
                k.manual = c.checked || undefined;
                if (c.checked) { k.type = 'text'; k.keywords = []; mc.style.display = 'none'; }
                else {
                  mc.style.display = '';
                  k.type = 'text';
                  k.keywords = mc._i.value.split('\n').map(l => l.split('|').map(x => x.trim()).filter(Boolean)).filter(g => g.length);
                }
              };
              c.onchange = maj; mc._i.oninput = maj; maj();
              zoneRep.append(manuel, mc);
            }
          };
          sel.onchange = dessinerReponse; dessinerReponse();
          qb.append(qid, el('div', null), sel, lab, zoneRep, pts, fb, comp,
            bouton('🗑 Supprimer la question', () => { delete cle[q.id]; st.questions.splice(qi, 1); dessinerEtapes(); }));
          bloc.append(qb);
        });
        bloc.append(bouton('➕ Ajouter une question', () => {
          const n = 'q' + (st.questions.length + 1) + '-' + (si + 1);
          st.questions.push({ id: n, type: 'choice', label: '', options: [{ v: '0', label: '' }, { v: '1', label: '' }] });
          cle[n] = { type: 'choice', points: 1, value: '0' };
          dessinerEtapes();
        }), bouton('🗑 Supprimer l’étape', () => { for (const q of st.questions) delete cle[q.id]; contenu.steps.splice(si, 1); dessinerEtapes(); }));
        etapesListe.append(bloc);
      });
      etapesListe.append(bouton('➕ Ajouter une étape', () => { contenu.steps.push({ title: 'Étape ' + (contenu.steps.length + 1), brief: '', questions: [] }); dessinerEtapes(); }, 'or'));
    };
    dessinerEtapes();

    // --- actions
    const ramasser = () => {
      const c = { ...contenu };
      c.id = (m?.id || idC._i.value).trim().toUpperCase();
      c.title = titreC._i.value.trim() || c.id;
      c.service = serviceC._i.value.trim();
      c.summary = resumeC._i.value.trim();
      c.duration = Number(dureeC._i.value) || null;
      c.levels = niveauC._i.value.split(',').map(x => x.trim()).filter(Boolean);
      c.objectives = objectifsC._i.value.split('\n').map(x => x.trim()).filter(Boolean);
      // On réécrit les compétences en conservant la forme d'origine (objet avec ses attributs,
    // ou simple chaîne) pour chaque code inchangé : l'édition ne doit rien perdre.
    c.competences = competencesC._i.value.split('\n').map(x => x.trim()).filter(Boolean)
      .map(code => window.GATLCompetences?.refObjet(contenu.competences, code) ?? code);
      c.documents = contenu.documents.filter(d => (d.title || '').trim()).map(d => ({ ...d, title: (d.title || '').trim() }));
      c.steps = contenu.steps;
      if (c.showAutoScore === undefined) c.showAutoScore = true;
      return c;
    };
    const verifier = c => {
      const soucis = [];
      if (!/^[A-Z0-9][A-Z0-9.-]{1,60}$/.test(c.id)) soucis.push('L’identifiant doit être en majuscules, sans espace (exemple : CEL-LOG-80).');
      if (!c.steps.length) soucis.push('Ajoute au moins une étape.');
      const vus = new Set();
      for (const st of c.steps) for (const q of st.questions || []) {
        if (!/^[A-Za-z0-9_-]{1,40}$/.test(q.id || '')) soucis.push('Repère de question invalide : « ' + (q.id || '(vide)') + ' ».');
        if (vus.has(q.id)) soucis.push('Deux questions portent le même repère : « ' + q.id + ' ».');
        vus.add(q.id);
        if (!(q.label || '').trim()) soucis.push('La question « ' + q.id + ' » n’a pas de texte.');
        if ((q.type === 'choice' || q.type === 'multi') && !(q.options || []).some(o => (o.label || '').trim())) soucis.push('La question « ' + q.id + ' » n’a aucune proposition.');
        if (q.type === 'choice' && !cle[q.id]?.value) soucis.push('Aucune bonne réponse cochée pour « ' + q.id + ' ».');
        if (q.type === 'multi' && !(cle[q.id]?.values || []).length) soucis.push('Aucune bonne réponse cochée pour « ' + q.id + ' ».');
      }
      return soucis;
    };
    const enregistrer = async (puis) => {
      const c = ramasser(), soucis = verifier(c);
      if (soucis.length) { dire('À corriger : ' + soucis.slice(0, 4).join(' '), true); return null; }
      try {
        const r = await rpc('cel_t_save_mission', { p_id: c.id, p_version: version, p_content: c, p_key: cle, p_note: 'Atelier du professeur' });
        version = r.version; statutCourant = 'draft'; idC._i.disabled = true;   // on reste sur CETTE version pour les enregistrements suivants
        dire('Brouillon enregistré : ' + r.id + ' version ' + r.version + '.');
        if (puis) await puis(r, c);
        return r;
      } catch (e) { dire('Enregistrement refusé : ' + (e?.message || 'réessaie.'), true); return null; }
    };
    const actions = el('div'); actions.style.cssText = 'position:sticky;bottom:0;background:#eef5fb;padding:10px;border-radius:10px;margin-top:12px';
    actions.append(
      bouton('💾 Enregistrer le brouillon', () => enregistrer(), 'ok'),
      bouton('🧪 Aperçu élève', async () => { const c = ramasser(); const s = verifier(c); if (s.length) { dire('À corriger : ' + s.slice(0, 3).join(' '), true); return; } apercuBrouillon(c); }),
      bouton('🚀 Enregistrer puis publier', () => enregistrer(async r => { await rpc('cel_t_set_mission_status', { p_id: r.id, p_version: r.version, p_status: 'published' }); dire('Publié : ' + r.id + ' version ' + r.version + '. Ouvre-le maintenant à une classe.'); }), 'or'),
      bouton('↩ Retour à la liste', liste));
    if (bloque && statutCourant !== 'draft') {
      const avert = el('p', '⚠ Cette version est ' + (m.status === 'published' ? 'publiée' : 'archivée') + ' : enregistrer créera une nouvelle version et laissera les copies déjà rendues rattachées à la version actuelle.', 'subtle');
      avert.style.color = '#8a5a00'; form.append(avert);
    }
    form.append(idBloc, docsBloc, etapesBloc, actions);
    racine.replaceChildren(el('h2', m ? '✏️ ' + (m.title || m.id) + ' · v' + m.version : '➕ Nouvel exercice'), msg, form);
  }

  // ---------------- aperçu, statut, version, ouverture ----------------
  const apercuBrouillon = c => {
    try { localStorage.setItem('gatl-apercu-exercice', JSON.stringify({ ...c, version: c.version || 1 })); } catch {}
    // prof=1 + jeton de session professeur : horaires-eleves.js vérifie le rôle auprès du serveur
    // (cel_is_teacher) avant de lever le verrou des horaires élèves. Un élève ne peut pas l'activer.
    try {
      const session = JSON.parse(sessionStorage.getItem('rc79-live-gatl-session-professeur') || 'null');
      if (session?.access_token) localStorage.setItem('gatl-mode-test-prof', JSON.stringify({ token: session.access_token, exp: Date.now() + 2 * 3600e3 }));
    } catch {}
    window.open('logistique/apercu-exercice.html?apercu=1&prof=1', '_blank', 'noopener');
  };
  async function apercu(m) {
    try {
      const d = await rpc('cel_t_get_mission', { p_id: m.id, p_version: m.version });
      const c = d?.content || d;
      apercuBrouillon({ ...c, id: m.id, version: m.version });
    } catch (e) { dire('Aperçu impossible : ' + (e?.message || 'réessaie.'), true); }
  }
  async function statut(m, s) {
    const mots = { published: 'publier', archived: 'archiver', draft: 'repasser en brouillon' }[s];   // archiver passe par archiver() ci-dessus
    if (!confirm('Confirmes-tu de ' + mots + ' « ' + (m.title || m.id) + ' » version ' + m.version + ' ?' + (s === 'archived' ? '\n\nLes copies déjà rendues sont conservées ; l’exercice disparaît seulement des nouveaux accès élèves.' : ''))) return;
    try { await rpc('cel_t_set_mission_status', { p_id: m.id, p_version: m.version, p_status: s }); await liste(); dire('« ' + (m.title || m.id) + ' » : ' + mots + ' fait.'); }
    catch (e) { dire('Refusé : ' + (e?.message || 'réessaie.'), true); }
  }
  // Archivage : on montre d'abord ce que cela va toucher, puis on demande une confirmation écrite
  // dès qu'il y a des copies ou des classes encore ouvertes. Le serveur referme les attributions
  // (gatl_t_archive_mission) : l'exercice disparaît du catalogue élève et son ouverture directe est refusée.
  async function archiver(m) {
    racine.querySelector('#atelier-archivage')?.remove();
    const z = carte(); z.id = 'atelier-archivage'; z.style.borderColor = '#f07628';
    z.append(el('h3', '📦 Archiver « ' + (m.title || m.id) + ' » version ' + m.version), el('p', 'Vérification en cours…'));
    racine.append(z); z.scrollIntoView({ block: 'nearest' });
    let u;
    try { u = await rpc('gatl_t_mission_usage', { p_id: m.id, p_version: m.version }); }
    catch (e) { z.replaceChildren(el('h3', '📦 Archiver'), el('p', 'Vérification impossible : ' + (e?.message || 'réessaie.')), bouton('Fermer', () => z.remove())); return; }

    if (u.systeme || systeme(m.id)) {
      z.replaceChildren(el('h3', '⛔ Archivage impossible'),
        el('p', '« ' + (m.title || m.id) + ' » fait fonctionner le portail des élèves (portfolio, index des documents, mémos) ou vient du catalogue 3D, géré ailleurs. L’atelier ne l’archive pas, pour ne pas couper une page utilisée par toutes les classes.'),
        bouton('Fermer', () => z.remove()));
      return;
    }

    const classes = u.classes_ouvertes || [], copies = Number(u.copies || 0), rendues = Number(u.copies_rendues || 0), notes = Number(u.notes || 0);
    const sensible = copies > 0 || classes.length > 0;
    const liste2 = el('ul');
    liste2.append(el('li', copies ? copies + ' copie(s) rattachée(s) à cette version, dont ' + rendues + ' rendue(s) et ' + notes + ' notée(s) : elles sont conservées et resteront dans « Copies » et dans les notes.' : 'Aucune copie rattachée à cette version.'));
    liste2.append(el('li', classes.length ? 'Encore ouvert à : ' + classes.map(c => c.code).join(', ') + '. L’archivage referme ces accès.' : 'Aucune classe ne l’a encore ouvert.'));
    liste2.append(el('li', Number(u.autres_versions_publiees || 0) > 0
      ? 'Une autre version publiée existe : les élèves basculeront dessus.'
      : 'Aucune autre version publiée : l’exercice disparaîtra du catalogue des élèves et son ouverture directe sera refusée.'));
    const corps = [el('h3', '📦 Archiver « ' + (m.title || m.id) + ' » version ' + m.version), liste2];

    let saisie = null;
    if (sensible) {
      saisie = champ('Pour confirmer, recopie l’identifiant de l’exercice : ' + m.id, '', { placeholder: m.id });
      corps.push(el('p', '⚠ Cet exercice est en service. Rien n’est supprimé, mais les élèves n’y auront plus accès.'), saisie);
    }
    const info = el('p', '', 'subtle');
    const lancer = bouton('📦 Archiver maintenant', async () => {
      if (sensible && (saisie._i.value || '').trim().toUpperCase() !== m.id) { info.textContent = 'Recopie exactement l’identifiant ' + m.id + ' pour confirmer.'; return; }
      lancer.disabled = true; info.textContent = 'Archivage en cours…';
      try {
        const r = await rpc('gatl_t_archive_mission', { p_id: m.id, p_version: m.version, p_confirme: true });
        z.remove(); await liste();
        dire('« ' + (m.title || m.id) + ' » version ' + r.version + ' archivé : ' + r.classes_refermees + ' accès de classe refermé(s), ' + r.copies_conservees + ' copie(s) conservée(s). Pour le remettre en service, republie-le puis rouvre-le à une classe.');
      } catch (e) { lancer.disabled = false; info.textContent = 'Archivage refusé : ' + (e?.message || 'réessaie.'); }
    }, 'or');
    corps.push(lancer, bouton('Annuler', () => z.remove()), info);
    z.replaceChildren(...corps);
  }

  async function republier(m) {
    if (!confirm('Republier « ' + (m.title || m.id) + ' » version ' + m.version + ' ?\n\nL’exercice redevient disponible, mais il reste fermé pour les classes : il faudra l’ouvrir à nouveau avec « Ouvrir à une classe ».')) return;
    try { await rpc('cel_t_set_mission_status', { p_id: m.id, p_version: m.version, p_status: 'published' }); await liste();
      dire('« ' + (m.title || m.id) + ' » est republié. Ouvre-le maintenant à une classe pour que les élèves le voient.'); }
    catch (e) { dire('Refusé : ' + (e?.message || 'réessaie.'), true); }
  }

  async function nouvelleVersion(m) {
    if (!confirm('Créer une nouvelle version de « ' + (m.title || m.id) + ' » à partir de la version ' + m.version + ' ?\n\nLes copies déjà rendues restent rattachées à la version ' + m.version + '.')) return;
    try {
      const d = await rpc('cel_t_get_mission', { p_id: m.id, p_version: m.version });
      const c = d?.content || d, cle = d?.answer_key || {};
      const r = await rpc('cel_t_save_mission', { p_id: m.id, p_version: m.version, p_content: c, p_key: cle, p_note: 'Nouvelle version depuis l’atelier' });
      dire('Version ' + r.version + ' créée en brouillon.');
      await editeur({ id: r.id, version: r.version, status: 'draft', title: c.title });
    } catch (e) { dire('Création refusée : ' + (e?.message || 'réessaie.'), true); }
  }
  async function ouverture(m) {
    const z = carte();
    z.append(el('h3', '👥 Ouvrir « ' + (m.title || m.id) + ' » v' + m.version + ' à une classe'));
    const sel = el('select'); sel.style.cssText = 'padding:7px;border-radius:8px;border:1px solid #aebdcb';
    for (const c of etat.classes) sel.append(new Option(c.code + ' · ' + c.label, c.id));
    const info = el('p', '', 'subtle');
    // Pour un exercice de cel_missions, l'ouverture passe par l'attribution de classe (cel_t_assign.unlocked).
    // gatl_t_activity_access_set est réservé aux activités hors cel_missions (modules CAP R, jeux 3D, TP HTML).
    const faire = async (ouvrir) => {
      try {
        await rpc('cel_t_assign', { p_class: sel.value, p_mission: m.id, p_version: m.version, p_unlocked: !!ouvrir, p_due: null });
        info.textContent = (ouvrir ? '✅ Ouvert' : '⛔ Fermé') + ' pour ' + sel.selectedOptions[0].text + ' (version ' + m.version + ') à ' + new Date().toLocaleTimeString('fr-FR') + '.';
      } catch (e) { info.textContent = 'Refusé : ' + (e?.message || 'réessaie.'); }
    };
    z.append(sel, bouton('✅ Ouvrir', () => faire(true), 'ok'), bouton('⛔ Fermer', () => faire(false)), info,
      el('p', 'L’ouverture suit les horaires élèves (8 h 30 – 18 h, du lundi au vendredi).', 'subtle'));
    racine.append(z); z.scrollIntoView({ block: 'nearest' });
  }

  window.GATLAtelierProf = {
    ouvrir(section, appel) { racine = section; rpc = appel; return liste(); }
  };
})();
