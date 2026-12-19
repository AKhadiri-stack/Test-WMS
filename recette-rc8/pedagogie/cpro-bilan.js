'use strict';
/* 18/12 · Onglet « Bilan CPro » du tableau de bord professeur.
   Regroupe, élève par élève, toutes les preuves enregistrées depuis une date (1er octobre 2026 par défaut) :
   copies d'exercices (points par question, reliés au code de la question ou de l'exercice), évaluations de compétences,
   parties de l'entrepôt 3D, quiz en direct et bilans du plateau technique importés (fichier exporté par l'élève).
   Données : gatl_t_cpro_preuves, gatl_t_cpro_import, gatl_t_cpro_map_set (gatl-dev). Niveaux et seuils : cpro-v4.js. */
(() => {
  const el = (t, x, c) => { const e = document.createElement(t); if (x != null) e.textContent = x; if (c) e.className = c; return e; };
  const C = () => window.CPRO || {};
  const NOMS = ['Non évalué', 'Maîtrise insuffisante', 'Maîtrise fragile', 'Maîtrise satisfaisante', 'Très bonne maîtrise'];
  const PCT = { 1: 20, 2: 55, 3: 80, 4: 95 };
  const niveau = p => { if (p == null || isNaN(p)) return 0; try { const n = C().niveauDepuisPct?.(p); if (n != null && n !== 'NE') return Number(n); } catch {} return p >= 90 ? 4 : p >= 70 ? 3 : p >= 40 ? 2 : 1; };
  const pctNiv = n => C().pctDepuisNiveau?.(n) ?? PCT[n] ?? null;
  const lib = c => C().REF?.[c] || '';
  const ordre = (a, b) => { const A = a.slice(1).split('.').map(Number), B = b.slice(1).split('.').map(Number); for (let i = 0; i < 3; i++) if ((A[i] ?? -1) !== (B[i] ?? -1)) return (A[i] ?? -1) - (B[i] ?? -1); return 0; };
  const BLOCS = { C1: 'Bloc 1 · Opérations logistiques en sécurité', C2: 'Bloc 2 · Satisfaire le client', C3: 'Bloc 3 · Efficacité et responsabilité', C4: 'Bloc 4 · Conduite des chariots (CACES)' };
  const SOURCES = { module: 'Module d’entraînement', exercice: 'Exercice', '3d': 'Entrepôt 3D', quiz: 'Quiz', plateau: 'Plateau 3D (import)', 'evaluation:auto': 'Évaluation automatique', 'evaluation:prof': 'Évaluation du professeur', a_evaluer: 'Rendu, à corriger' };
  const fr = v => String(Math.round(v * 10) / 10).replace('.', ',');
  const dfr = d => new Date(d).toLocaleDateString('fr-FR');
  const badge = (n, titre) => { const b = el('span', n ? String(n) : 'NE', 'cpb n' + n); b.title = titre || NOMS[n]; return b; };

  /** Preuves → bilan[élève][code] : niveau proposé (moyenne des 3 dernières preuves notées), niveau validé (dernière évaluation du professeur) */
  function bilan(d) {
    const B = {};
    for (const x of d.preuves || []) {
      const e = (B[x.e] ??= {}), c = (e[x.c] ??= { preuves: [], attente: 0, valide: null });
      if (x.s === 'a_evaluer') { c.attente++; continue; }
      const pct = x.m > 0 && x.p != null ? Math.max(0, Math.min(100, x.p / x.m * 100)) : x.n ? pctNiv(x.n) : null;
      if (pct == null) continue;
      c.preuves.push({ ...x, pct });
      if (x.s === 'evaluation:prof' && (!c.valide || x.d > c.valide.d)) c.valide = { n: x.n, d: x.d };
    }
    for (const e of Object.values(B)) for (const c of Object.values(e)) {
      const L = c.preuves.sort((a, b) => a.d < b.d ? -1 : 1), der = L.slice(-3);
      c.pct = der.length ? der.reduce((s, x) => s + x.pct, 0) / der.length : null;
      c.propose = niveau(c.pct); c.niveau = c.valide?.n ?? c.propose;
    }
    return B;
  }

  async function ouvrir(s, rpc) {
    s.replaceChildren(el('h2', '🎯 Bilan CPro'), el('p', 'Chargement des classes…'));
    let classes;
    try { classes = (await rpc('cel_t_classes') || []).filter(c => !c.archived); }
    catch (e) { s.lastChild.textContent = 'Classes indisponibles : ' + (e?.message || 'réessaie.'); return; }
    const sel = el('select'); for (const c of classes) sel.append(new Option(c.code + ' · ' + c.label, c.id));
    const depuis = el('input'); depuis.type = 'date'; depuis.value = '2026-09-01';
    const vue = el('select'); for (const [v, t] of [['classe', 'Toute la classe'], ['eleve', 'Un élève'], ['portfolio', 'Portfolio d’un élève (activités et trimestre)'], ['scenario', 'Par scénario']]) vue.append(new Option(t, v));
    const eleve = el('select'); eleve.hidden = true;
    const scen = el('select'); scen.hidden = true; scen.title = 'Scénario';
    const maj = el('button', '↻ Actualiser'), csv = el('button', '⬇ Export CSV'), imp = el('button', '⬆ Importer un bilan du plateau 3D'), print = el('button', '🖨 Imprimer');
    for (const b of [maj, csv, imp, print]) b.type = 'button';
    const fichier = el('input'); fichier.type = 'file'; fichier.accept = '.json,application/json'; fichier.hidden = true;
    const barre = el('div', null, 'cpbarre'); barre.append(el('label', 'Classe'), sel, el('label', 'Depuis le'), depuis, vue, eleve, scen, maj, csv, imp, print, fichier);
    const info = el('p', '', 'subtle'), zone = el('div'), detail = el('div'), historique = el('div'), corr = el('details', null, 'cpcorr');
    const regle = el('p', 'Niveau proposé : moyenne des trois dernières preuves notées de la compétence (moins de 40 % → 1 · 40 à 69 % → 2 · 70 à 89 % → 3 · 90 % et plus → 4). Une évaluation saisie par le professeur remplace la proposition. Une copie rendue mais pas encore corrigée apparaît comme « à corriger » sans compter dans le niveau.', 'subtle');
    s.replaceChildren(el('h2', '🎯 Bilan CPro · toutes les plateformes'), barre, info, zone, detail, regle, historique, corr);
    let D = null, B = {}, H = [], resumeH = {}, AP = null, APerr = '', PF = new Map(), PFcache = new Map();

    function afficherHistorique() {
      historique.replaceChildren(el('h3', 'Historique des exercices · octobre à décembre 2026'),
        el('p', 'Données retrouvées dans gatl-pilote et gatl-dev. La moyenne est indicative : elle utilise le dernier score de chaque activité, sans compter les brouillons ni les copies sans note. Elle ne valide aucune compétence CPro.', 'subtle'));
      const table = el('table', null, 'cpfiche'), head = el('thead');
      const trh = el('tr'); for (const x of ['Élève', 'Estimation', 'Activités notées', 'Copies sans note', 'Brouillons', 'Traces']) trh.append(el('th', x));
      head.append(trh); table.append(head); const body = el('tbody'); resumeH = {};
      for (const e of D.eleves) {
        const lignes = H.filter(x => x.e === e.id).sort((a, b) => b.d.localeCompare(a.d));
        const dernier = new Map();
        for (const x of lignes) if (x.m > 0 && x.p != null && !dernier.has(x.s + ':' + x.t)) dernier.set(x.s + ':' + x.t, x.s === 'evaluation' ? pctNiv(x.p) : Math.max(0, Math.min(100, x.p / x.m * 100)));
        const valeurs = [...dernier.values()];
        const sansNote = lignes.filter(x => x.s === 'exercice' && x.statut === 'submitted' && !(x.m > 0)).length;
        const brouillons = lignes.filter(x => x.statut === 'draft').length;
        const moyenne = valeurs.length ? Math.round(valeurs.reduce((a, b) => a + b, 0) / valeurs.length) : null;
        resumeH[e.id] = { moyenne, activites: valeurs.length, sansNote, brouillons };
        const tr = el('tr');
        for (const v of [e.nom, moyenne == null ? '—' : moyenne + ' % (indicatif)', String(valeurs.length), String(sansNote), String(brouillons)]) tr.append(el('td', v));
        const cellule = el('td'), details = el('details'), summary = el('summary', lignes.length + ' trace(s)'); details.append(summary);
        for (const x of lignes) details.append(el('p', `${dfr(x.d)} · ${x.s} · ${x.t} · ${x.m > 0 && x.p != null ? fr(x.p) + '/' + fr(x.m) : x.statut}`, 'subtle'));
        cellule.append(details); tr.append(cellule); body.append(tr);
      }
      table.append(body); historique.append(table);
    }

    const charger = async () => {
      info.textContent = 'Chargement des preuves…'; zone.replaceChildren(); detail.replaceChildren(); historique.replaceChildren();
      try { D = await rpc('gatl_t_cpro_preuves', { p_class: sel.value, p_depuis: depuis.value + 'T00:00:00+01:00' }); }
      catch (e) { info.textContent = 'Bilan indisponible : ' + (e?.message || 'réessaie.') + (/function|fonction|404/i.test(e?.message || '') ? ' (fonction gatl_t_cpro_preuves à installer sur cette base)' : ''); return; }
      B = bilan(D);
      const v = eleve.value; eleve.replaceChildren(...D.eleves.map(e => new Option(e.nom, e.id))); if (v && D.eleves.some(e => e.id === v)) eleve.value = v;
      const n = D.preuves.filter(x => x.s !== 'a_evaluer').length, att = new Set(D.preuves.filter(x => x.s === 'a_evaluer').map(x => x.k)).size, avec = Object.keys(B).length;
      info.textContent = `${n} preuves notées · ${att} copie(s) rendue(s) à corriger · ${avec} élève(s) sur ${D.eleves.length} avec au moins une preuve · depuis le ${dfr(D.depuis)} · mis à jour à ${new Date().toLocaleTimeString('fr-FR')}`;
      remplirScenarios(); dessiner(); correspondances();
      try { H = await rpc('gatl_t_historique_2026', { p_class: sel.value, p_depuis: depuis.value + 'T00:00:00+01:00' }) || []; afficherHistorique(); }
      catch (e) { H = []; historique.replaceChildren(el('p', 'Historique indisponible : ' + (e?.message || 'réessaie.'))); }
      try { AP = await rpc('gatl_t_portfolio_appreciations', { p_class: sel.value }) || []; APerr = ''; } catch (e) { AP = null; APerr = e?.message || 'indisponible'; }
      try { const T = await rpc('gatl_t_trimestres'); if (Array.isArray(T) && T.length === 3) localStorage.setItem('gatl-trimestres-2026-2027', JSON.stringify(T)); } catch {} // RC9 : dates communes à tous les ordinateurs du professeur
      try { PF = new Map((await rpc('cel_t_attempts', { p_filter: { class_id: sel.value, mission_id: 'PORTFOLIO' } }) || []).sort((a, b) => String(a.updated_at).localeCompare(String(b.updated_at))).map(a => [a.owner_label, a])); } catch { PF = new Map(); }
      if (vue.value === 'portfolio') dessiner();
    };
    const codesVus = () => [...new Set((D?.preuves || []).map(x => x.c))].sort(ordre);

    function dessiner() {
      detail.replaceChildren();
      if (!D) return;
      vue.value === 'eleve' ? fiche(eleve.value) : vue.value === 'portfolio' ? GP.portfolio(eleve.value) : vue.value === 'scenario' ? scenario(scen.value) : matrice();
    }
    function matrice() {
      const codes = codesVus();
      if (!codes.length) { zone.replaceChildren(el('p', 'Aucune preuve sur cette période pour cette classe.')); return; }
      const t = el('table', null, 'cpmat'), h1 = el('tr'), h2 = el('tr');
      h1.append(el('th', '')); h2.append(el('th', 'Élève'));
      for (const b of Object.keys(BLOCS)) { const L = codes.filter(c => c.startsWith(b + '.')); if (!L.length) continue; const th = el('th', BLOCS[b]); th.colSpan = L.length; th.className = 'bloc'; h1.append(th); for (const c of L) { const x = el('th', c); x.title = lib(c); x.className = 'code'; h2.append(x); } }
      h2.append(el('th', 'Niv. 3 ou 4'));
      const thead = el('thead'); thead.append(h1, h2); t.append(thead);
      const tb = el('tbody'), ordreCodes = Object.keys(BLOCS).flatMap(b => codes.filter(c => c.startsWith(b + '.')));
      for (const e of D.eleves) {
        const tr = el('tr'), nom = el('td'), lien = el('button', e.nom, 'lien'); lien.type = 'button'; lien.onclick = () => { vue.value = 'eleve'; eleve.hidden = false; eleve.value = e.id; dessiner(); }; nom.append(lien); tr.append(nom);
        let ok = 0, vus = 0;
        for (const c of ordreCodes) {
          const x = B[e.id]?.[c], td = el('td');
          if (x && (x.preuves.length || x.attente)) {
            if (x.preuves.length) { vus++; if (x.niveau >= 3) ok++; const b = badge(x.niveau, `${c} · ${NOMS[x.niveau]}${x.valide ? ' (validé)' : ` · proposé sur ${Math.min(3, x.preuves.length)} preuve(s), ${fr(x.pct)} %`}`); if (x.valide) b.classList.add('valide'); td.append(b); }
            if (x.attente) td.append(el('small', ' +' + x.attente + ' à corriger'));
            td.className = 'clic'; td.onclick = () => preuves(e, c);
          } else td.textContent = '·';
          tr.append(td);
        }
        tr.append(el('td', vus ? `${ok}/${vus}` : '—')); tb.append(tr);
      }
      const pied = el('tr', null, 'pied'); pied.append(el('td', 'Classe : élèves au niveau 3 ou 4'));
      for (const c of ordreCodes) { const L = D.eleves.map(e => B[e.id]?.[c]).filter(x => x?.preuves.length); pied.append(el('td', L.length ? Math.round(L.filter(x => x.niveau >= 3).length / L.length * 100) + ' %' : '')); }
      pied.append(el('td', '')); tb.append(pied); t.append(tb);
      const sc = el('div', null, 'scroll'); sc.append(t); zone.replaceChildren(sc);
    }
    /* 18/12 · Scénarios : une histoire professionnelle suivie (ex. CMD150, la commande urgente de 150 ordinateurs) regroupe
       plusieurs exercices. Sources : missions de la base qui portent content.scenario (réponse « scenarios » de gatl_t_cpro_preuves),
       les activités Noroît déclarées dans cpro-v4.js, et les missions du magasin 3D importées depuis les bilans du plateau. */
    const NOMS_SCEN = { CMD150: 'Commande urgente de 150 ordinateurs (Numéria Formation)', NOROIT: 'Noroît Distribution · entrepôt 3D', PLATEAU: 'Magasin 3D · plateau technique (bilans importés)' };
    let SCEN = [];
    function remplirScenarios() {
      const L = (D.scenarios || []).map(x => ({ id: x.id, missions: x.missions || [] }));
      const nor = C().PAGES?.['logistique/noroit-rangement-palettes.html'];
      if (nor?.length) L.push({ id: 'NOROIT', missions: nor.map((a, i) => ({ id: a.id, t: a.t, chain: i + 1, codes: (a.c || []).filter(c => /^C[1-4]/.test(c)) })) });
      const pl = new Map(); for (const x of D.preuves || []) if (x.s === 'plateau') { const m = pl.get(x.r) || { id: x.r, t: x.t, codes: new Set() }; m.codes.add(x.c); pl.set(x.r, m); }
      if (pl.size) L.push({ id: 'PLATEAU', missions: [...pl.values()].sort((a, b) => a.id.localeCompare(b.id, 'fr', { numeric: true })).map((m, i) => ({ id: m.id, t: m.t, chain: i + 1, codes: [...m.codes].sort(ordre) })) });
      SCEN = L; const v = scen.value; scen.replaceChildren(...L.map(x => new Option(NOMS_SCEN[x.id] || 'Scénario ' + x.id, x.id))); if (L.some(x => x.id === v)) scen.value = v;
    }
    function scenario(id) {
      const S = SCEN.find(x => x.id === id);
      if (!S) { zone.replaceChildren(el('p', 'Aucun scénario sur cette base pour l’instant.')); return; }
      const refs = new Set(S.missions.map(m => m.id)), P = (D.preuves || []).filter(x => refs.has(x.r)), BS = bilan({ preuves: P });
      const codes = [...new Set([...S.missions.flatMap(m => m.codes || []), ...P.map(x => x.c)])].filter(c => /^C[1-4]/.test(c)).sort(ordre);
      const box = el('div'), ol = el('ol', null, 'cpscen');
      for (const m of S.missions) { const li = el('li'); li.append(el('b', m.id + ' '), m.t || ''); const k = el('span'); for (const c of m.codes || []) { const t = el('span', c, 'cptag'); t.title = lib(c); k.append(' ', t); } if (!(m.codes || []).length) k.append(el('small', ' · hors référentiel CPro (programme)')); li.append(k); ol.append(li); }
      box.append(el('h3', NOMS_SCEN[S.id] || 'Scénario ' + S.id), el('p', `${S.missions.length} étape(s) · ${codes.length} compétence(s) CPro travaillée(s). Le niveau d’une compétence n’utilise ici que les preuves de ce scénario.`, 'subtle'), ol);
      const t = el('table', null, 'cpmat'), hd = el('tr'); hd.append(el('th', 'Élève'));
      for (const m of S.missions) { const th = el('th', String(m.chain ?? '')); th.title = m.id + ' · ' + (m.t || ''); th.className = 'code'; hd.append(th); }
      hd.append(el('th', 'Étapes'));
      for (const c of codes) { const th = el('th', c); th.title = lib(c); th.className = 'code bloc'; hd.append(th); }
      const thead = el('thead'); thead.append(hd); t.append(thead); const tb = el('tbody');
      for (const e of D.eleves) {
        const tr = el('tr'), nom = el('td'), lien = el('button', e.nom, 'lien'); lien.type = 'button'; lien.onclick = () => { vue.value = 'eleve'; eleve.hidden = false; scen.hidden = true; eleve.value = e.id; dessiner(); }; nom.append(lien); tr.append(nom);
        let faites = 0;
        for (const m of S.missions) {
          const L = P.filter(x => x.e === e.id && x.r === m.id), td = el('td'), notes = L.filter(x => x.m > 0 && x.p != null);
          if (notes.length) { faites++; const pct = notes.reduce((s, x) => s + x.p, 0) / notes.reduce((s, x) => s + x.m, 0) * 100; td.append(badge(niveau(pct), `${m.id} · ${Math.round(pct)} %`)); }
          else if (L.some(x => x.s === 'a_evaluer')) { faites++; td.append(el('small', 'à corriger')); }
          else if (L.length) { faites++; td.textContent = '✓'; }
          else td.textContent = '·';
          tr.append(td);
        }
        tr.append(el('td', `${faites}/${S.missions.length}`));
        for (const c of codes) { const x = BS[e.id]?.[c], td = el('td'); if (x?.preuves.length) { const b = badge(x.niveau, `${c} · ${NOMS[x.niveau]} · ${fr(x.pct)} %`); if (x.valide) b.classList.add('valide'); td.append(b); td.className = 'clic'; td.onclick = () => preuves(e, c); } else td.textContent = x?.attente ? '…' : '·'; tr.append(td); }
        tb.append(tr);
      }
      t.append(tb); const sc = el('div', null, 'scroll'); sc.append(t); box.append(sc); zone.replaceChildren(box);
    }
    function preuves(e, c) {
      const x = B[e.id]?.[c] || { preuves: [] }, L = (D.preuves || []).filter(p => p.e === e.id && p.c === c).sort((a, b) => a.d < b.d ? 1 : -1);
      const box = el('div', null, 'cpdetail'), fermer = el('button', '✕ Fermer'); fermer.type = 'button'; fermer.onclick = () => box.remove();
      const h = el('h3', `${e.nom} · ${c} ${lib(c)}`), r = el('p'); r.append('Niveau retenu : ', badge(x.niveau || 0), ' ' + NOMS[x.niveau || 0] + (x.valide ? ' (validé par le professeur)' : x.pct != null ? ` · proposé sur la moyenne ${fr(x.pct)} %` : ''));
      const t = el('table'); t.innerHTML = '<thead><tr><th>Date</th><th>Source</th><th>Activité</th><th>Résultat</th></tr></thead>'; const tb = el('tbody');
      for (const p of L) { const tr = el('tr'); for (const v of [dfr(p.d), SOURCES[p.s] || p.s, `${p.r}${p.t ? ' · ' + p.t : ''}`, p.s === 'a_evaluer' ? 'à corriger' : p.n ? 'niveau ' + p.n : `${fr(p.p)} / ${fr(p.m)} (${Math.round(p.p / p.m * 100)} %)`]) tr.append(el('td', v)); tb.append(tr); }
      t.append(tb); box.append(h, r, t, fermer); detail.replaceChildren(box); box.scrollIntoView({ behavior: 'smooth', block: 'nearest' });
    }
    function fiche(id) {
      const e = D.eleves.find(x => x.id === id); if (!e) { zone.replaceChildren(el('p', 'Choisis un élève.')); return; }
      const M = B[id] || {}, codes = Object.keys(M).sort(ordre), box = el('div');
      const resume = el('p'); const ok = codes.filter(c => M[c].preuves.length && M[c].niveau >= 3).length, vus = codes.filter(c => M[c].preuves.length).length;
      resume.textContent = `${vus} compétence(s) évaluée(s) · ${ok} au niveau 3 ou 4 · ${codes.reduce((s, c) => s + M[c].attente, 0)} preuve(s) à corriger.`;
      const versPf = el('button', '📁 Ouvrir son portfolio (activités et trimestre)'); versPf.type = 'button'; versPf.onclick = () => { vue.value = 'portfolio'; dessiner(); };
      box.append(el('h3', e.nom + (e.identifiant ? ' · ' + e.identifiant : '')), resume, versPf);
      if (!codes.length) box.append(el('p', 'Aucune preuve sur cette période.'));
      for (const b of Object.keys(BLOCS)) {
        const L = codes.filter(c => c.startsWith(b + '.')); if (!L.length) continue;
        const t = el('table', null, 'cpfiche'); t.innerHTML = '<thead><tr><th>Compétence</th><th>Preuves</th><th>Dernière</th><th>Moyenne retenue</th><th>Niveau</th></tr></thead>'; const tb = el('tbody');
        for (const c of L) {
          const x = M[c], der = x.preuves.at(-1), tr = el('tr'), td0 = el('td'); td0.append(el('b', c + ' '), lib(c));
          const src = [...new Set(x.preuves.map(p => p.t || p.r))].slice(0, 4).join(' · '); if (src) td0.append(el('small', src));
          const tdn = el('td'); if (x.preuves.length) { tdn.append(badge(x.niveau), ' ' + NOMS[x.niveau] + (x.valide ? ' · validé' : '')); } else tdn.textContent = 'à corriger';
          for (const v of [td0, el('td', x.preuves.length + (x.attente ? ` (+${x.attente} à corriger)` : '')), el('td', der ? `${Math.round(der.pct)} % · ${dfr(der.d)}` : '—'), el('td', x.pct != null ? fr(x.pct) + ' %' : '—'), tdn]) tr.append(v);
          tr.className = 'clic'; tr.onclick = () => preuves(e, c); tb.append(tr);
        }
        t.append(tb); box.append(el('h4', BLOCS[b]), t);
      }
      zone.replaceChildren(box);
    }
    function correspondances() {
      corr.replaceChildren(el('summary', 'Correspondances exercices et activités → compétences (pour ce qui n’a pas de code dans l’exercice)'));
      const t = el('table'), tb = el('tbody'); t.innerHTML = '<thead><tr><th>Type</th><th>Activité</th><th>Compétences</th><th></th></tr></thead>';
      for (const m of (D.correspondances || []).sort((a, b) => (a.source + a.ref).localeCompare(b.source + b.ref))) {
        const tr = el('tr'), inp = el('input'); inp.value = (m.codes || []).join(' '); inp.size = 22; const b = el('button', 'Enregistrer'); b.type = 'button';
        b.onclick = async () => { b.disabled = true; try { await rpc('gatl_t_cpro_map_set', { p_source: m.source, p_ref: m.ref, p_codes: inp.value.toUpperCase().split(/[\s,;]+/).filter(Boolean) }); b.textContent = '✓ Enregistré'; await charger(); } catch (e) { b.textContent = 'Échec'; alert('Enregistrement impossible : ' + (e?.message || '')); } finally { b.disabled = false; } };
        const td = el('td'); td.append(inp); const tdb = el('td'); tdb.append(b);
        for (const v of [el('td', { mission: 'Exercice', jeu: 'Entrepôt 3D', quiz: 'Quiz', module: 'Module d’entraînement' }[m.source] || m.source), el('td', m.ref), td, tdb]) tr.append(v); tb.append(tr);
      }
      t.append(tb); corr.append(el('p', 'Les exercices qui portent déjà leurs codes (par question ou dans leur fiche) les utilisent directement. Ici, tu règles les autres : sépare les codes par un espace.', 'subtle'), t);
    }

    /* 19/12 · Portfolio professeur d'un élève : chaque activité (copie, exercice, partie 3D, quiz, évaluation) avec
       l'appréciation CPro qui en découle, puis le bilan CPro du trimestre et l'appréciation du professeur.
       Sources : preuves par question (gatl_t_cpro_preuves), traces historiques (gatl_t_historique_2026) reliées aux
       compétences par les correspondances enregistrées ou par la fiche de l'exercice (cpro-v4.js).
       Appréciation et positionnement du trimestre enregistrés dans gatl_portfolio_appreciations (gatl_t_portfolio_appreciation_set). */
    const GP = (() => {
      const CLE = 'gatl-trimestres-2026-2027';
      const DEF = [['T1', '2026-09-01', '2026-12-19'], ['T2', '2027-01-04', '2027-03-20'], ['T3', '2027-03-22', '2027-07-04']];
      const ANNEE = '2026';
      const APPR = ['Pas encore de preuve exploitable.', 'Maîtrise insuffisante : à retravailler avec un accompagnement.', 'Maîtrise fragile : les bases sont posées, à consolider.', 'Maîtrise satisfaisante : compétence mobilisée de façon autonome.', 'Très bonne maîtrise : compétence sûre et transférable.'];
      const NAT = { module: 'Module d’entraînement', exercice: 'Exercice', 'jeu-3d': 'Entrepôt 3D', '3d': 'Entrepôt 3D', quiz: 'Quiz', plateau: 'Magasin 3D', evaluation: 'Évaluation', 'evaluation:prof': 'Évaluation du professeur', 'evaluation:auto': 'Évaluation automatique', 'simulation-commande': 'Simulation achat-vente', 'simulation-profil': 'Simulation achat-vente', a_evaluer: 'Copie à corriger' };
      let periode = 'T1', ouverts = new Set();
      const trims = () => { try { const x = JSON.parse(localStorage.getItem(CLE)); if (Array.isArray(x) && x.length === 3 && x.every(t => /^\d{4}-\d\d-\d\d$/.test(t[1]) && /^\d{4}-\d\d-\d\d$/.test(t[2]))) return x; } catch {} return DEF.map(t => [...t]); };
      const bornes = p => { const T = trims(); if (p === 'ANNEE') return [T[0][1], T[2][2]]; const t = T.find(x => x[0] === p) || T[0]; return [t[1], t[2]]; };
      const jour = d => { const x = new Date(d); return isNaN(x) ? String(d).slice(0, 10) : x.toLocaleDateString('sv-SE', { timeZone: 'Europe/Paris' }); };
      const codesValides = L => [...new Set((L || []).map(c => String(c).toUpperCase()).filter(c => /^C[1-4](\.\d+){0,2}$/.test(c)))];
      function codesDe(s, t) {
        const src = { 'jeu-3d': 'jeu', '3d': 'jeu', exercice: 'mission', quiz: 'quiz', module: 'module' }[s] || s;
        const m = (D?.correspondances || []).find(x => x.source === src && x.ref === t);
        if (m?.codes?.length) return codesValides(m.codes);
        return codesValides(C().IDS?.[t]?.c || C().IDS?.[String(t).replace(/^PORT-/, '')]?.c);
      }
      const pctDe = c => c.m > 0 ? Math.max(0, Math.min(100, c.p / c.m * 100)) : c.n.length ? pctNiv(Math.round(c.n.reduce((a, b) => a + b, 0) / c.n.length)) : null;

      /** Activités de l'élève sur [debut, fin] : une ligne par activité, avec ses compétences et leur niveau. */
      function activites(id, debut, fin) {
        const dans = d => { const j = jour(d); return j >= debut && j <= fin; };
        const A = new Map();
        const prendre = (cle, base) => { let a = A.get(cle); if (!a) { a = { cle, titre: '', source: '', date: '', essais: 0, statuts: new Set(), score: null, codes: new Map(), attente: false, prof: false, origine: new Set(), sansCorrespondance: false, ...base }; A.set(cle, a); } return a; };
        const plusRecent = (a, d) => { if (!a.date || d > a.date) a.date = d; };
        // 1. Preuves détaillées (points par question, évaluations de compétences)
        for (const x of D?.preuves || []) {
          if (x.e !== id || !dans(x.d)) continue;
          const ev = /^evaluation/.test(x.s), a = prendre((ev ? 'eval:' : (x.s === 'a_evaluer' ? 'exercice' : x.s) + ':') + (ev ? (x.r || x.c) : x.r), { titre: ev ? (x.t ? x.t + ' · évaluation' : 'Positionnement ' + x.c) : (x.t || x.r), source: x.s === 'a_evaluer' ? 'exercice' : x.s, ref: x.r }); // RC9 : une évaluation = une activité (copie papier, devoir sur table)
          plusRecent(a, x.d); a.origine.add('preuves');
          if (x.s === 'a_evaluer') { a.attente = true; a.codes.has(x.c) || a.codes.set(x.c, { p: 0, m: 0, n: [] }); continue; }
          const c = a.codes.get(x.c) || { p: 0, m: 0, n: [] };
          if (x.m > 0 && x.p != null) { c.p += Number(x.p); c.m += Number(x.m); } else if (x.n) c.n.push(Number(x.n));
          a.codes.set(x.c, c); if (x.s === 'evaluation:prof') a.prof = true;
        }
        // 2. Traces historiques (toutes plateformes) : dernier résultat noté de chaque activité
        const evalCodes = new Set((D?.preuves || []).filter(x => x.e === id && /^evaluation/.test(x.s)).map(x => x.c));
        const traces = (H || []).filter(x => x.e === id && dans(x.d) && x.s !== 'visite').sort((a, b) => String(a.d).localeCompare(String(b.d)));
        for (const x of traces) {
          if (x.s === 'evaluation') {
            if (evalCodes.has(x.t)) continue;
            const a = prendre('eval:' + x.t, { titre: 'Positionnement ' + x.t, source: 'evaluation' }); plusRecent(a, x.d); a.origine.add('historique');
            if (x.p != null) a.codes.set(x.t, { p: 0, m: 0, n: [Number(x.p)] }); continue;
          }
          const s = x.s === 'simulation-profil' ? 'simulation-commande' : x.s;
          const a = prendre((s === 'jeu-3d' ? '3d' : s) + ':' + x.t, { titre: x.t, source: s, ref: x.t });
          plusRecent(a, x.d); a.essais++; a.origine.add('historique'); if (x.statut) a.statuts.add(x.statut);
          if (x.m > 0 && x.p != null) a.score = { p: Number(x.p), m: Number(x.m), d: x.d };
          if (x.s === 'exercice' && x.statut === 'submitted' && !(x.m > 0)) a.attente = true;
        }
        // 3. Compétences déduites du score pour les activités sans preuve par question
        for (const a of A.values()) {
          if (a.origine.has('preuves') || a.source === 'evaluation') continue;
          const codes = codesDe(a.source === '3d' ? 'jeu-3d' : a.source, a.ref);
          if (!codes.length) { a.sansCorrespondance = true; continue; }
          for (const c of codes) a.codes.set(c, a.score ? { p: a.score.p, m: a.score.m, n: [], deduit: true } : { p: 0, m: 0, n: [], deduit: true });
        }
        for (const a of A.values()) {
          if (!a.titre || a.titre === a.ref) a.titre = C().IDS?.[a.ref]?.t ? a.ref + ' · ' + C().IDS[a.ref].t : (a.titre || a.ref);
          a.niveaux = [...a.codes].map(([c, v]) => { const pct = pctDe(v); return { c, pct, n: pct == null ? 0 : niveau(pct), deduit: !!v.deduit }; }).sort((x, y) => ordre(x.c, y.c));
          if (!a.score) { let p = 0, m = 0; for (const v of a.codes.values()) if (v.m > 0) { p += v.p; m += v.m; } if (m > 0) a.score = { p, m }; }
        }
        return [...A.values()].sort((a, b) => String(b.date).localeCompare(String(a.date)));
      }
      /** Bilan CPro de la période : moyenne des niveaux d'activité, remplacée par l'évaluation du professeur puis par son positionnement du trimestre. */
      function bilanPeriode(id, L, fixes) {
        const R = new Map();
        for (const a of L) for (const x of a.niveaux) { if (x.pct == null) continue; const r = R.get(x.c) || { c: x.c, pcts: [], activites: [], prof: null, evalue: 0, estime: 0 }; r.pcts.push(x.pct); r.activites.push(a.titre); x.deduit ? r.estime++ : r.evalue++; R.set(x.c, r); }
        const [debut, fin] = bornes(periode);
        for (const x of D?.preuves || []) if (x.e === id && x.s === 'evaluation:prof' && jour(x.d) >= debut && jour(x.d) <= fin) { const r = R.get(x.c) || { c: x.c, pcts: [], activites: [], prof: null, evalue: 0, estime: 0 }; if (!r.prof || x.d > r.prof.d) r.prof = { n: Number(x.n), d: x.d }; R.set(x.c, r); }
        return [...R.values()].map(r => { const pct = r.pcts.length ? r.pcts.reduce((a, b) => a + b, 0) / r.pcts.length : null; const propose = pct == null ? 0 : niveau(pct); const fixe = Number(fixes?.[r.c]) || 0; return { ...r, pct, propose, fixe, retenu: fixe || r.prof?.n || propose }; }).sort((a, b) => ordre(a.c, b.c));
      }
      const court = c => { const t = lib(c); return t.length > 70 ? t.slice(0, 68) + '…' : t; };
      function proposer(e, L, Bp) {
        const notees = L.filter(a => a.score), moy = notees.length ? Math.round(notees.reduce((s, a) => s + a.score.p / a.score.m * 100, 0) / notees.length) : null;
        const forts = Bp.filter(x => x.retenu >= 3), faibles = Bp.filter(x => x.retenu && x.retenu <= 2);
        const T = { T1: 'Ce premier trimestre', T2: 'Ce deuxième trimestre', T3: 'Ce troisième trimestre', ANNEE: 'Cette année' }[periode];
        let t = `${T}, ${L.length} activité(s) ont été réalisées, dont ${notees.length} notée(s)${moy != null ? ` (résultat moyen indicatif : ${moy} %)` : ''}. `;
        if (forts.length) t += `Points d’appui : ${forts.slice(0, 3).map(x => x.c + ' (' + court(x.c).toLowerCase() + ')').join(' ; ')}. `;
        if (faibles.length) t += `À consolider : ${faibles.slice(0, 3).map(x => x.c + ' (' + court(x.c).toLowerCase() + ')').join(' ; ')}. `;
        if (!Bp.length) t += 'Les preuves sont encore insuffisantes pour positionner des compétences CPro. ';
        const att = L.filter(a => a.attente).length; if (att) t += `${att} copie(s) restent à corriger. `;
        return t + 'Conseil : ';
      }
      function enregistrement(e) { const k = periode + '-' + ANNEE; return (AP || []).find(x => x.e === e.id && x.periode === k) || null; }

      function portfolio(id) {
        const e = D?.eleves.find(x => x.id === id); if (!e) { zone.replaceChildren(el('p', 'Choisis un élève.')); return; }
        const [debut, fin] = bornes(periode), L = activites(id, debut, fin), rec = enregistrement(e), Bp = bilanPeriode(id, L, rec?.niveaux);
        const box = el('div', null, 'gpf');
        // en-tête et période
        const tete = el('div', null, 'gpf-tete'), choix = el('select');
        for (const [v, t] of [['T1', '1er trimestre'], ['T2', '2e trimestre'], ['T3', '3e trimestre'], ['ANNEE', 'Année complète']]) choix.append(new Option(t, v));
        choix.value = periode; choix.onchange = () => { periode = choix.value; portfolio(id); };
        const imprimer = el('button', '🖨 Imprimer ce portfolio'); imprimer.type = 'button'; imprimer.onclick = () => imprimerPortfolio(e, box);
        tete.append(el('h3', '📁 Portfolio de ' + e.nom + (e.identifiant ? ' · ' + e.identifiant : '')), el('label', 'Période '), choix, imprimer);
        const avant = depuis.value > debut ? el('p', `⚠ Les données sont chargées depuis le ${dfr(depuis.value)} : modifie « Depuis le » (au ${dfr(debut)}) pour couvrir toute la période.`, 'gpf-alerte') : null;
        // dates des trimestres
        const dates = el('details', null, 'gpf-dates'); dates.append(el('summary', `Dates des trimestres (période affichée : ${dfr(debut)} → ${dfr(fin)})`));
        const T = trims();
        T.forEach((t, i) => { const l = el('label', t[0] + ' du '), a = el('input'), b = el('input'); a.type = b.type = 'date'; a.value = t[1]; b.value = t[2]; a.onchange = b.onchange = () => { if (!a.value || !b.value || a.value > b.value) { alert('Dates invalides : la fin doit suivre le début.'); return; } T[i] = [t[0], a.value, b.value]; try { localStorage.setItem(CLE, JSON.stringify(T)); } catch {} rpc('gatl_t_trimestres_set', { p_dates: T }).catch(e => alert('Dates enregistrées sur cet ordinateur seulement : ' + (e?.message || 'serveur indisponible'))); portfolio(id); }; l.append(a, ' au ', b); dates.append(l); });
        const raz = el('button', 'Dates par défaut'); raz.type = 'button'; raz.onclick = () => { try { localStorage.removeItem(CLE); } catch {} rpc('gatl_t_trimestres_set', { p_dates: null }).catch(() => {}); portfolio(id); }; dates.append(raz, el('small', 'Réglage enregistré sur le serveur, commun à tous vos ordinateurs. Les dates par défaut suivent les vacances de la zone C.'));
        // chiffres clés
        const notees = L.filter(a => a.score), moy = notees.length ? Math.round(notees.reduce((s, a) => s + a.score.p / a.score.m * 100, 0) / notees.length) : null;
        const kpi = el('div', null, 'gpf-kpi');
        for (const [v, t] of [[L.length, 'activités'], [notees.length, 'notées'], [L.filter(a => a.attente).length, 'à corriger'], [Bp.length, 'compétences CPro'], [moy == null ? '—' : moy + ' %', 'résultat indicatif']]) { const k = el('div'); k.append(el('b', String(v)), el('span', t)); kpi.append(k); }
        box.append(tete); if (avant) box.append(avant); box.append(dates, kpi);

        // A. bilan du trimestre
        const sA = el('section', null, 'gpf-sec'); sA.append(el('h4', 'Bilan CPro de la période'));
        if (!Bp.length) sA.append(el('p', 'Aucune compétence ne peut encore être positionnée sur cette période : les activités réalisées ne sont pas notées ou ne sont reliées à aucune compétence.', 'subtle'));
        else {
          const t = el('table', null, 'cpfiche'); t.innerHTML = '<thead><tr><th>Compétence</th><th>Activités</th><th>Nature des preuves</th><th>Moyenne</th><th>Proposé</th><th>Positionnement du professeur</th><th>Appréciation</th></tr></thead>'; const tb = el('tbody');
          const selects = new Map();
          for (const x of Bp) {
            const tr = el('tr'), c0 = el('td'); c0.append(el('b', x.c + ' '), lib(x.c)); const act = el('td', String(x.activites.length)); act.title = [...new Set(x.activites)].join('\n');
            const s = el('select'); s.append(new Option('Proposition retenue', '0')); for (let n = 1; n <= 4; n++) s.append(new Option(n + ' · ' + NOMS[n], String(n))); s.value = String(x.fixe || 0); selects.set(x.c, s);
            const cs = el('td'); cs.append(s); if (x.prof && !x.fixe) cs.append(el('small', 'Évaluation du ' + dfr(x.prof.d) + ' : niveau ' + x.prof.n));
            const prop = el('td'); prop.append(badge(x.propose));
            const ap = el('td', APPR[x.retenu]); ap.prepend(badge(x.retenu), ' ');
            const nat = el('td', x.fixe ? 'Positionné par le professeur' : x.prof ? 'Évaluée par le professeur' : x.evalue ? (x.estime ? `Évaluée (${x.evalue}) + estimée (${x.estime})` : 'Évaluée question par question') : 'Estimée d’après une note globale', x.evalue || x.prof || x.fixe ? 'gpf-evalue' : 'gpf-estime');
            for (const v of [c0, act, nat, el('td', x.pct == null ? '—' : fr(x.pct) + ' %'), prop, cs, ap]) tr.append(v); tb.append(tr);
          }
          t.append(tb); const sc = el('div', null, 'scroll'); sc.append(t); sA.append(sc);
          sA._selects = selects;
        }
        // appréciation du professeur
        const zoneTexte = el('div', null, 'gpf-appr'), ta = el('textarea'); ta.rows = 4; ta.maxLength = 3000; ta.value = rec?.texte || ''; ta.placeholder = 'Appréciation du professeur pour la période…';
        const prop = el('button', '✎ Proposer une appréciation'), save = el('button', '💾 Enregistrer l’appréciation et les positionnements'), etat = el('small', rec ? 'Enregistré le ' + new Date(rec.maj).toLocaleString('fr-FR') : 'Pas encore enregistré.');
        prop.type = save.type = 'button';
        prop.onclick = () => { if (ta.value.trim() && !confirm('Remplacer le texte actuel par une proposition ?')) return; ta.value = proposer(e, L, Bp); ta.focus(); };
        save.onclick = async () => {
          if (AP == null) { alert('Enregistrement indisponible : ' + APerr); return; }
          const niveaux = {}; for (const [c, s] of sA._selects || []) if (Number(s.value)) niveaux[c] = Number(s.value);
          save.disabled = true; etat.textContent = 'Enregistrement…';
          try { const maj = await rpc('gatl_t_portfolio_appreciation_set', { p_student: e.id, p_periode: periode + '-' + ANNEE, p_texte: ta.value, p_niveaux: niveaux }); const k = periode + '-' + ANNEE; AP = AP.filter(x => !(x.e === e.id && x.periode === k)); AP.push({ e: e.id, periode: k, texte: ta.value, niveaux, maj }); portfolio(id); }
          catch (err) { etat.textContent = 'Échec : ' + (err?.message || 'réessaie.'); save.disabled = false; }
        };
        zoneTexte.append(el('h4', 'Appréciation du professeur · ' + choix.selectedOptions[0].text), ta, prop, save, etat);
        if (AP == null) zoneTexte.append(el('p', 'Enregistrement des appréciations indisponible sur cette base (' + APerr + ').', 'gpf-alerte'));
        sA.append(zoneTexte, el('p', 'Règle : le niveau proposé est la moyenne des résultats des activités de la période reliées à la compétence. Une évaluation du professeur remplace la proposition, et le positionnement choisi ci-dessus remplace les deux. Les niveaux « déduits » viennent du score global d’une activité reliée à la compétence : ce sont des indices, pas des validations.', 'subtle'));

        // B. activités
        const sB = el('section', null, 'gpf-sec'); sB.append(el('h4', `Activités et copies de la période (${L.length})`));
        if (!L.length) sB.append(el('p', 'Aucune activité enregistrée sur cette période.', 'subtle'));
        for (const a of L) {
          const d = el('details', null, 'gpf-act'); d.open = ouverts.has(a.cle); d.ontoggle = () => d.open ? ouverts.add(a.cle) : ouverts.delete(a.cle);
          const sm = el('summary'); sm.append(el('span', dfr(a.date), 'gpf-date'), el('span', NAT[a.source] || a.source, 'gpf-nat'), el('b', ' ' + a.titre + ' '));
          if (a.score) sm.append(el('span', fr(a.score.p) + ' / ' + fr(a.score.m) + ' (' + Math.round(a.score.p / a.score.m * 100) + ' %)', 'gpf-score'));
          else if (a.attente) sm.append(el('span', 'à corriger', 'gpf-score att'));
          else sm.append(el('span', [...a.statuts].map(x => ({ draft: 'brouillon', submitted: 'remis', abandoned: 'abandonné', repondu: 'répondu' }[x] || x)).join(', ') || '—', 'gpf-score muet'));
          const pastilles = el('span', null, 'gpf-past'); for (const x of a.niveaux) { const b = badge(x.n, `${x.c} · ${NOMS[x.n]}${x.pct != null ? ' · ' + Math.round(x.pct) + ' %' : ''}${x.deduit ? ' (déduit du score)' : ''}`); if (x.deduit) b.classList.add('deduit'); pastilles.append(b); }
          sm.append(pastilles); d.append(sm);
          const info = [];
          if (a.essais > 1) info.push(a.essais + ' tentatives (le dernier résultat noté est retenu)');
          if (a.prof) info.push('évaluation saisie par le professeur');
          info.push('source : ' + [...a.origine].map(o => o === 'preuves' ? 'points par question' : 'historique des plateformes').join(' + '));
          d.append(el('p', info.join(' · '), 'subtle'));
          if (a.niveaux.length) {
            const ul = el('ul', null, 'gpf-cp');
            for (const x of a.niveaux) { const li = el('li'); li.append(badge(x.n), ' ', el('b', x.c), ' ' + lib(x.c) + ' — ', x.pct == null ? 'résultat en attente de correction' : APPR[x.n] + ` (${Math.round(x.pct)} %${x.deduit ? ', déduit du score global' : ''})`); ul.append(li); }
            d.append(ul);
          } else d.append(el('p', a.sansCorrespondance ? 'Aucune compétence CPro reliée à cette activité : ajoute une correspondance en bas de page si elle en évalue une.' : 'Activité sans compétence CPro.', 'subtle'));
          sB.append(d);
        }
        const vues = (H || []).filter(x => x.e === id && x.s === 'visite' && jour(x.d) >= debut && jour(x.d) <= fin).length;
        if (vues) sB.append(el('p', `${vues} consultation(s) d’énoncés ou de modules sans production, non comptées.`, 'subtle'));
        sB.append(el('p', 'Légende : pastille pleine = compétence évaluée (points par question ou évaluation du professeur) · pastille en pointillés = niveau estimé d’après la note globale de l’activité.', 'subtle'));
        const sC = el('section', null, 'gpf-sec'); sC.append(el('h4', 'Portfolio rédigé par l’élève'));
        const pfa = PF.get(e.identifiant);
        if (!pfa) sC.append(el('p', 'L’élève n’a pas encore commencé son portfolio.', 'subtle'));
        else { sC.append(el('p', `Dernière modification le ${new Date(pfa.updated_at).toLocaleString('fr-FR')} · ${pfa.status === 'submitted' ? 'remis' : 'brouillon enregistré'}`, 'subtle')); const corps = el('div'); sC.append(corps); redige(pfa.id, corps); }
        box.append(sA, sB, sC); zone.replaceChildren(box);
      }
      const AUTO = ['Je découvre', 'J’y arrive avec de l’aide', 'J’y arrive seul', 'Je peux l’expliquer à un autre'];
      async function redige(id, corps) {
        corps.replaceChildren(el('p', 'Chargement du portfolio de l’élève…', 'subtle'));
        let a = PFcache.get(id); if (!a) { try { a = (await rpc('cel_t_attempt', { p_attempt: id }))?.attempt?.answers || {}; PFcache.set(id, a); } catch (err) { corps.replaceChildren(el('p', 'Portfolio illisible : ' + (err?.message || 'réessaie.'), 'gpf-alerte')); return; } }
        const champ = (t, v) => { if (!String(v || '').trim()) return null; const d = el('div', null, 'gpf-champ'); d.append(el('b', t), el('p', String(v))); return d; };
        const L = []; const P = a.profil || {};
        for (const [k, t] of [['presentation', 'Qui suis-je ?'], ['projet', 'Mon projet'], ['qualites', 'Mes qualités'], ['habilitations', 'Formations et habilitations']]) { const c = champ(t, P[k]); if (c) L.push(c); }
        const comp = Object.entries(a.competences || {}).sort(([x], [y]) => ordre(x, y));
        if (comp.length) { const ul = el('ul', null, 'gpf-cp'); for (const [c, o] of comp) { const li = el('li'); li.append(el('b', c + ' '), lib(c) + ' — autoévaluation : ' + (AUTO[(o.niveau || 0) - 1] || 'non renseignée') + (o.preuve ? ' · preuve : « ' + o.preuve + ' »' : '')); ul.append(li); } L.push(el('h5', 'Autoévaluation des compétences'), ul); }
        for (const m of a.missions || []) { const d = el('div', null, 'gpf-champ'); d.append(el('b', (m.titre || 'Mission') + (m.date ? ' · ' + m.date : ''))); for (const [k, t] of [['contexte', 'Contexte'], ['fait', 'Ce que j’ai fait'], ['appris', 'Ce que j’ai appris'], ['progres', 'À améliorer'], ['bilan150', 'Bilan (150 mots)']]) if (String(m[k] || '').trim()) d.append(el('p', t + ' : ' + m[k])); L.push(d); }
        for (const st of a.stages || []) { const c = champ('Période en entreprise', [st.entreprise, st.dates, st.taches].filter(Boolean).join(' · ')); if (c) L.push(c); }
        corps.replaceChildren(...(L.length ? L : [el('p', 'Portfolio commencé mais encore vide.', 'subtle')]));
      }
      function imprimerPortfolio(e, box) {
        const w = open('', '_blank'); if (!w) return alert('Autorise les fenêtres surgissantes pour imprimer.');
        const copie = box.cloneNode(true); copie.querySelectorAll('details').forEach(d => d.open = true); copie.querySelectorAll('button,.gpf-dates').forEach(b => b.remove());
        copie.querySelectorAll('select').forEach((s, i) => { const o = box.querySelectorAll('select')[i]; s.replaceWith(o?.selectedOptions[0]?.text || ''); });
        copie.querySelectorAll('textarea').forEach((t, i) => { const p = document.createElement('p'); p.textContent = box.querySelectorAll('textarea')[i]?.value || '—'; p.style.whiteSpace = 'pre-wrap'; t.replaceWith(p); });
        w.document.write(`<!doctype html><html lang="fr"><meta charset="utf-8"><title>Portfolio · ${e.nom.replace(/</g, '')}</title><style>body{font:12px system-ui;margin:10mm;color:#172d3b}h3{margin:0 0 6px}table{border-collapse:collapse;width:100%;margin:6px 0}td,th{border:1px solid #ccd;padding:3px 5px;text-align:left;vertical-align:top}small{display:block;color:#567}.cpb{display:inline-block;min-width:16px;padding:0 4px;border-radius:4px;color:#fff;font-weight:800;text-align:center;background:#b0bec5}.cpb.n1{background:#e53935}.cpb.n2{background:#fb8c00}.cpb.n3{background:#43a047}.cpb.n4{background:#1b5e20}.gpf-kpi{display:flex;gap:14px;margin:6px 0}.gpf-kpi b{display:block;font-size:16px}summary{list-style:none;font-weight:600}.gpf-act{border-bottom:1px solid #dde;padding:4px 0;break-inside:avoid}.gpf-date,.gpf-nat{margin-right:8px;color:#567}.gpf-past .cpb{margin-left:3px}</style><p><small>Château d’Épluches · Portfolio professeur · imprimé le ${new Date().toLocaleDateString('fr-FR')}</small></p>${copie.innerHTML}</html>`);
        w.document.close(); setTimeout(() => w.print(), 300);
      }
      return { portfolio, activites, bilanPeriode, bornes };
    })();
    window.GATLPortfolioProf = GP;

    csv.onclick = () => {
      if (!D) return; const codes = codesVus(), L = [['Eleve', 'Identifiant', ...codes, 'Estimation historique %', 'Activites notees', 'Copies sans note', 'Brouillons'].join(';')];
      for (const e of D.eleves) { const h = resumeH[e.id] || {}; L.push([e.nom, e.identifiant, ...codes.map(c => { const x = B[e.id]?.[c]; return x?.preuves.length ? (x.niveau + (x.valide ? ' valide' : '')) : x?.attente ? 'a corriger' : ''; }), h.moyenne ?? '', h.activites ?? 0, h.sansNote ?? 0, h.brouillons ?? 0].join(';')); }
      L.push(['Libellé', '', ...codes.map(c => lib(c).replace(/;/g, ',')), '', '', '', ''].join(';'));
      const a = document.createElement('a'); a.href = URL.createObjectURL(new Blob(['\ufeff' + L.join('\r\n')], { type: 'text/csv;charset=utf-8' }));
      a.download = 'bilan-cpro-' + (sel.selectedOptions[0]?.text.split(' · ')[0] || 'classe') + '-' + new Date().toISOString().slice(0, 10) + '.csv'; a.click(); setTimeout(() => URL.revokeObjectURL(a.href), 4000);
    };
    print.onclick = () => { const w = open('', '_blank'); if (!w) return alert('Autorise les fenêtres surgissantes pour imprimer.'); w.document.write(`<!doctype html><html lang="fr"><meta charset="utf-8"><title>Bilan CPro</title><style>body{font:12px system-ui;margin:10mm}table{border-collapse:collapse;width:100%;margin-bottom:10px}td,th{border:1px solid #ccd;padding:3px 5px;text-align:left}small{display:block;color:#567}.cpb{font-weight:800}button{all:unset}.scroll{overflow:visible}</style><h1>Bilan CPro · ${sel.selectedOptions[0]?.text || ''}</h1><p>${info.textContent}</p>${zone.innerHTML}<p>${regle.textContent}</p>${historique.innerHTML}</html>`); w.document.close(); setTimeout(() => w.print(), 300); };

    imp.onclick = () => fichier.click();
    fichier.onchange = async () => {
      const f = fichier.files[0]; fichier.value = ''; if (!f || !D) return;
      let data; try { data = JSON.parse(await f.text()); } catch { alert('Ce fichier n’est pas un bilan du plateau 3D.'); return; }
      if (data?.format !== 'gatl-cpro-plateau' || !Array.isArray(data.historique)) { alert('Ce fichier n’est pas un bilan exporté par le plateau technique 3D.'); return; }
      const lignes = data.historique.flatMap(h => Object.entries(h.c || {}).map(([code, [p, m]]) => ({ ref: h.id, titre: h.t, code, score: p, max: m, at: new Date(h.date).toISOString() })));
      const nom = String(data.eleve?.nom || '').toLowerCase().trim(), simple = v => v.normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase();
      const trouve = D.eleves.find(e => simple(e.nom) === simple(nom)) || D.eleves.find(e => nom && simple(e.nom).includes(simple(nom).split(/\s+/).pop()));
      const dlg = el('div', null, 'cpdetail'), choix = el('select'); for (const e of D.eleves) choix.append(new Option(e.nom, e.id)); if (trouve) choix.value = trouve.id;
      const ok = el('button', 'Importer'), non = el('button', 'Annuler'); ok.type = non.type = 'button';
      dlg.append(el('h3', 'Importer un bilan du plateau 3D'), el('p', `Fichier de « ${data.eleve?.nom || 'sans nom'} »${data.eleve?.classe ? ' (' + data.eleve.classe + ')' : ''} · ${data.historique.length} mission(s) · ${lignes.length} preuve(s). Vérifie l’élève avant d’importer.`), el('label', 'Élève '), choix, ok, non);
      non.onclick = () => dlg.remove();
      ok.onclick = async () => { ok.disabled = true; try { const n = await rpc('gatl_t_cpro_import', { p_student: choix.value, p_lignes: lignes }); dlg.replaceChildren(el('p', `✓ ${n} preuve(s) ajoutée(s)${n < lignes.length ? ` (${lignes.length - n} déjà importée(s) ou plus anciennes)` : ''}.`)); await charger(); } catch (e) { ok.disabled = false; alert('Import impossible : ' + (e?.message || '')); } };
      detail.replaceChildren(dlg); dlg.scrollIntoView({ behavior: 'smooth', block: 'nearest' });
    };
    vue.onchange = () => { eleve.hidden = !['eleve', 'portfolio'].includes(vue.value); scen.hidden = vue.value !== 'scenario'; dessiner(); };
    eleve.onchange = scen.onchange = dessiner; sel.onchange = depuis.onchange = maj.onclick = charger;
    if (!classes.length) { info.textContent = 'Aucune classe GATL active.'; return; }
    charger();
  }
  if (!document.getElementById('cpbilan-style')) {
    const st = document.createElement('style'); st.id = 'cpbilan-style';
    st.textContent = `.cpbarre{display:flex;flex-wrap:wrap;gap:8px;align-items:center}.cpmat{border-collapse:collapse;font-size:.92rem}.cpmat th,.cpmat td{border-bottom:1px solid #e3eaf1;padding:5px 6px;text-align:center;white-space:nowrap}.cpmat td:first-child{text-align:left;position:sticky;left:0;background:#fff}.cpmat th.bloc{background:#eef3f8;font-size:.8rem}.cpmat th.code{font:700 .78rem ui-monospace,Consolas,monospace;writing-mode:vertical-rl;transform:rotate(180deg);height:62px}.cpmat tr.pied td{font-weight:700;background:#f6f9fc}.cpmat small{display:block;color:#a35b00;font-size:.7rem}.clic{cursor:pointer}.clic:hover{background:#fff6ec}
.cpscen{margin:.3rem 0 .8rem;padding-left:1.4rem}.cpscen li{margin:.2rem 0}.cpscen small{color:#5d7080}.cptag{display:inline-block;background:#0f2a44;color:#fff;border-radius:5px;padding:0 5px;font-size:.8rem;font-weight:800}
.cpb{display:inline-grid;place-items:center;min-width:26px;height:22px;border-radius:6px;color:#fff;font-weight:800;font-size:.85rem;background:#b0bec5}.cpb.n1{background:#e53935}.cpb.n2{background:#fb8c00}.cpb.n3{background:#43a047}.cpb.n4{background:#1b5e20}.cpb.valide{outline:2px solid #0d47a1;outline-offset:1px}
.cpfiche{width:100%;border-collapse:collapse;margin-bottom:8px}.cpfiche td,.cpfiche th{border-bottom:1px solid #e3eaf1;padding:6px;text-align:left}.cpfiche small{display:block;color:#5d7080}.cpdetail{background:#fff;border:1px solid #d6e0ea;border-radius:12px;padding:12px;margin-top:12px}.cpdetail table{width:100%;border-collapse:collapse}.cpdetail td,.cpdetail th{border-bottom:1px solid #eef2f6;padding:5px;text-align:left}.cpcorr{margin-top:14px}.cpcorr td,.cpcorr th{padding:4px 6px;text-align:left}.lien{border:0;background:none;color:#0d628d;text-decoration:underline;cursor:pointer;font:inherit;padding:0}
.gpf-tete{display:flex;flex-wrap:wrap;gap:8px;align-items:center}.gpf-tete h3{flex:1 1 100%;margin:.4rem 0}.gpf-alerte{background:#fff4e5;border-left:4px solid #fb8c00;padding:6px 10px;border-radius:6px}.gpf-dates{margin:8px 0}.gpf-dates label{display:block;margin:4px 0}.gpf-dates small{display:block;color:#5d7080}.gpf-kpi{display:flex;flex-wrap:wrap;gap:10px;margin:10px 0}.gpf-kpi div{background:#eef6fb;border-radius:10px;padding:8px 14px;min-width:110px}.gpf-kpi b{display:block;font-size:1.35rem;color:#102e58}.gpf-kpi span{color:#5d7080;font-size:.85rem}.gpf-sec{border:1px solid #d6e0ea;border-radius:12px;padding:10px 14px;margin:12px 0;background:#fff}.gpf-sec h4{margin:.2rem 0 .6rem;color:#102e58}.gpf-sec select{max-width:220px}.gpf-appr{margin-top:10px;display:grid;gap:6px}.gpf-appr textarea{width:100%;font:inherit;padding:8px;border:1px solid #c9d6e2;border-radius:8px}.gpf-appr button{justify-self:start}.gpf-act{border-bottom:1px solid #eef2f6;padding:6px 0}.gpf-act summary{cursor:pointer;display:flex;flex-wrap:wrap;gap:6px;align-items:center}.gpf-date{color:#5d7080;font-size:.85rem;min-width:78px}.gpf-nat{background:#eef3f8;border-radius:6px;padding:0 6px;font-size:.8rem}.gpf-score{font-weight:700;color:#0d628d}.gpf-score.att{color:#a35b00}.gpf-score.muet{color:#8a9aa8;font-weight:400}.gpf-past{display:inline-flex;gap:3px;margin-left:auto}.gpf-cp{margin:.3rem 0;padding-left:1.1rem}.gpf-cp li{margin:.25rem 0}.cpb.deduit{opacity:.75;border:2px dashed #fff}.gpf-evalue{color:#1b5e20;font-weight:600}.gpf-estime{color:#a35b00}.gpf-champ{border-left:3px solid #d6e0ea;padding:2px 10px;margin:6px 0}.gpf-champ p{margin:.15rem 0;white-space:pre-wrap}.gpf-sec h5{margin:.6rem 0 .2rem}
@media (max-width:700px){.gpf-past{margin-left:0}.gpf-kpi div{min-width:90px}}`;
    document.head.append(st);
  }
  window.GATLCproBilan = { ouvrir, bilan };
})();
