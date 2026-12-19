'use strict';
/* RC9 · Correction assistée des copies papier (devoirs sur table, exercices imprimés).
   Le professeur affiche la copie scannée ou photographiée (le fichier reste sur son ordinateur : rien n'est envoyé),
   lit le corrigé et le barème question par question, saisit éventuellement la réponse lue pour obtenir une proposition
   de points (mêmes règles de réussite partielle que la correction en ligne), valide ou ajuste, puis enregistre :
   note sur 20 + niveaux CPro par compétence (gatl_t_grade_set, origine « copie papier »).
   La reconnaissance automatique de l'écriture n'est pas réalisée : le professeur reste seul juge. */
(() => {
  const el = (t, x, c) => { const e = document.createElement(t); if (x != null) e.textContent = x; if (c) e.className = c; return e; };
  const C = () => window.CPRO || {};
  const norm = v => String(v ?? '').normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase().replace(/\s+/g, ' ').trim();
  const num = v => { const n = Number(String(v ?? '').replace(/\s/g, '').replace(',', '.')); return Number.isFinite(n) ? n : NaN; };
  const fr = v => String(Math.round(v * 100) / 100).replace('.', ',');
  const niveau = p => { try { const n = C().niveauDepuisPct?.(p); if (n != null && n !== 'NE') return Number(n); } catch {} return p >= 90 ? 4 : p >= 70 ? 3 : p >= 40 ? 2 : 1; };
  const NOMS = ['Non évalué', 'Maîtrise insuffisante', 'Maîtrise fragile', 'Maîtrise satisfaisante', 'Très bonne maîtrise'];

  /** Proposition de points à partir de la réponse lue sur la copie (mêmes règles que cel__score_item, RC9). */
  function proposer(k, lu) {
    const pts = Number(k.points ?? 1), tol = Number(k.tol ?? 0);
    if (lu == null || String(lu).trim() === '') return null;
    if (k.type === 'number') { const a = num(lu), v = Number(k.value); if (!Number.isFinite(a)) return 0; if (Math.abs(a - v) <= tol) return pts; if (!k.strict && v && Math.abs(a - v) <= Math.max(tol * 2, Math.abs(v) * .02)) return pts / 2; return 0; }
    if (k.type === 'choice') return norm(lu) === norm(k.value) ? pts : 0;
    if (k.type === 'multi') { const L = String(lu).split(/[,;\s]+/).map(norm).filter(Boolean), V = (k.values || []).map(norm); const g = L.filter(x => V.includes(x)).length, b = L.length - g; return b >= V.length ? 0 : Math.max(0, (g - .5 * b) / Math.max(V.length, 1)) * pts; }
    if (k.type === 'text' && Array.isArray(k.keywords) && k.keywords.length) { const t = norm(lu); return k.keywords.filter(g => [].concat(g).some(w => t.includes(norm(w)))).length / k.keywords.length * pts; }
    return null;
  }
  const libOpt = (q, v) => (q?.options || []).find(o => String(o.v ?? o.value) === String(v))?.label || v;
  const attendu = (k, q) => k.type === 'number' ? fr(Number(k.value)) + (k.tol ? ' (± ' + fr(Number(k.tol)) + ')' : '')
    : k.type === 'choice' ? libOpt(q, k.value) : k.type === 'multi' ? (k.values || []).map(v => libOpt(q, v)).join(' · ')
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
    vue.append(el('p', 'Choisissez un fichier (photo ou PDF de la copie).', 'subtle'));
    fichier.onchange = () => {
      const f = fichier.files[0]; if (!f) return; if (url) URL.revokeObjectURL(url); url = URL.createObjectURL(f); vue.replaceChildren();
      if (f.type === 'application/pdf') { const o = el('iframe'); o.src = url; o.title = 'Copie'; vue.append(o); }
      else { const img = el('img'); img.src = url; img.alt = 'Copie de l’élève'; let r = 0, z = 1; const outils = el('div', null, 'cp-pap-outils');
        for (const [t, f2] of [['⟲', () => r -= 90], ['⟳', () => r += 90], ['−', () => z = Math.max(.4, z - .2)], ['+', () => z = Math.min(3, z + .2)]]) { const b = el('button', t); b.type = 'button'; b.onclick = () => { f2(); img.style.transform = `rotate(${r}deg) scale(${z})`; }; outils.append(b); }
        vue.append(outils, img); }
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
      const lignes = [], total = el('p', null, 'cp-pap-total'), comp = el('div');
      const maj = () => {
        let p = 0, m = 0; const parC = {};
        for (const L of lignes) { const v = Number(L.points.value) || 0; p += v; m += L.max; if (L.c && L.vu) { parC[L.c] ??= [0, 0]; parC[L.c][0] += v; parC[L.c][1] += L.max; } }
        const sur20 = m ? p / m * 20 : 0; total.textContent = `Total : ${fr(p)} / ${fr(m)} → ${fr(Math.round(sur20 * 4) / 4)} / 20`;
        comp.replaceChildren(); for (const [c, [a, b]] of Object.entries(parC).sort()) { const n = niveau(a / b * 100); comp.append(el('div', `${c} · ${C().libelle?.(c) || ''} — ${Math.round(a / b * 100)} % → niveau ${n} (${NOMS[n]})`, 'cp-pap-c')); }
        return { p, m, sur20: Math.round(sur20 * 4) / 4, parC };
      };
      for (const [id, k] of items) {
        const q = Q.get(id) || {}, max = Number(k.points ?? 1), box = el('div', null, 'cp-pap-q');
        box.append(el('b', (q.label || id).slice(0, 160)), el('small', (q.etape ? q.etape + ' · ' : '') + fr(max) + ' pt' + (max > 1 ? 's' : '') + (k.competence ? ' · ' + k.competence : '') + (k.manual ? ' · à apprécier' : '')));
        const att = attendu(k, q); if (att) box.append(el('div', 'Attendu : ' + att, 'cp-pap-att'));
        if (Array.isArray(k.criteria) && k.criteria.length) { const ul = el('ul'); for (const c of k.criteria) ul.append(el('li', c)); box.append(ul); }
        const lu = el('input'); lu.placeholder = 'Réponse lue sur la copie (facultatif)';
        const points = el('input'); points.type = 'number'; points.min = 0; points.max = max; points.step = .25; points.value = '0';
        const prop = el('small', '', 'cp-pap-prop');
        const ligne = { id, max, c: k.competence, points, vu: false };
        lu.oninput = () => { ligne.vu = true; const v = proposer(k, lu.value); prop.textContent = v == null ? (lu.value ? 'Pas de proposition automatique pour ce type de question.' : '') : 'Proposition : ' + fr(v) + ' / ' + fr(max); if (v != null) points.value = String(Math.round(v * 4) / 4); maj(); };
        const rapides = el('span', null, 'cp-pap-rap'); for (const [t, f] of [['0', 0], ['½', .5], ['Tout', 1]]) { const b = el('button', t); b.type = 'button'; b.onclick = () => { ligne.vu = true; points.value = String(Math.round(max * f * 4) / 4); maj(); }; rapides.append(b); }
        points.oninput = () => { ligne.vu = true; if (Number(points.value) > max) points.value = String(max); if (Number(points.value) < 0) points.value = '0'; maj(); };
        const l = el('div', null, 'cp-pap-l'); l.append(lu, el('label', 'Points '), points, rapides); box.append(l, prop); grille.append(box);
        lignes.push(ligne);
      }
      const com = el('textarea'); com.rows = 3; com.maxLength = 2000; com.placeholder = 'Commentaire pour l’élève';
      const save = el('button', '💾 Enregistrer la note et les compétences'), etat = el('small'); save.type = 'button';
      save.onclick = async () => {
        if (!ele.value) { alert('Choisissez un élève.'); return; }
        const r = maj(), competences = {}; for (const [c, [a, b]] of Object.entries(r.parC)) if (/^C[1-4](\.\d+){1,2}$/.test(c)) competences[c] = niveau(a / b * 100);
        save.disabled = true; etat.textContent = 'Enregistrement…';
        try { await rpc('gatl_t_grade_set', { p_class: cls.value, p_student: ele.value, p_activity: M.id, p_score: r.sur20, p_max: 20, p_comment: (com.value.trim() ? com.value.trim() + ' · ' : '') + `Copie papier corrigée (${fr(r.p)}/${fr(r.m)})`, p_competences: competences, p_based_on: 'copie papier' }); etat.textContent = `✓ ${fr(r.sur20)}/20 et ${Object.keys(competences).length} compétence(s) enregistrées pour ${ele.selectedOptions[0].text} à ${new Date().toLocaleTimeString('fr-FR')}.`; }
        catch (e) { etat.textContent = 'Échec : ' + (e?.message || 'réessayez.'); } finally { save.disabled = false; }
      };
      grille.append(total, el('h4', 'Compétences CPro déduites de cette copie'), el('p', 'Seules les questions que vous avez corrigées comptent pour les compétences.', 'subtle'), comp, com, save, etat); maj();
    }
    cls.onchange = chargerEleves; mis.onchange = chargerMission;
    if (!classes.length) { aide.textContent = 'Aucune classe active.'; return; }
    await chargerEleves(); if (mis.options.length) await chargerMission(); else grille.replaceChildren(el('p', 'Aucun exercice publié.'));
  }
  if (!document.getElementById('cp-pap-style')) { const st = document.createElement('style'); st.id = 'cp-pap-style';
    st.textContent = `.cp-pap{display:grid;grid-template-columns:minmax(0,1fr) minmax(0,1fr);gap:14px;align-items:start}.cp-pap-vue{position:sticky;top:8px;background:#f4f7fa;border:1px solid #d6e0ea;border-radius:12px;min-height:420px;max-height:84vh;overflow:auto;padding:8px}.cp-pap-vue img{max-width:100%;transform-origin:center;transition:transform .2s}.cp-pap-vue iframe{width:100%;height:80vh;border:0}.cp-pap-outils{display:flex;gap:6px;margin-bottom:6px}.cp-pap-q{border:1px solid #e3eaf1;border-radius:10px;padding:8px 10px;margin:8px 0;background:#fff}.cp-pap-q small{display:block;color:#5d7080}.cp-pap-att{background:#eef6fb;border-radius:6px;padding:4px 8px;margin:4px 0;font-size:.92rem}.cp-pap-l{display:flex;flex-wrap:wrap;gap:6px;align-items:center;margin-top:4px}.cp-pap-l input:first-child{flex:1 1 220px}.cp-pap-l input[type=number]{width:72px}.cp-pap-rap button{margin-left:2px}.cp-pap-prop{color:#0d628d}.cp-pap-total{font-weight:800;font-size:1.1rem;color:#102e58}.cp-pap-c{padding:2px 0}@media (max-width:900px){.cp-pap{grid-template-columns:1fr}.cp-pap-vue{position:static}}`;
    document.head.append(st); }
  window.GATLCopiesPapier = { ouvrir, proposer };
})();
