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
  const SOURCES = { exercice: 'Exercice', '3d': 'Entrepôt 3D', quiz: 'Quiz', plateau: 'Plateau 3D (import)', 'evaluation:auto': 'Évaluation automatique', 'evaluation:prof': 'Évaluation du professeur', a_evaluer: 'Rendu, à corriger' };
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
    const depuis = el('input'); depuis.type = 'date'; depuis.value = '2026-10-01';
    const vue = el('select'); for (const [v, t] of [['classe', 'Toute la classe'], ['eleve', 'Un élève'], ['scenario', 'Par scénario']]) vue.append(new Option(t, v));
    const eleve = el('select'); eleve.hidden = true;
    const scen = el('select'); scen.hidden = true; scen.title = 'Scénario';
    const maj = el('button', '↻ Actualiser'), csv = el('button', '⬇ Export CSV'), imp = el('button', '⬆ Importer un bilan du plateau 3D'), print = el('button', '🖨 Imprimer');
    for (const b of [maj, csv, imp, print]) b.type = 'button';
    const fichier = el('input'); fichier.type = 'file'; fichier.accept = '.json,application/json'; fichier.hidden = true;
    const barre = el('div', null, 'cpbarre'); barre.append(el('label', 'Classe'), sel, el('label', 'Depuis le'), depuis, vue, eleve, scen, maj, csv, imp, print, fichier);
    const info = el('p', '', 'subtle'), zone = el('div'), detail = el('div'), historique = el('div'), corr = el('details', null, 'cpcorr');
    const regle = el('p', 'Niveau proposé : moyenne des trois dernières preuves notées de la compétence (moins de 40 % → 1 · 40 à 69 % → 2 · 70 à 89 % → 3 · 90 % et plus → 4). Une évaluation saisie par le professeur remplace la proposition. Une copie rendue mais pas encore corrigée apparaît comme « à corriger » sans compter dans le niveau.', 'subtle');
    s.replaceChildren(el('h2', '🎯 Bilan CPro · toutes les plateformes'), barre, info, zone, detail, regle, historique, corr);
    let D = null, B = {}, H = [], resumeH = {};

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
    };
    const codesVus = () => [...new Set((D?.preuves || []).map(x => x.c))].sort(ordre);

    function dessiner() {
      detail.replaceChildren();
      if (!D) return;
      vue.value === 'eleve' ? fiche(eleve.value) : vue.value === 'scenario' ? scenario(scen.value) : matrice();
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
      box.append(el('h3', e.nom + (e.identifiant ? ' · ' + e.identifiant : '')), resume);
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
        for (const v of [el('td', { mission: 'Exercice', jeu: 'Entrepôt 3D', quiz: 'Quiz' }[m.source] || m.source), el('td', m.ref), td, tdb]) tr.append(v); tb.append(tr);
      }
      t.append(tb); corr.append(el('p', 'Les exercices qui portent déjà leurs codes (par question ou dans leur fiche) les utilisent directement. Ici, tu règles les autres : sépare les codes par un espace.', 'subtle'), t);
    }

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
    vue.onchange = () => { eleve.hidden = vue.value !== 'eleve'; scen.hidden = vue.value !== 'scenario'; dessiner(); };
    eleve.onchange = scen.onchange = dessiner; sel.onchange = depuis.onchange = maj.onclick = charger;
    if (!classes.length) { info.textContent = 'Aucune classe GATL active.'; return; }
    charger();
  }
  if (!document.getElementById('cpbilan-style')) {
    const st = document.createElement('style'); st.id = 'cpbilan-style';
    st.textContent = `.cpbarre{display:flex;flex-wrap:wrap;gap:8px;align-items:center}.cpmat{border-collapse:collapse;font-size:.92rem}.cpmat th,.cpmat td{border-bottom:1px solid #e3eaf1;padding:5px 6px;text-align:center;white-space:nowrap}.cpmat td:first-child{text-align:left;position:sticky;left:0;background:#fff}.cpmat th.bloc{background:#eef3f8;font-size:.8rem}.cpmat th.code{font:700 .78rem ui-monospace,Consolas,monospace;writing-mode:vertical-rl;transform:rotate(180deg);height:62px}.cpmat tr.pied td{font-weight:700;background:#f6f9fc}.cpmat small{display:block;color:#a35b00;font-size:.7rem}.clic{cursor:pointer}.clic:hover{background:#fff6ec}
.cpscen{margin:.3rem 0 .8rem;padding-left:1.4rem}.cpscen li{margin:.2rem 0}.cpscen small{color:#5d7080}.cptag{display:inline-block;background:#0f2a44;color:#fff;border-radius:5px;padding:0 5px;font-size:.8rem;font-weight:800}
.cpb{display:inline-grid;place-items:center;min-width:26px;height:22px;border-radius:6px;color:#fff;font-weight:800;font-size:.85rem;background:#b0bec5}.cpb.n1{background:#e53935}.cpb.n2{background:#fb8c00}.cpb.n3{background:#43a047}.cpb.n4{background:#1b5e20}.cpb.valide{outline:2px solid #0d47a1;outline-offset:1px}
.cpfiche{width:100%;border-collapse:collapse;margin-bottom:8px}.cpfiche td,.cpfiche th{border-bottom:1px solid #e3eaf1;padding:6px;text-align:left}.cpfiche small{display:block;color:#5d7080}.cpdetail{background:#fff;border:1px solid #d6e0ea;border-radius:12px;padding:12px;margin-top:12px}.cpdetail table{width:100%;border-collapse:collapse}.cpdetail td,.cpdetail th{border-bottom:1px solid #eef2f6;padding:5px;text-align:left}.cpcorr{margin-top:14px}.cpcorr td,.cpcorr th{padding:4px 6px;text-align:left}.lien{border:0;background:none;color:#0d628d;text-decoration:underline;cursor:pointer;font:inherit;padding:0}`;
    document.head.append(st);
  }
  window.GATLCproBilan = { ouvrir, bilan };
})();
