'use strict';
/* Recette RC8 · 16/12 · Onglet « 🏆 Classement live » du portail élèves.
   Données : fonction gatl_student_leaderboard (gatl-dev) → les 5 premiers de la classe + la place de l'élève connecté.
   Jetons (calculés par le serveur, à partir des notes rendues) : 1er d'un exercice 3 jetons, 2e 2, 3e 1, et +1 pour une note ≥ 14/20.
   Lecture seule : rien n'est enregistré par cette page. */
(() => {
  if (window.GATLClassement) return;
  const API = 'https://bknuhbaitmtmtvkfeyxf.supabase.co', KEY = 'sb_publishable_vu4hGF4zOuoVznb37djYMQ_IVRzmro0';
  const css = `#classementEleve{display:none}.vue-classement>:not(#classementEleve,#eleveOnglets){display:none!important}.vue-classement>#classementEleve{display:block}
  .cl-wrap{font-family:system-ui,"Segoe UI",sans-serif;background:#fff;border:1px solid #d6e0ea;border-radius:16px;padding:16px 18px;margin-top:12px}
  .cl-head{display:flex;flex-wrap:wrap;gap:10px;align-items:center;justify-content:space-between}.cl-head h2{margin:0}
  .cl-per{display:flex;gap:6px}.cl-per button{border:1px solid #b9c8d6;background:#fff;border-radius:18px;padding:5px 12px;cursor:pointer;font:600 13.5px system-ui,sans-serif;color:#14263c}
  .cl-per button[aria-pressed=true]{background:#102b48;color:#fff;border-color:#102b48}
  .cl-list{list-style:none;padding:0;margin:14px 0 6px}.cl-list li{display:grid;grid-template-columns:52px 1fr auto auto;gap:12px;align-items:center;padding:10px 12px;border-radius:12px;margin:6px 0;background:#f4f7fa;font:500 15.5px system-ui,sans-serif}
  .cl-list li.moi{background:#fff3e6;outline:2px solid #f07628}.cl-list .r{font-size:24px;text-align:center;font-weight:800;color:#53677b}
  .cl-list .j{font-weight:800;color:#b7791f;white-space:nowrap}.cl-list .m{color:#53677b;font-size:13.5px;white-space:nowrap}
  .cl-moi{display:flex;flex-wrap:wrap;gap:16px;align-items:center;background:#102b48;color:#fff;border-radius:14px;padding:12px 16px;margin-top:8px}.cl-moi b{font-size:22px}
  .cl-regle{font-size:13px;color:#53677b;margin:10px 0 0}.cl-pop{animation:clPop .6s ease}@keyframes clPop{0%{transform:scale(.9)}60%{transform:scale(1.06)}100%{transform:scale(1)}}`;
  const st = document.createElement('style'); st.textContent = css; document.head.append(st);
  const el = (t, x, c) => { const e = document.createElement(t); if (x != null) e.textContent = x; if (c) e.className = c; return e; };
  const fr = n => n == null ? '—' : String(Math.round(n * 10) / 10).replace('.', ',');
  let periode = 'semaine', timer = 0, dernierTotal = null;
  const token = () => { try { return sessionStorage.getItem('gatl-plateforme-eleve'); } catch { return null; } };
  async function charger() {
    const t = token(); if (!t) throw Error('SESSION');
    const r = await fetch(API + '/rest/v1/rpc/gatl_student_leaderboard', { method: 'POST', headers: { apikey: KEY, 'Content-Type': 'application/json' }, body: JSON.stringify({ p_token: t, p_periode: periode }), cache: 'no-store' });
    if (!r.ok) throw Error('SERVEUR'); return r.json();
  }
  function hote() {
    let h = document.getElementById('classementEleve');
    if (!h) { h = el('section', null, 'pf'); h.id = 'classementEleve'; document.getElementById('eleveOnglets')?.after(h); }
    return h;
  }
  async function dessiner() {
    const h = hote(); if (!h.firstChild) h.append(el('p', 'Chargement du classement…'));
    let d; try { d = await charger(); } catch (e) { h.replaceChildren(el('p', e.message === 'SESSION' ? 'Connecte-toi pour voir le classement de ta classe.' : 'Le classement n’est pas disponible pour le moment. Nouvel essai dans quelques secondes.')); return; }
    const wrap = el('div', null, 'cl-wrap'), head = el('div', null, 'cl-head'), per = el('div', null, 'cl-per');
    head.append(el('h2', '🏆 Classement live de ta classe'), per);
    for (const [v, t] of [['jour', 'Aujourd’hui'], ['semaine', 'Cette semaine'], ['tout', 'Depuis le début']]) { const b = el('button', t); b.type = 'button'; b.setAttribute('aria-pressed', String(v === periode)); b.onclick = () => { periode = v; dessiner(); }; per.append(b); }
    const list = el('ol', null, 'cl-list');
    if (!d.top?.length) list.append(el('li', 'Personne n’a encore rendu d’exercice sur cette période. Lance-toi : la première place est libre !'));
    for (const x of d.top || []) {
      const li = el('li', null, x.moi ? 'moi' : ''); li.append(el('span', ['🥇', '🥈', '🥉'][x.rang - 1] || String(x.rang), 'r'), el('span', x.nom + (x.moi ? ' (toi)' : '')), el('span', `🪙 ${x.jetons}`, 'j'), el('span', `moy. ${fr(x.moyenne)}/20 · ${x.rendus} rendu${x.rendus > 1 ? 's' : ''}`, 'm'));
      list.append(li);
    }
    const moi = el('div', null, 'cl-moi');
    if (d.moi) moi.append(el('span', null), Object.assign(el('span'), { innerHTML: `Ta place : <b>${d.moi.rang}</b> sur ${d.participants}` }), Object.assign(el('span'), { innerHTML: `Jetons sur la période : <b>🪙 ${d.moi.jetons}</b>` }), Object.assign(el('span'), { innerHTML: `Ta moyenne : <b>${fr(d.moi.moyenne)}</b>/20` }));
    else moi.append(el('span', 'Tu n’apparais pas encore : rends un exercice pour entrer dans le classement.'));
    const tot = d.jetons_total || 0, total = el('span', null); total.innerHTML = `Tous tes jetons : <b>🪙 ${tot}</b>`; moi.append(total);
    if (dernierTotal != null && tot > dernierTotal) moi.classList.add('cl-pop');
    dernierTotal = tot;
    const regle = el('p', `Jetons : pour chaque exercice, 1er = 3 jetons, 2e = 2, 3e = 1, et +1 jeton pour une note d’au moins 14/20 (meilleure note de chacun). Mise à jour automatique toutes les 20 secondes · ${new Date(d.mis_a_jour).toLocaleTimeString('fr-FR', { hour: '2-digit', minute: '2-digit', second: '2-digit' })}.`, 'cl-regle');
    wrap.append(head, list, moi, regle); h.replaceChildren(wrap);
  }
  function ouvrir() {
    const c = document.getElementById('catalog'); if (!c) return;
    for (const x of ['portfolio', 'memos', 'documents']) c.classList.remove('vue-' + x);
    c.classList.add('vue-classement');
    document.querySelectorAll('#eleveOnglets button').forEach(b => b.setAttribute('aria-pressed', String(b.dataset.vue === 'classement')));
    dessiner(); clearInterval(timer); timer = setInterval(() => { if (!document.hidden && c.classList.contains('vue-classement')) dessiner(); }, 20000);
  }
  function fermer() { document.getElementById('catalog')?.classList.remove('vue-classement'); clearInterval(timer); }
  function bouton() {
    const n = document.getElementById('eleveOnglets'); if (!n || !n.childElementCount || n.querySelector('[data-vue=classement]')) return;
    const b = el('button', '🏆 Classement live'); b.type = 'button'; b.dataset.vue = 'classement'; b.onclick = ouvrir; n.append(b);
    n.addEventListener('click', e => { const x = e.target.closest('button'); if (x && x.dataset.vue !== 'classement') fermer(); }, true);
  }
  const go = () => { bouton(); new MutationObserver(bouton).observe(document.getElementById('eleveOnglets') || document.body, { childList: true }); };
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', go, { once: true }); else go();
  window.GATLClassement = { ouvrir, dessiner };
})();
