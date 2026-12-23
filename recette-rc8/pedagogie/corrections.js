/* RC9 lot 4 · Diffusion des corrections après remise définitive.
   Professeur : onglet « ✅ Corrections » (choisir, par classe et par mission, quand corrigé et explications deviennent visibles).
   Élève : « Ma correction » sous une copie remise, seulement si le professeur l'a ouverte.
   Par défaut rien n'est visible. Les corrigés ne sont jamais dans ce fichier : le serveur les envoie
   (gatl_s_correction) uniquement à un élève dont la copie est remise et dont la classe a reçu l'ouverture. */
(() => {
  'use strict';
  const esc = v => String(v ?? '').replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
  const MODES = [
    ['ferme', 'Fermée', 'Aucun élève ne voit la correction (réglage par défaut).'],
    ['ouvert', 'Ouverte maintenant', 'Visible tout de suite pour chaque élève dont la copie est remise. Conseillé pour un devoir sur table, une fois toutes les copies ramassées.'],
    ['date', 'Ouverte à une date', 'Visible à la date choisie, seulement pour les copies remises.'],
    ['apres_remise', 'Dès la remise de chaque copie', 'Chaque élève voit sa correction dès qu’il remet. Déconseillé pour un devoir sur table : un élève peut la montrer à ceux qui composent encore.'],
  ];
  const libMode = m => (MODES.find(x => x[0] === m) || MODES[0])[1];
  const css = `
  .gc-wrap{font:15px/1.45 system-ui,Segoe UI,Arial,sans-serif;color:#102a43}
  .gc-wrap h2{margin:.2em 0 .4em} .gc-note{background:#eef4fb;border-left:4px solid #16324f;padding:.6em .8em;border-radius:6px;margin:.6em 0}
  .gc-warn{background:#fff4e5;border-left:4px solid #ee7d1f;padding:.5em .8em;border-radius:6px;margin:.4em 0;font-size:14px}
  .gc-table{width:100%;border-collapse:collapse;margin-top:.6em} .gc-table th,.gc-table td{border-bottom:1px solid #d9e2ec;padding:.45em .4em;text-align:left;vertical-align:top}
  .gc-table th{background:#16324f;color:#fff;font-weight:600} .gc-badge{display:inline-block;padding:.1em .5em;border-radius:99px;font-size:12px;font-weight:700}
  .gc-ferme{background:#e3e8ef;color:#334e68} .gc-ouvert{background:#d9f2e3;color:#14532d} .gc-date{background:#e0ecff;color:#1e3a8a} .gc-apres_remise{background:#fff1d6;color:#7a4b00}
  .gc-dst{background:#16324f;color:#fff;margin-left:.4em} .gc-wrap select,.gc-wrap input,.gc-wrap button{font:inherit;padding:.35em .5em;border-radius:6px;border:1px solid #9fb3c8}
  .gc-wrap button{background:#ee7d1f;color:#fff;border:0;font-weight:700;cursor:pointer;min-height:36px} .gc-wrap button[disabled]{opacity:.5;cursor:default}
  .gc-q{border:1px solid #d9e2ec;border-radius:10px;padding:.7em .9em;margin:.6em 0;background:#fff} .gc-q h4{margin:0 0 .3em;font-size:15px}
  .gc-row{display:grid;grid-template-columns:160px 1fr;gap:.2em .8em;font-size:14px} .gc-row b{color:#486581;font-weight:600}
  .gc-pts{float:right;font-weight:800} .gc-ok{color:#15803d} .gc-ko{color:#b42318} .gc-mi{color:#b45309}
  .gc-expl{background:#f0f7ff;border-radius:6px;padding:.45em .6em;margin-top:.4em;font-size:14px}
  .gc-finale{background:#e7f4ea;border-left:4px solid #1e8a4c;padding:8px 10px;border-radius:6px}
  .gc-attente{background:#fff5e2;border-left:4px solid #b86e00;padding:8px 10px;border-radius:6px}
  .gc-petit{font-size:.9em;color:#4a5b6b}
  @media (max-width:820px){.gc-row{grid-template-columns:1fr}.gc-table{font-size:13px}}`;
  const style = () => { if (!document.getElementById('gc-style')) { const s = document.createElement('style'); s.id = 'gc-style'; s.textContent = css; document.head.append(s); } };

  // ------------------------------------------------------------------ professeur
  async function ouvrir(section, rpc) {
    style(); section.innerHTML = `<div class="gc-wrap"><h2>✅ Corrections après remise</h2>
      <p class="gc-note">Par défaut, <b>aucune correction n’est visible</b>. Pour chaque mission, choisis quand tes élèves verront le corrigé, leurs points par question et les explications.
      Dans tous les cas, seul un élève dont la copie est <b>définitivement remise</b> peut la voir.</p>
      <label>Classe <select id="gc-classe"><option>Chargement…</option></select></label><div id="gc-liste"></div></div>`;
    const sel = section.querySelector('#gc-classe'), liste = section.querySelector('#gc-liste');
    let classes = [];
    try { classes = (await rpc('cel_t_classes') || []).filter(c => !c.archived); }
    catch (e) { liste.innerHTML = `<p class="gc-warn">Classes indisponibles : ${esc(e.message || 'réessaie')}</p>`; return; }
    sel.innerHTML = classes.map(c => `<option value="${esc(c.id)}">${esc(c.label || c.name || c.code || c.id)}</option>`).join('');
    let generation = 0;
    const charger = async () => {
      const classe = sel.value, courant = ++generation;
      liste.innerHTML = '<p>Chargement…</p>'; let L;
      try { L = await rpc('gatl_t_corrections', { p_class: classe }); }
      catch (e) { if (courant !== generation) return; liste.innerHTML = `<p class="gc-warn">Liste indisponible : ${esc(e.message || '')}. La migration 15 est-elle appliquée sur cette base ?</p>`; return; }
      if (courant !== generation || sel.value !== classe) return;
      if (!L?.length) { liste.innerHTML = '<p>Aucune mission pour cette classe.</p>'; return; }
      liste.innerHTML = `<table class="gc-table"><thead><tr><th>Mission</th><th>Copies</th><th>Correction</th><th>Changer</th></tr></thead><tbody>${L.map((m, i) => `
        <tr><td><b>${esc(m.mission)}</b>${m.dst ? '<span class="gc-badge gc-dst">Devoir sur table</span>' : ''}<br>${esc(m.titre)}</td>
        <td>${m.remises} remise(s)${m.en_cours ? `<br><span class="gc-mi">${m.en_cours} en cours</span>` : ''}</td>
        <td><span class="gc-badge gc-${esc(m.mode)}">${esc(libMode(m.mode))}</span>${m.mode === 'date' && m.ouvre_le ? `<br>le ${esc(new Date(m.ouvre_le).toLocaleString('fr-FR', { dateStyle: 'short', timeStyle: 'short' }))}` : ''}</td>
        <td><select data-i="${i}">${MODES.map(([v, l]) => `<option value="${v}" ${v === m.mode ? 'selected' : ''}>${l}</option>`).join('')}</select>
          <input type="datetime-local" data-d="${i}" hidden> <button type="button" data-ok="${i}">Appliquer</button><div data-w="${i}"></div></td></tr>`).join('')}</tbody></table>`;
      liste.querySelectorAll('select[data-i]').forEach(s => s.onchange = () => {
        const i = s.dataset.i, m = L[i], w = liste.querySelector(`[data-w="${i}"]`);
        liste.querySelector(`[data-d="${i}"]`).hidden = s.value !== 'date';
        w.innerHTML = (m.dst && s.value === 'apres_remise') ? `<p class="gc-warn">${esc(MODES[3][2])}</p>` : (m.en_cours && s.value === 'ouvert') ? `<p class="gc-warn">${m.en_cours} copie(s) encore en cours : ces élèves ne verront rien tant qu’ils n’ont pas remis, mais ceux qui ont remis pourront leur montrer.</p>` : '';
      });
      liste.querySelectorAll('button[data-ok]').forEach(b => b.onclick = async () => {
        if (courant !== generation || sel.value !== classe) return;
        const i = b.dataset.ok, m = L[i], mode = liste.querySelector(`select[data-i="${i}"]`).value, d = liste.querySelector(`[data-d="${i}"]`).value;
        if (mode === 'date' && !d) { alert('Choisis la date d’ouverture.'); return; }
        if (mode !== 'ferme' && !confirm(`${m.mission} : « ${libMode(mode)} ».\n${(MODES.find(x => x[0] === mode) || [])[2] || ''}\n\nConfirmer ?`)) return;
        b.disabled = true;
        try { await rpc('cel_t_corrige_access_set', { p_class: classe, p_mission: m.mission, p_mode: mode, p_opens_at: mode === 'date' ? new Date(d).toISOString() : null }); if (courant === generation && sel.value === classe) await charger(); }
        catch (e) { b.disabled = false; alert('Réglage refusé : ' + (e.message || 'réessaie')); }
      });
    };
    sel.onchange = charger; await charger();
  }

  // ------------------------------------------------------------------ élève
  const texte = (v, q) => {
    if (v == null || v === '') return '<i>(sans réponse)</i>';
    const lib = x => (q?.options || []).find(o => (o.v ?? o.value ?? o) === x)?.label ?? x;
    if (Array.isArray(v)) return v.map(x => esc(lib(x))).join(q?.type === 'order' ? ' → ' : ', ');
    if (typeof v === 'object') { // tableau : intitulés de l'énoncé (cellules de texte de la ligne), dans l'ordre des lignes
      const val = x => esc(x && typeof x === 'object' ? (x.value ?? JSON.stringify(x)) : x), vus = new Set(), li = [];
      (q?.rows || []).forEach(r => { if (!Array.isArray(r)) return; const lab = r.filter(c => typeof c === 'string').join(' · ');
        r.forEach(c => { if (c && typeof c === 'object' && c.input && c.input in v) { vus.add(c.input); li.push(`<li>${esc(lab || c.input)} : <b>${val(v[c.input])}</b></li>`); } }); });
      Object.entries(v).forEach(([k, x]) => { if (!vus.has(k)) li.push(`<li>${esc(k)} : <b>${val(x)}</b></li>`); });
      return '<ul style="margin:0;padding-left:1.1em">' + li.join('') + '</ul>'; }
    return esc(lib(v));
  };
  async function eleve(parent, rpc, token, mission, enonce, noteFinale, version) {
    style(); if (!parent || document.getElementById('gc-eleve')) return;
    let d;
    // La correction doit porter sur la copie de la version ouverte, et non sur la plus récente.
    const parametres = { p_token: token, p_mission: mission };
    if (Number.isInteger(Number(version))) parametres.p_version = Number(version);
    try { d = await rpc('gatl_s_correction', parametres); } catch { return; }
    const box = document.createElement('section'); box.id = 'gc-eleve'; box.className = 'gc-wrap paginated';
    if (!d?.visible) { box.innerHTML = `<h2>Ma correction</h2><p class="gc-note">${esc(d?.message || 'Ton professeur n’a pas encore ouvert la correction.')}</p>`; parent.append(box); return; }
    // L'énoncé déjà chargé dans la page donne les intitulés de lignes et de colonnes des tableaux.
    const parId = {}; (enonce?.steps || []).forEach(st => (st.questions || []).forEach(x => { parId[x.id] = x; }));
    d.questions.forEach(q => { const e = parId[q.id]; if (e) { q.rows = e.rows || q.rows; q.columns = e.columns; q.options = e.options || q.options; } });
    const tot = d.questions.reduce((s, q) => s + Number(q.points || 0), 0), max = d.questions.reduce((s, q) => s + Number(q.max || 0), 0);
    // Le total provisoire ne doit pas se mesurer sur des points que la machine ne peut pas attribuer.
    const maxAuto = d.questions.reduce((s, q) => s + (q.manuelle ? 0 : Number(q.max || 0)), 0);
    const maxManuel = max - maxAuto;
    // Deux résultats bien distincts : le calcul automatique, provisoire, et la note du professeur, définitive.
    const bloc_note = noteFinale && noteFinale.score != null
      ? `<p class="gc-note gc-finale">✅ Note finale de ton professeur : <b>${Number(noteFinale.score).toLocaleString('fr-FR')} / ${Number(noteFinale.max).toLocaleString('fr-FR')}</b>${noteFinale.comment ? ' · ' + esc(noteFinale.comment) : ''}<br><span class="gc-petit">C’est cette note qui compte. Elle tient compte de tes réponses rédigées.</span></p>`
      : `<p class="gc-note gc-attente">⏳ Ton professeur n’a pas encore publié de note finale pour cette copie.</p>`;
    box.innerHTML = `<h2>Ma correction</h2><p class="gc-note">Résultat automatique provisoire : <b>${tot.toLocaleString('fr-FR')} / ${maxAuto.toLocaleString('fr-FR')}</b> sur les réponses corrigées par la machine.${maxManuel > 0 ? `<br><span class="gc-petit">S’y ajoutent <b>${maxManuel.toLocaleString('fr-FR')} point(s)</b> pour les réponses rédigées, que ton professeur note lui-même. Barème total de l’exercice : ${max.toLocaleString('fr-FR')} points.</span>` : ''}</p>${bloc_note}
      ${d.questions.map(q => { const c = q.manuelle ? 'gc-mi' : Number(q.points) >= Number(q.max) ? 'gc-ok' : Number(q.points) > 0 ? 'gc-mi' : 'gc-ko';
        return `<div class="gc-q"><span class="gc-pts ${c}">${q.manuelle ? 'à corriger par le professeur' : `${Number(q.points).toLocaleString('fr-FR')} / ${Number(q.max).toLocaleString('fr-FR')}`}</span>
        <h4>${esc(q.titre_etape || '')} · ${esc(q.question || q.id)}</h4><div class="gc-row"><b>Ta réponse</b><span>${texte(q.ta_reponse, q)}</span>
        <b>${q.manuelle ? 'Exemple attendu' : 'Réponse attendue'}</b><span>${q.manuelle && (q.attendu == null || (Array.isArray(q.attendu) && !q.attendu.length)) ? '<i>Ton professeur corrige cette réponse rédigée et te donnera son commentaire.</i>' : texte(q.attendu, q)}</span></div>${q.explication ? `<div class="gc-expl">💡 ${esc(q.explication)}</div>` : ''}</div>`; }).join('')}
      ${(d.aides || []).length ? `<details><summary>Les méthodes à retenir</summary><ul>${d.aides.map(h => `<li><b>${esc(h[0])}</b> : ${esc(h.slice(1).join(' '))}</li>`).join('')}</ul></details>` : ''}`;
    parent.append(box);
  }
  window.GATLCorrections = { ouvrir, eleve };
})();
