'use strict';
/* RC9 · Correction assistée des copies papier (devoirs sur table, exercices imprimés).
   Le professeur affiche la copie scannée ou photographiée (le fichier reste sur son ordinateur : rien n'est envoyé),
   lit le corrigé et le barème question par question, saisit éventuellement la réponse lue pour obtenir une proposition
   de points (mêmes règles de réussite partielle que la correction en ligne), valide ou ajuste, puis enregistre :
   note sur 20 + niveaux CPro par compétence (gatl_t_grade_set, origine « copie papier »).
   Lot 3 : photos multiples et PDF multipages (pdf.js), lecture automatique EXPÉRIMENTALE dans le navigateur (Tesseract.js,
   aucune image envoyée), statut de lecture et justification par question. Le professeur reste seul juge (voir rc9/ETUDE-CORRECTION-MANUSCRITE.md). */
(() => {
  const BASE = new URL('.', document.currentScript?.src || location.href).href; // RC9 lot 4 : bibliothèques hébergées dans la plateforme (pedagogie/vendor), aucun CDN
  const el = (t, x, c) => { const e = document.createElement(t); if (x != null) e.textContent = x; if (c) e.className = c; return e; };
  const C = () => window.CPRO || {};
  const norm = v => String(v ?? '').normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase().replace(/\s+/g, ' ').trim();
  const num = v => { const n = Number(String(v ?? '').replace(/\s/g, '').replace(',', '.')); return Number.isFinite(n) ? n : NaN; };
  const fr = v => String(Math.round(v * 100) / 100).replace('.', ',');
  const niveau = p => { try { const n = C().niveauDepuisPct?.(p); if (n != null && n !== 'NE') return Number(n); } catch {} return p >= 85 ? 4 : p >= 60 ? 3 : p >= 35 ? 2 : 1; };
  const NOMS = ['Non évalué', 'Maîtrise insuffisante', 'Maîtrise fragile', 'Maîtrise satisfaisante', 'Très bonne maîtrise'];

  /** Proposition de points à partir de la réponse lue sur la copie (mêmes règles que cel__score_item, RC9). */
  function proposer(k, lu) {
    const pts = Number(k.points ?? 1), tol = Number(k.tol ?? 0), R = (v, pourquoi) => ({ v, pourquoi });
    if (lu == null || String(lu).trim() === '') return null;
    if (k.type === 'number') { const a = num(lu), v = Number(k.value); if (!Number.isFinite(a)) return R(0, 'Lu « ' + lu + ' » : pas un nombre lisible.');
      if (Math.abs(a - v) <= tol) return R(pts, 'Attendu ' + fr(v) + ', lu ' + fr(a) + ' : exact.');
      const e = v ? Math.abs(a - v) / Math.abs(v) * 100 : 100;
      if (!k.strict && v && Math.abs(a - v) <= Math.max(tol * 2, Math.abs(v) * .02)) return R(pts / 2, 'Attendu ' + fr(v) + ', lu ' + fr(a) + ' : écart de ' + fr(e) + ' % (≤ 2 %), moitié des points.');
      return R(0, 'Attendu ' + fr(v) + ', lu ' + fr(a) + ' : écart de ' + fr(e) + ' %.'); }
    if (k.type === 'choice') { const ok = Array.isArray(k.values) && k.values.length ? k.values : [k.value]; return ok.some(v => norm(lu) === norm(v)) ? R(pts, ok.length > 1 ? 'Réponse acceptée (plusieurs réponses défendables).' : 'Bonne réponse.') : R(0, 'Réponse différente de l’attendu.'); } // RC9 lot 4 : choix à plusieurs réponses acceptées
    if (k.type === 'multi') { const L = [...new Set(String(lu).split(/[,;\s]+/).map(norm).filter(Boolean))], V = (k.values || []).map(norm); const g = L.filter(x => V.includes(x)).length, b = L.length - g;
      return R(b >= V.length ? 0 : Math.max(0, (g - .5 * b) / Math.max(V.length, 1)) * pts, g + ' bonne(s) sur ' + V.length + (b ? ', ' + b + ' en trop (−0,5 chacune)' : '') + '.'); }
    if (k.type === 'text' && Array.isArray(k.keywords) && k.keywords.length) { const t = norm(lu), ok = k.keywords.filter(g => [].concat(g).some(w => t.includes(norm(w))));
      return R(ok.length / k.keywords.length * pts, ok.length + ' idée(s) attendue(s) sur ' + k.keywords.length + ' repérée(s)' + (ok.length < k.keywords.length ? ' ; manque : ' + k.keywords.filter(g => !ok.includes(g)).map(g => [].concat(g)[0]).join(', ') : '') + '.'); }
    return null;
  }
  const libOpt = (q, v) => (q?.options || []).find(o => String(o.v ?? o.value) === String(v))?.label || v;
  const attendu = (k, q) => k.type === 'number' ? fr(Number(k.value)) + (k.tol ? ' (± ' + fr(Number(k.tol)) + ')' : '')
    : k.type === 'choice' ? (Array.isArray(k.values) && k.values.length ? k.values.map(v => libOpt(q, v)).join(' ou ') : libOpt(q, k.value)) : k.type === 'multi' ? (k.values || []).map(v => libOpt(q, v)).join(' · ')
    : k.type === 'order' ? (k.values || []).map(v => libOpt(q, v)).join(' → ') : k.type === 'table' ? Object.entries(k.cells || {}).map(([c, v]) => c + ' = ' + v.value).join(' · ')
    : k.keywords ? 'Mots attendus : ' + k.keywords.map(g => [].concat(g).join(' / ')).join(' ; ') : '';

  async function ouvrir(s, rpc) {
    s.replaceChildren(el('h2', '📝 Copies papier · correction assistée'), el('p', 'Chargement…'));
    let classes = [], missions = [];
    try { classes = (await rpc('cel_t_classes') || []).filter(c => !c.archived); } catch (e) { s.lastChild.textContent = 'Classes indisponibles : ' + (e?.message || ''); return; }
    try { missions = (await rpc('cel_catalog') || []).filter(m => m.status !== 'archived'); } catch { missions = []; }
    const cls = el('select'); for (const c of classes) cls.append(new Option(c.code + ' · ' + c.label, c.id));
    const mis = el('select'); const tri = [...missions].sort((a, b) => (/^DST-/.test(b.id) - /^DST-/.test(a.id)) || String(a.id).localeCompare(b.id, 'fr', { numeric: true }));
    for (const m of tri) mis.append(new Option(m.id + ' · ' + (m.title || ''), m.id + '|' + (m.version || 1)));
    const ele = el('select'), fichier = el('input'); fichier.type = 'file'; fichier.accept = 'image/*,application/pdf';
    const barre = el('div', null, 'cpbarre'); barre.append(el('label', 'Classe'), cls, el('label', 'Exercice'), mis, el('label', 'Élève'), ele, el('label', 'Copie scannée'), fichier);
    const aide = el('p', 'La copie s’affiche à gauche et n’est envoyée nulle part. Pour chaque question : lisez la réponse, saisissez-la si vous voulez une proposition de points, puis validez ou ajustez. La note et les compétences ne sont enregistrées qu’au clic sur « Enregistrer ».', 'subtle');
    const zone = el('div', null, 'cp-pap'), vue = el('div', null, 'cp-pap-vue'), grille = el('div', null, 'cp-pap-grille'); zone.append(vue, grille);
    s.replaceChildren(el('h2', '📝 Copies papier · correction assistée'), barre, aide, zone);
    let M = null, url = null;
    fichier.multiple = true;
    vue.append(el('p', 'Choisissez la copie : une ou plusieurs photos, ou un PDF de plusieurs pages.', 'subtle'));
    let pages = [], ip = 0, rot = 0, zoom = 1, ocrTexte = null;
    const charger = (u, id) => new Promise((ok, ko) => { if (document.getElementById(id)) return ok(); const sc = document.createElement('script'); sc.src = u; sc.id = id; sc.onload = ok; sc.onerror = () => ko(Error('Bibliothèque indisponible')); document.head.append(sc); });
    async function pagesPdf(f) {
      await charger(BASE + 'vendor/pdfjs/pdf.min.js', 'gatl-pdfjs');
      pdfjsLib.GlobalWorkerOptions.workerSrc = BASE + 'vendor/pdfjs/pdf.worker.min.js';
      const doc = await pdfjsLib.getDocument({ data: await f.arrayBuffer() }).promise, L = [];
      for (let n = 1; n <= Math.min(doc.numPages, 30); n++) { const pg = await doc.getPage(n), vp = pg.getViewport({ scale: 1.6 }), c = document.createElement('canvas'); c.width = vp.width; c.height = vp.height; await pg.render({ canvasContext: c.getContext('2d'), viewport: vp }).promise; L.push(c.toDataURL('image/jpeg', .85)); }
      return L;
    }
    function afficher() {
      vue.replaceChildren(); if (!pages.length) return;
      const outils = el('div', null, 'cp-pap-outils'), b = (t, f, titre) => { const x = el('button', t); x.type = 'button'; if (titre) x.title = titre; x.onclick = f; outils.append(x); };
      b('◀', () => { ip = Math.max(0, ip - 1); afficher(); }, 'Page précédente'); outils.append(el('span', ' Page ' + (ip + 1) + ' / ' + pages.length + ' '));
      b('▶', () => { ip = Math.min(pages.length - 1, ip + 1); afficher(); }, 'Page suivante');
      b('⟲', () => { rot -= 90; img.style.transform = `rotate(${rot}deg) scale(${zoom})`; }); b('⟳', () => { rot += 90; img.style.transform = `rotate(${rot}deg) scale(${zoom})`; });
      b('−', () => { zoom = Math.max(.4, zoom - .2); img.style.transform = `rotate(${rot}deg) scale(${zoom})`; }); b('+', () => { zoom = Math.min(3, zoom + .2); img.style.transform = `rotate(${rot}deg) scale(${zoom})`; });
      b('🔍 Lecture automatique (expérimental)', lireAuto, 'Reconnaissance de l’écriture dans votre navigateur : aucune image n’est envoyée. À vérifier systématiquement.');
      b('🧠 Lecture IA locale (Ollama)', lireOllama, 'Modèle de vision installé sur cet ordinateur (Ollama) : aucune image ne quitte l’ordinateur. Expérimental.');
      const img = el('img'); img.src = pages[ip]; img.alt = 'Copie de l’élève, page ' + (ip + 1); img.style.transform = `rotate(${rot}deg) scale(${zoom})`;
      vue.append(outils, img); if (ocrTexte) vue.append(ocrTexte);
    }
    async function lireAuto() {
      ocrTexte ||= el('div', null, 'cp-pap-ocr'); ocrTexte.replaceChildren(el('p', 'Lecture en cours dans votre navigateur… (premier essai : chargement d’environ 10 Mo depuis la plateforme)', 'subtle')); afficher();
      try {
        await charger(BASE + 'vendor/tesseract/tesseract.min.js', 'gatl-tesseract');
        const w = await Tesseract.createWorker('fra', 1, { workerPath: BASE + 'vendor/tesseract/worker.min.js', corePath: BASE + 'vendor/tesseract/core', langPath: BASE + 'vendor/tesseract/lang', cacheMethod: 'none' });
        const r = await w.recognize(pages[ip]); await w.terminate();
        const conf = Math.round(r.data.confidence || 0), ta = el('textarea'); ta.rows = 6; ta.value = r.data.text.trim();
        const pre = el('button', '↧ Pré-remplir les réponses lues (à vérifier)', 'secondary'); pre.type = 'button'; pre.onclick = () => preremplir(ta.value, conf);
        ocrTexte.replaceChildren(el('b', 'Texte reconnu, page ' + (ip + 1) + ' · confiance ' + conf + ' %' + (conf < 70 ? ' (faible : à relire attentivement)' : '')), ta, pre, el('small', 'Le pré-remplissage repère les lignes « Q1 : … », « Q2 : … ». Chaque réponse pré-remplie est marquée « incertaine » si un caractère douteux a été corrigé ou si la confiance est faible. Vérifiez toujours sur la copie.'));
      } catch (e) { ocrTexte.replaceChildren(el('p', 'Lecture automatique indisponible : ' + (e?.message || '') + '. Saisissez les réponses lues à la main.', 'subtle')); }
    }
    // Confusions fréquentes de la lecture automatique dans les nombres : S→5, O→0, I/l/!→1, B→8, Z→2, ?→ (douteux)
    const corrigerNombre = t => { const m = String(t).match(/[-+]?[\dSOoIl!BZ?.,]+/); if (!m) return { v: t, doute: true }; const brut = m[0]; const v = brut.replace(/[Ss]/g, '5').replace(/[Oo]/g, '0').replace(/[Il!]/g, '1').replace(/B/g, '8').replace(/Z/g, '2'); return { v: v.replace('?', ''), doute: v !== brut || brut.includes('?') }; };
    function preremplir(texte, conf) {
      if (!window.__cpLignes?.length) { alert('Choisissez d’abord l’exercice.'); return; }
      const L = String(texte).split(/\n+/).map(x => x.trim()).filter(Boolean); let n = 0;
      window.__cpLignes.forEach((ligne, i) => {
        const re = new RegExp('^Q\\s*[Il!1]?' + (i + 1) + '\\s*[:.)-]\\s*(.+)$', 'i'); const lu = L.map(x => x.replace(/^Q[Il!]\s*:/i, 'Q1 :')).map(x => x.match(re)).find(Boolean); if (!lu) return;
        let v = lu[1], doute = conf < 85; if (ligne.type === 'number') { const c = corrigerNombre(v); v = c.v; doute = doute || c.doute; }
        ligne.champ.value = v; ligne.champ.dispatchEvent(new Event('input')); ligne.lecture.value = doute ? 'incertaine' : 'lisible'; ligne.lecture.dispatchEvent(new Event('change'));
        ligne.champ.title = 'Pré-rempli par la lecture automatique : à vérifier sur la copie'; ligne.champ.classList.add('cp-pap-auto'); n++;
      });
      alert(n ? n + ' réponse(s) pré-remplie(s). Vérifiez chacune sur la copie avant d’enregistrer.' : 'Aucune ligne « Q1 : … » reconnue : saisissez les réponses à la main.');
    }
    // Option : modèle de vision exécuté sur l'ordinateur du professeur (Ollama, http://localhost:11434). Rien ne quitte l'ordinateur.
    // Nécessite Ollama installé, un modèle de vision téléchargé et OLLAMA_ORIGINS autorisant cette page (voir rc9/ETUDE-CORRECTION-MANUSCRITE.md).
    async function lireOllama() {
      const modele = (localStorage.getItem('gatl-ollama-modele') || prompt('Modèle de vision installé dans Ollama (ex. qwen2.5vl:7b) :', 'qwen2.5vl:7b') || '').trim(); if (!modele) return;
      try { localStorage.setItem('gatl-ollama-modele', modele); } catch {}
      ocrTexte ||= el('div', null, 'cp-pap-ocr'); ocrTexte.replaceChildren(el('p', 'Lecture par le modèle local « ' + modele + ' »… (aucune donnée n’est envoyée hors de cet ordinateur)', 'subtle')); afficher();
      try {
        const r = await fetch('http://localhost:11434/api/generate', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ model: modele, stream: false, options: { temperature: 0 },
          prompt: 'Recopie exactement le texte manuscrit de cette copie d’élève, ligne par ligne, sans corriger les fautes ni compléter. Écris [illisible] pour un mot que tu ne peux pas lire. Garde les numéros de question (Q1 :, Q2 : …).', images: [pages[ip].split(',')[1]] }) });
        if (!r.ok) throw Error('Ollama a répondu ' + r.status);
        const d = await r.json(), ta = el('textarea'); ta.rows = 8; ta.value = String(d.response || '').trim();
        const pre = el('button', '↧ Pré-remplir les réponses lues (à vérifier)', 'secondary'); pre.type = 'button'; pre.onclick = () => preremplir(ta.value, /\[illisible\]/i.test(ta.value) ? 60 : 80);
        ocrTexte.replaceChildren(el('b', 'Texte transcrit par « ' + modele + ' » (modèle local, fiabilité non démontrée)'), ta, pre);
      } catch (e) { ocrTexte.replaceChildren(el('p', 'Modèle local indisponible : ' + (e?.message || '') + '. Vérifiez qu’Ollama est lancé et que OLLAMA_ORIGINS autorise cette page.', 'subtle')); }
    }
    fichier.onchange = async () => {
      const F = [...fichier.files]; if (!F.length) return; vue.replaceChildren(el('p', 'Préparation des pages…', 'subtle')); pages = []; ip = 0; rot = 0; zoom = 1; ocrTexte = null;
      for (const f of F) {
        if (f.type === 'application/pdf') { try { pages.push(...await pagesPdf(f)); } catch { const u = URL.createObjectURL(f), o = el('iframe'); o.src = u; o.title = 'Copie (PDF)'; vue.replaceChildren(o); return; } }
        else pages.push(await new Promise(ok => { const r = new FileReader(); r.onload = () => ok(r.result); r.readAsDataURL(f); }));
      }
      afficher();
    };
    const chargerEleves = async () => { ele.replaceChildren(); try { const d = await rpc('gatl_t_cpro_preuves', { p_class: cls.value, p_depuis: '2026-09-01T00:00:00+02:00' }); for (const e of d?.eleves || []) ele.append(new Option(e.nom + (e.identifiant ? ' · ' + e.identifiant : ''), e.id)); } catch (e) { ele.append(new Option('Élèves indisponibles', '')); } };
    const chargerMission = async () => {
      grille.replaceChildren(el('p', 'Chargement du corrigé…', 'subtle')); const [id, v] = mis.value.split('|');
      try { M = await rpc('cel_t_get_mission', { p_id: id, p_version: Number(v) || 1 }); } catch (e) { grille.replaceChildren(el('p', 'Corrigé indisponible : ' + (e?.message || ''))); return; }
      dessiner();
    };
    function dessiner() {
      const K = M?.answer_key || {}, Q = new Map(); for (const st of M?.content?.steps || []) for (const q of st.questions || []) Q.set(q.id, { ...q, etape: st.title });
      const items = Object.entries(K).filter(([, k]) => k && typeof k === 'object');
      if (!items.length) { grille.replaceChildren(el('p', 'Cet exercice n’a pas de barème détaillé.')); return; }
      grille.replaceChildren(el('h3', (M.title || M.id) + ' · ' + items.length + ' question(s)'));
      const lignes = [], total = el('p', null, 'cp-pap-total'), comp = el('div'), validations = new Map();
      const signature = (a, b, n) => `${a}/${b}/${n}`;
      const maj = () => {
        let p = 0, m = 0; const parC = {};
        for (const L of lignes) { const v = Number(L.points.value) || 0; p += v; m += L.max; if (L.c && L.vu && Number.isFinite(L.max) && L.max > 0) { parC[L.c] ??= [0, 0]; parC[L.c][0] += v; parC[L.c][1] += L.max; } }
        const sur20 = m ? p / m * 20 : 0; total.textContent = `Total : ${fr(p)} / ${fr(m)} → ${fr(Math.round(sur20 * 4) / 4)} / 20`;
        comp.replaceChildren();
        for (const code of validations.keys()) if (!(code in parC)) validations.delete(code);
        for (const [c, [a, b]] of Object.entries(parC).sort()) {
          const n = niveau(a / b * 100), sig = signature(a, b, n);
          if (validations.get(c) !== sig) validations.delete(c);
          const ligne = el('label', null, 'cp-pap-c'), valider = el('input');
          valider.type = 'checkbox'; valider.checked = validations.get(c) === sig;
          valider.onchange = () => { if (valider.checked) validations.set(c, sig); else validations.delete(c); };
          ligne.append(valider, document.createTextNode(` Valider ${c} · ${C().libelle?.(c) || ''} — ${Math.round(a / b * 100)} % → niveau ${n} (${NOMS[n]})`));
          comp.append(ligne);
        }
        return { p, m, sur20: Math.round(sur20 * 4) / 4, parC };
      };
      for (const [id, k] of items) {
        const q = Q.get(id) || {}, max = Number(k.points ?? 1), box = el('div', null, 'cp-pap-q');
        box.append(el('b', (q.label || id).slice(0, 160)), el('small', (q.etape ? q.etape + ' · ' : '') + fr(max) + ' pt' + (max > 1 ? 's' : '') + (k.competence ? ' · ' + k.competence : '') + (k.manual ? ' · à apprécier' : '')));
        const att = attendu(k, q); if (att) box.append(el('div', 'Attendu : ' + att, 'cp-pap-att'));
        if (k.explication) box.append(el('div', '💡 ' + k.explication, 'cp-pap-att'));
        if (Array.isArray(k.criteria) && k.criteria.length) { const ul = el('ul'); for (const c of k.criteria) ul.append(el('li', c)); box.append(ul); }
        const lu = el('input'); lu.placeholder = 'Réponse lue sur la copie (facultatif)';
        const points = el('input'); points.type = 'number'; points.min = 0; points.max = max; points.step = .25; points.value = '0';
        const prop = el('small', '', 'cp-pap-prop');
        const lecture = el('select'); for (const [v, t] of [['lisible', 'Lecture : lisible'], ['incertaine', 'Lecture : incertaine'], ['illisible', 'Lecture : illisible']]) lecture.append(new Option(t, v));
        const justif = el('input'); justif.placeholder = 'Justification des points (modifiable)'; justif.maxLength = 160; justif.className = 'cp-pap-just';
        lecture.onchange = () => { box.dataset.lecture = lecture.value; if (lecture.value === 'illisible' && !justif.value) justif.value = 'Réponse illisible.'; };
        const ligne = { id, max, c: k.competence, points, vu: false, lecture, justif, label: (q.label || id).slice(0, 60) };
        lu.oninput = () => { ligne.vu = true; const r = proposer(k, lu.value); prop.textContent = r == null ? (lu.value ? 'Pas de proposition automatique pour ce type de question : appréciez la réponse.' : '') : 'Proposition : ' + fr(r.v) + ' / ' + fr(max); if (r != null) { points.value = String(Math.round(r.v * 4) / 4); justif.value = r.pourquoi; } maj(); };
        const rapides = el('span', null, 'cp-pap-rap'); for (const [t, f] of [['0', 0], ['½', .5], ['Tout', 1]]) { const b = el('button', t); b.type = 'button'; b.onclick = () => { ligne.vu = true; points.value = String(Math.round(max * f * 4) / 4); maj(); }; rapides.append(b); }
        points.oninput = () => { ligne.vu = true; if (Number(points.value) > max) points.value = String(max); if (Number(points.value) < 0) points.value = '0'; maj(); };
        const l = el('div', null, 'cp-pap-l'); l.append(lu, el('label', 'Points '), points, rapides); const l2 = el('div', null, 'cp-pap-l'); l2.append(lecture, justif); box.append(l, prop, l2); grille.append(box);
        ligne.champ = lu; ligne.type = k.type; lignes.push(ligne);
      }
      const com = el('textarea'); com.rows = 3; com.maxLength = 2000; com.placeholder = 'Commentaire pour l’élève';
      const save = el('button', '💾 Enregistrer la note et les niveaux validés'), etat = el('small'); save.type = 'button';
      // Tant que le serveur choisit une copie par activité sans sa version, ne pas écrire de note.
      const ENREGISTREMENT_PAPIER_BLOQUE = true;
      const blocage = 'Enregistrement suspendu : la copie et son barème doivent être identifiés par version avant de noter. La grille reste consultable.';
      if (ENREGISTREMENT_PAPIER_BLOQUE) { save.disabled = true; save.title = blocage; etat.textContent = blocage; }
      save.onclick = async () => {
        if (ENREGISTREMENT_PAPIER_BLOQUE) { etat.textContent = blocage; return; }
        if (!ele.value) { alert('Choisissez un élève.'); return; }
        const doutes = lignes.filter(L => L.lecture.value !== 'lisible'); if (doutes.length && !confirm(doutes.length + ' réponse(s) incertaine(s) ou illisible(s). Enregistrer quand même ?')) return;
        const r = maj(), competences = {}; for (const [c, [a, b]] of Object.entries(r.parC)) { const n = niveau(a / b * 100); if (/^C[1-4](\.\d+){1,2}$/.test(c) && validations.get(c) === signature(a, b, n)) competences[c] = n; }
        save.disabled = true; etat.textContent = 'Enregistrement…';
        try { await rpc('gatl_t_grade_set', { p_class: cls.value, p_student: ele.value, p_activity: M.id, p_score: r.sur20, p_max: 20, p_comment: ((com.value.trim() ? com.value.trim() + '\n' : '') + `Copie papier corrigée (${fr(r.p)}/${fr(r.m)})` + lignes.filter(L => L.vu || L.lecture.value !== 'lisible').map(L => `\n• ${L.label} : ${fr(Number(L.points.value) || 0)}/${fr(L.max)}${L.lecture.value !== 'lisible' ? ' (' + L.lecture.value + ')' : ''}${L.justif.value ? ' — ' + L.justif.value : ''}`).join('')).slice(0, 2000), p_competences: competences, p_based_on: 'copie papier' }); etat.textContent = `✓ ${fr(r.sur20)}/20 et ${Object.keys(competences).length} compétence(s) enregistrées pour ${ele.selectedOptions[0].text} à ${new Date().toLocaleTimeString('fr-FR')}.`; }
        catch (e) { etat.textContent = 'Échec : ' + (e?.message || 'réessayez.'); } finally { save.disabled = false; }
      };
      window.__cpLignes = lignes;
      grille.append(total, el('h4', 'Propositions de compétences CPro'), el('p', 'Seules les questions corrigées et dotées de points comptent. Cochez chaque niveau que vous validez ; une modification des points nécessite une nouvelle validation.', 'subtle'), comp, com, save, etat); maj();
    }
    cls.onchange = chargerEleves; mis.onchange = chargerMission;
    if (!classes.length) { aide.textContent = 'Aucune classe active.'; return; }
    await chargerEleves(); if (mis.options.length) await chargerMission(); else grille.replaceChildren(el('p', 'Aucun exercice publié.'));
  }
  if (!document.getElementById('cp-pap-style')) { const st = document.createElement('style'); st.id = 'cp-pap-style';
    st.textContent = `.cp-pap{display:grid;grid-template-columns:minmax(0,1fr) minmax(0,1fr);gap:14px;align-items:start}.cp-pap-vue{position:sticky;top:8px;background:#f4f7fa;border:1px solid #d6e0ea;border-radius:12px;min-height:420px;max-height:84vh;overflow:auto;padding:8px}.cp-pap-vue img{max-width:100%;transform-origin:center;transition:transform .2s}.cp-pap-vue iframe{width:100%;height:80vh;border:0}.cp-pap-outils{display:flex;gap:6px;margin-bottom:6px}.cp-pap-q{border:1px solid #e3eaf1;border-radius:10px;padding:8px 10px;margin:8px 0;background:#fff}.cp-pap-q small{display:block;color:#5d7080}.cp-pap-att{background:#eef6fb;border-radius:6px;padding:4px 8px;margin:4px 0;font-size:.92rem}.cp-pap-l{display:flex;flex-wrap:wrap;gap:6px;align-items:center;margin-top:4px}.cp-pap-l input:first-child{flex:1 1 220px}.cp-pap-l input[type=number]{width:72px}.cp-pap-rap button{margin-left:2px}.cp-pap-prop{color:#0d628d}.cp-pap-total{font-weight:800;font-size:1.1rem;color:#102e58}.cp-pap-c{padding:2px 0}.cp-pap-just{flex:1 1 260px}.cp-pap-q[data-lecture=incertaine]{border-color:#fb8c00;background:#fff8ee}.cp-pap-q[data-lecture=illisible]{border-color:#e53935;background:#fdecea}.cp-pap-ocr{margin-top:8px}.cp-pap-auto{background:#fff8e6}.cp-pap-ocr textarea{width:100%;font:13px ui-monospace,Consolas,monospace}@media (max-width:900px){.cp-pap{grid-template-columns:1fr}.cp-pap-vue{position:static}}`;
    document.head.append(st); }
  window.GATLCopiesPapier = { ouvrir, proposer };
})();

