'use strict';
/* RC8 · Compléments du tableau de bord professeur (chargés par plateforme-professeur.html).
   Le tableau de bord RC7.9 reste celui stocké en base (empreinte vérifiée) ; ce fichier ajoute :
   1. des étiquettes d'état exactes (fini « Démonstration seulement » ou case vide pour un dossier déjà en base) ;
   2. l'onglet « Entrepôt 3D · accès professeur » : ouverture libre du simulateur en mode test, sans compte élève ;
   3. l'onglet « Barèmes et CPRO automatiques » : contrôle des barèmes et des compétences proposables. */
(() => {
  const ETIQUETTE_EN_BASE = 'Enregistré en base · à vérifier en classe';
  // 1. Étiquettes ---------------------------------------------------------------------------
  window.rc8TestLabel = item => {
    if (!item?.test) return '';
    let cat = item.categorie;
    try { cat = window.ccCategory ? window.ccCategory(item) : cat; } catch {}
    if (cat === 'en-base' && (item.test === 'demonstration' || item.test === 'a-verifier')) return ETIQUETTE_EN_BASE;
    try { return ccData?.tests?.[item.test] || item.test; } catch { return item.test; }
  };
  function corrigerEtats() {
    const orig = window.ccCategory; if (!orig || orig.rc8) return;
    const wrap = function (item) {
      const c = orig(item);
      if (c === 'en-base' && !item.rc8) {
        item.rc8 = true;
        if (/démonstration|enregistrement en base à faire/i.test(item.etat || '')) item.etat = 'Enregistré en base · ouvrable par attribution';
        if (/démonstration|après enregistrement en base/i.test(item.dispo_eleves || '')) item.dispo_eleves = 'Sur attribution à la classe (portail élèves)';
        if (/après raccordement/i.test(item.corrige || '')) item.corrige = 'Corrigé et barème /20 en base (professeur seulement)';
        if (/^Non \(nouveau\)$/.test(item.visible_prof_publie || '')) item.visible_prof_publie = 'Oui · en base';
      }
      return c;
    };
    wrap.rc8 = true; window.ccCategory = wrap;
    try { if (ccData?.categories && !ccData.categories['en-base']) ccData.categories['en-base'] = 'Enregistré en base'; } catch {}
  }
  // 2 et 3. Onglets ---------------------------------------------------------------------------
  const el = (t, x, c) => { const e = document.createElement(t); if (x != null) e.textContent = x; if (c) e.className = c; return e; };
  const CAPR_MODULES = [
    ['CAPR-LIGNE95', 'Une journée sur la ligne 95', 'ligne-95.html'],
    ['CAPR-MOTS', 'Les bons mots', 'bons-mots.html'],
    ['CAPR-INFO', 'Info voyageurs', 'info-voyageurs.html'],
    ['CAPR-RECLAM', 'Client mécontent', 'client-mecontent.html']
  ];
  const isCapr = c => /^CAP[- ]|CAP\s*R|CAP\s+RELATION/i.test([c?.code,c?.label,c?.diploma].join(' '));
  function autoriserApercu() {
    try {
      const session = JSON.parse(sessionStorage.getItem('rc79-live-gatl-session-professeur') || 'null');
      if (session?.access_token) localStorage.setItem('gatl-mode-test-prof', JSON.stringify({token:session.access_token,exp:Date.now()+2*3600e3}));
    } catch {}
  }
  async function cartesCapr(host, cls) {
    host.dataset.caprClass = cls.id;
    host.replaceChildren(el('h3', 'Relation clientèle · CAP R'), el('p', 'Chargement des quatre exercices…'));
    let rules;
    try { rules = await rpc('gatl_t_activity_access', {p_class:cls.id}) || []; }
    catch (error) { host.lastChild.textContent = 'Accès indisponibles : ' + (error?.message || 'réessaie.'); return; }
    if (host.dataset.caprClass !== cls.id) return;
    const grid = el('div', null, 'cc-grid');
    for (const [id, title, page] of CAPR_MODULES) {
      const rule = rules.find(r => r.activity_id === id && r.scope === 'class');
      const card = el('article', null, 'cc-ex'); card.dataset.id = id;
      card.append(el('h4', title), el('p', id + ' · Relation clientèle · ' + (rule?.open_now ? 'Ouvert aux élèves' : 'Fermé aux élèves'), 'cc-meta'));
      const actions = el('div', null, 'cc-acts');
      const test = el('a', 'Tester'); test.href = 'modules-capr/' + page + '?prof=1'; test.target = '_blank'; test.rel = 'noopener'; test.onclick = autoriserApercu;
      actions.append(test);
      for (const [state, label] of [['ouvert','Ouvrir'],['ferme','Fermer']]) {
        const button = el('button', label); button.type = 'button'; button.disabled = rule?.state === state;
        button.onclick = async () => {
          button.disabled = true;
          try {
            await rpc('gatl_t_activity_access_set', {p_activity:id,p_class:cls.id,p_state:state,p_scope:'class',p_target:cls.id});
            await cartesCapr(host, cls);
          } catch (error) { button.disabled = false; alert('Enregistrement impossible : ' + (error?.message || 'réessaie.')); }
        };
        actions.append(button);
      }
      card.append(actions); grid.append(card);
    }
    host.replaceChildren(el('h3', 'Relation clientèle · CAP R · 4 exercices'), grid);
  }
  const RC8Prof = {
    caprCatalog(cls) {
      if (!isCapr(cls)) return false;
      const section = document.getElementById('catalogueComplet');
      section.querySelector('.section-top h2').textContent = 'Exercices CAP R · relation clientèle';
      section.querySelector('.cc-filters').hidden = true;
      section.querySelector('#ccModules').hidden = true;
      section.querySelector('#ccModuleView').hidden = true;
      for (const id of ['ccCounts','ccLegend','ccStatusLine','ccExportCsv']) document.getElementById(id).hidden = true;
      let host = document.getElementById('rc8CaprCatalog');
      if (!host) { host = el('div'); host.id = 'rc8CaprCatalog'; section.append(host); }
      host.hidden = false;
      cartesCapr(host, cls);
      return true;
    },
    restoreCatalog() {
      const section = document.getElementById('catalogueComplet');
      section.querySelector('.section-top h2').textContent = 'Catalogue des exercices GATL';
      section.querySelector('.cc-filters').hidden = false;
      for (const id of ['ccCounts','ccLegend','ccStatusLine','ccExportCsv']) document.getElementById(id).hidden = false;
      document.getElementById('rc8CaprCatalog')?.setAttribute('hidden', '');
    },
    caprInventory(cls) {
      if (!isCapr(cls)) return false;
      cartesCapr(document.getElementById('items'), cls);
      document.getElementById('assignmentHelp').textContent = 'Les quatre exercices CAP R sont réglables dans « Exercices CAP R ».';
      return true;
    },
    caprAssignments(cls) {
      if (!isCapr(cls)) return false;
      const section = document.getElementById('catalog');
      section.querySelector('h2').textContent = 'Ouvrir ou fermer les exercices CAP R';
      section.querySelectorAll(':scope > .row, :scope > label, :scope > h3, :scope > #assignments, :scope > details').forEach(e => e.hidden = true);
      document.getElementById('availabilityMode').value = 'all';
      this.caprInventory(cls);
      return true;
    },
    restoreAssignments() {
      const section = document.getElementById('catalog');
      section.querySelector('h2').textContent = 'Ouvrir ou fermer des exercices';
      section.querySelectorAll(':scope > .row, :scope > label, :scope > h3, :scope > #assignments, :scope > details').forEach(e => e.hidden = false);
    },
    catalogueVisible(item, cls) {
      if (!cls) return true;
      const code = String(cls.code || '').toUpperCase();
      const classes = String(item.classe || '').toLowerCase();
      if (/^2BACGTL[12]$/.test(code)) return /2nde gatl|2bacgtl[12]/i.test(classes);
      if (code === '1BACLOG' || /^1GATL/.test(code)) return /1re logistique|1baclog|1re gatl|1gatl/i.test(classes);
      return classes.includes(code.toLowerCase());
    },
    async capr() {
      const s = document.getElementById('rc8Capr'); if (!s) return;
      s.replaceChildren(el('h2', 'Exercices CAP R · relation clientèle'), el('p', 'Chargement des classes…'));
      const modules = CAPR_MODULES;
      try {
        const classes = (await rpc('cel_t_classes') || []).filter(c => !c.archived && isCapr(c));
        if (!classes.length) { s.lastChild.textContent = 'Aucune classe CAP R active dans ce compte.'; return; }
        const select = el('select');
        for (const c of classes) select.append(new Option(c.code + ' · ' + c.label, c.id));
        const info = el('p', '', 'subtle'), list = el('div');
        const preview = el('a', 'Tester les quatre modules'); preview.href = 'modules-capr/index.html?prof=1'; preview.target = '_blank'; preview.rel = 'noopener';
        preview.onclick = autoriserApercu;
        s.replaceChildren(el('h2', 'Exercices CAP R · relation clientèle'), el('label', 'Classe'), select, preview, info, list);
        const render = async () => {
          info.textContent = 'Lecture des accès…'; list.replaceChildren();
          try {
            const rules = await rpc('gatl_t_activity_access', {p_class: select.value}) || [];
            for (const [id, title, page] of modules) {
              const rule = rules.find(r => r.activity_id === id && r.scope === 'class');
              const row = el('div', null, 'card');
              row.append(el('strong', title), el('p', rule?.open_now ? 'Ouvert aux élèves' : 'Fermé aux élèves'));
              const test = el('a', 'Tester'); test.href = 'modules-capr/' + page + '?prof=1'; test.target = '_blank'; test.rel = 'noopener'; test.onclick = autoriserApercu; row.append(test);
              for (const [state, label] of [['ouvert','Ouvrir'],['ferme','Fermer']]) {
                const button = el('button', label); button.type = 'button'; button.disabled = rule?.state === state;
                button.onclick = async () => {
                  button.disabled = true; info.textContent = 'Enregistrement…';
                  try {
                    await rpc('gatl_t_activity_access_set', {p_activity:id,p_class:select.value,p_state:state,p_scope:'class',p_target:select.value});
                    await render();
                  } catch (error) { info.textContent = 'Enregistrement impossible : ' + (error?.message || 'réessaie.'); button.disabled = false; }
                };
                row.append(button);
              }
              list.append(row);
            }
            info.textContent = 'Accès mis à jour pour ' + select.selectedOptions[0].textContent + '.';
          } catch (error) { info.textContent = 'Lecture des accès impossible : ' + (error?.message || 'réessaie.'); }
        };
        select.onchange = render; await render();
      } catch (error) { s.lastChild.textContent = 'Chargement impossible : ' + (error?.message || 'réessaie.'); }
    },
    entrepot() {
      const s = document.getElementById('rc8Entrepot'); if (!s || s.dataset.pret) return; s.dataset.pret = '1';
      s.append(el('h2', 'Entrepôt 3D'),
        el('p', 'Ouvre le simulateur en mode test professeur : sans compte élève, à toute heure, en démonstration (rien n’est enregistré dans les notes). Le guide de prise en main du simulateur (déplacements, EPI, scanner, prise, levage, transport, dépose, confirmation WMS) s’affiche à l’écran. L’accès est vérifié par ta session professeur pendant 2 heures.', 'subtle'));
      const liens = [
        ['Tester l’entrepôt 3D (choix libre des missions)', 'demo-chateau-3d/test-professeur.html'],
        ['Entrepôt 3D complet (version historique)', 'demo-chateau-3d/entrepot.html?demo=1&prof=1']
      ];
      const ul = el('ul');
      const autoriser = () => {
        let token = null; try { token = sessionStorage.getItem('rc79-live-gatl-plateforme-prof') || JSON.parse(sessionStorage.getItem('rc79-live-gatl-session-professeur') || 'null')?.access_token; } catch {}
        try { if (token) localStorage.setItem('gatl-mode-test-prof', JSON.stringify({ token, exp: Date.now() + 2 * 3600e3 })); } catch {}
      };
      for (const [t, h] of liens) { const li = el('li'), a = el('a', t); a.href = h; a.addEventListener('click', autoriser); li.append(a); ul.append(li); }
      s.append(ul, el('p', 'Les élèves ne voient l’entrepôt 3D que dans son propre module, selon tes ouvertures. Il n’est jamais ajouté automatiquement à un devoir.', 'subtle'));
    },
    magasin() {
      const s = document.getElementById('rc8Magasin'); if (!s || s.dataset.pret) return; s.dataset.pret = '1';
      s.append(el('h2', 'Magasin 3D'), el('p', 'Le magasin 3D sera disponible ici après son intégration.', 'subtle'));
    },
    async bareme() {
      const s = document.getElementById('rc8Bareme'); if (!s) return;
      s.replaceChildren(el('h2', 'Barèmes et CPRO automatiques'),
        el('p', 'Une compétence n’est proposée automatiquement à la remise que si elle repose sur au moins 2 questions objectivables et 3 points. Sinon elle reste « à évaluer par le professeur ». Ta validation remplace toujours la proposition.', 'subtle'),
        el('p', 'Chargement…'));
      let lignes = [];
      try { lignes = await rpc('gatl_t_bareme_audit'); }
      catch (e) { s.lastChild.textContent = 'Contrôle indisponible sur cette base (fonction gatl_t_bareme_audit à installer).'; return; }
      const t = el('table'), th = el('thead'), tb = el('tbody');
      th.innerHTML = '<tr><th>Exercice</th><th>Barème</th><th>Questions</th><th>Proposition automatique</th><th>À évaluer par le professeur</th><th>Alerte</th></tr>';
      for (const r of lignes || []) {
        const tr = el('tr'), comp = Object.entries(r.competences || {});
        const auto = comp.filter(([, v]) => v.suffisant).map(([c, v]) => `${c} (${v.items} q · ${v.max} pts)`).join(', ');
        const prof = comp.filter(([, v]) => !v.suffisant).map(([c]) => c).join(', ');
        const alerte = [r.questions_sans_corrige?.length ? 'corrigé absent ou non relié aux questions' : '', Number(r.points_total) !== 20 ? 'barème sur ' + r.points_total : ''].filter(Boolean).join(' · ');
        for (const v of [r.mission_id + ' · ' + (r.titre || ''), r.points_total, r.questions, auto || '—', prof || '—', alerte || 'OK']) tr.append(el('td', String(v)));
        if (alerte) tr.style.background = '#fff2df';
        tb.append(tr);
      }
      t.append(th, tb); const sc = el('div', null, 'scroll'); sc.append(t); s.lastChild.replaceWith(sc);
    }
  };
  window.RC8Prof = RC8Prof;
  // L'onglet Entrepôt 3D appartient à la section Exercices de la barre latérale.
  function boutons3D() {
    const tabs = document.getElementById('tabs');
    if (!tabs) return;
    const entree = [...tabs.querySelectorAll('button')].find(b => /Entrepôt 3D/.test(b.textContent));
    const capr = [...tabs.querySelectorAll('button')].find(b => /Exercices CAP R/.test(b.textContent));
    const magasin = [...tabs.querySelectorAll('button')].find(b => /Magasin 3D/.test(b.textContent));
    const modules = [...tabs.querySelectorAll('button')].find(b => /Modules et corrigés/.test(b.textContent));
    if (entree && modules) modules.after(entree);
    if (magasin && entree) entree.after(magasin);
    if (capr && modules) modules.after(capr);
    document.getElementById('rc8-tester-3d')?.remove();
    tabs.querySelectorAll('.rc8-tester-3d').forEach(lien => lien.remove());
  }
  addEventListener('DOMContentLoaded', boutons3D); addEventListener('load', boutons3D);
  addEventListener('DOMContentLoaded', corrigerEtats);
  addEventListener('load', corrigerEtats);
})();
