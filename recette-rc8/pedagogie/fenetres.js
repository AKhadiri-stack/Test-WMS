'use strict';
/* RC8 · Gestionnaire commun des fenêtres flottantes (portail élèves, portail professeur, exercices).
   Toute fenêtre flottante (bulle de repères, bandeau CPRO, visionneuse, panneau d'aide…) devient :
   - déplaçable par sa barre de titre (souris, doigt, et clavier : Alt + flèches),
   - redimensionnable (poignée en bas à droite),
   - réductible dans la barre « Fenêtres » en bas de l'écran, puis restaurable,
   - fermable lorsqu'elle n'est qu'informative,
   - toujours maintenue dans l'écran (redimensionnement de la fenêtre, Chromebook, zoom),
   - placée pour ne pas masquer les boutons d'action principaux (Rendre, Enregistrer, Ouvrir…).
   Les positions sont mémorisées par page dans ce navigateur (sans effet si le stockage est bloqué).
   Exclure un élément : attribut data-gf-ignore. Déclarer explicitement : attribut data-fenetre="Titre". */
(() => {
  if (window.GATLFenetres) return;
  const SELECTEURS = ['[data-fenetre]', '.rep-bulle', '.cpro-flottant', '.gatl-viewer', '.doc-viewer', '.visionneuse', '.gatl-aide-flottante'];
  const FERMABLES = ['.rep-bulle', '.gatl-aide-flottante'];
  const ACTIONS = 'button[type=submit],#submit,.primary,button.primary,[data-action-principale]';
  const MARGE = 8, cle = 'gatl-fenetres:' + location.pathname;
  let memo = {}; try { memo = JSON.parse(localStorage.getItem(cle) || '{}'); } catch {}
  const sauver = () => { try { localStorage.setItem(cle, JSON.stringify(memo)); } catch {} };
  const css = document.createElement('style');
  css.textContent = `
  .gf-fenetre{position:fixed!important;box-sizing:border-box;max-width:calc(100vw - 16px)!important;max-height:calc(100vh - 16px)!important;overflow:auto;resize:both;min-width:220px;min-height:90px;transform:none!important;z-index:2147483000}
  .gf-fenetre.gf-reduite{display:none!important}
  .gf-barre{position:sticky;top:0;display:flex;align-items:center;gap:.35rem;margin:-.2rem -.2rem .5rem;padding:.3rem .4rem;background:#112841;color:#fff;border-radius:.6rem;cursor:move;user-select:none;touch-action:none;font:600 13px/1.2 system-ui,sans-serif;z-index:1}
  .gf-barre span{flex:1;overflow:hidden;text-overflow:ellipsis;white-space:nowrap}
  .gf-barre button{all:unset;cursor:pointer;min-width:28px;height:26px;display:grid;place-items:center;border-radius:6px;background:#ffffff22;color:#fff;font:700 15px system-ui}
  .gf-barre button:hover,.gf-barre button:focus-visible{background:#f1a648;color:#112841;outline:none}
  .gf-dock{position:fixed;left:8px;bottom:8px;z-index:2147483001;display:flex;gap:.4rem;flex-wrap:wrap;max-width:calc(100vw - 16px);pointer-events:none}
  .gf-dock button{pointer-events:auto;border:0;border-radius:999px;padding:.45rem .8rem;background:#112841;color:#fff;font:600 13px system-ui;box-shadow:0 3px 12px #0005;cursor:pointer}
  .gf-dock button:focus-visible{outline:3px solid #f1a648}
  @media print{.gf-barre,.gf-dock{display:none!important}}
  @media (prefers-reduced-motion:no-preference){.gf-fenetre{transition:box-shadow .15s}}`;
  document.head.append(css);
  const dock = document.createElement('div'); dock.className = 'gf-dock'; dock.setAttribute('aria-label', 'Fenêtres réduites'); dock.dataset.gfIgnore = '';
  const prete = () => document.body && !dock.isConnected && document.body.append(dock);
  const ident = (el, i) => el.id || el.dataset.fenetre || (el.className && String(el.className).split(' ')[0]) || 'fenetre' + i;
  const titre = el => el.dataset.fenetre || el.getAttribute('aria-label') || el.querySelector('h1,h2,h3,h4,strong')?.textContent?.trim().slice(0, 60) || 'Fenêtre';

  function borner(el) {
    const r = el.getBoundingClientRect(), vw = innerWidth, vh = innerHeight;
    let x = r.left, y = r.top;
    if (r.width > vw - 2 * MARGE) el.style.width = (vw - 2 * MARGE) + 'px';
    if (r.height > vh - 2 * MARGE) el.style.height = (vh - 2 * MARGE) + 'px';
    const q = el.getBoundingClientRect();
    x = Math.min(Math.max(MARGE, x), vw - q.width - MARGE); y = Math.min(Math.max(MARGE, y), vh - q.height - MARGE);
    placer(el, x, y);
  }
  function placer(el, x, y) { Object.assign(el.style, { left: Math.round(x) + 'px', top: Math.round(y) + 'px', right: 'auto', bottom: 'auto', margin: '0' }); }
  function recouvre(a, b) { return a.left < b.right && a.right > b.left && a.top < b.bottom && a.bottom > b.top; }
  function eviterActions(el) {
    const actions = [...document.querySelectorAll(ACTIONS)].filter(b => b.offsetParent && !el.contains(b)).map(b => b.getBoundingClientRect());
    if (!actions.some(a => recouvre(el.getBoundingClientRect(), a))) return;
    const r = el.getBoundingClientRect(), vw = innerWidth, vh = innerHeight;
    const coins = [[vw - r.width - MARGE, 80], [MARGE, 80], [vw - r.width - MARGE, vh - r.height - 70], [MARGE, vh - r.height - 70]];
    for (const [x, y] of coins) {
      const t = { left: x, top: y, right: x + r.width, bottom: y + r.height };
      if (!actions.some(a => recouvre(t, a))) { placer(el, x, y); return; }
    }
    reduire(el); // aucun emplacement libre : on réduit plutôt que de masquer une action
  }
  function reduire(el) {
    prete(); el.classList.add('gf-reduite');
    const b = document.createElement('button'); b.type = 'button'; b.textContent = '▢ ' + titre(el);
    b.title = 'Rouvrir la fenêtre « ' + titre(el) + ' »';
    b.onclick = () => { el.classList.remove('gf-reduite'); b.remove(); borner(el); el.querySelector('.gf-barre button')?.focus(); memo[el.dataset.gfId] = { ...memo[el.dataset.gfId], reduite: false }; sauver(); };
    dock.append(b); el._gfChip = b; memo[el.dataset.gfId] = { ...memo[el.dataset.gfId], reduite: true }; sauver();
  }
  function gerer(el, i) {
    if (el.dataset.gfId || el.closest('[data-gf-ignore]') || el.classList.contains('gf-dock')) return;
    const id = ident(el, i); el.dataset.gfId = id; el.classList.add('gf-fenetre');
    if (!el.getAttribute('role')) el.setAttribute('role', 'dialog');
    el.setAttribute('aria-label', titre(el));
    const barre = document.createElement('div'); barre.className = 'gf-barre';
    const nom = document.createElement('span'); nom.textContent = titre(el);
    const bouton = (t, l, f) => { const b = document.createElement('button'); b.type = 'button'; b.textContent = t; b.title = l; b.setAttribute('aria-label', l); b.onclick = e => { e.stopPropagation(); f(); }; return b; };
    let grand = null;
    barre.append(nom,
      bouton('–', 'Réduire la fenêtre', () => reduire(el)),
      bouton('⤢', 'Agrandir ou restaurer', () => {
        if (grand) { Object.assign(el.style, grand); grand = null; borner(el); return; }
        grand = { left: el.style.left, top: el.style.top, width: el.style.width, height: el.style.height };
        Object.assign(el.style, { left: '8px', top: '8px', width: 'calc(100vw - 16px)', height: 'calc(100vh - 16px)' });
      }));
    if (FERMABLES.some(s => el.matches(s)) || el.dataset.fenetreFermable !== undefined)
      barre.append(bouton('×', 'Fermer la fenêtre', () => { el.hidden = true; el.style.display = 'none'; el.dispatchEvent(new Event('gf-fermee')); }));
    el.prepend(barre);
    // déplacement (souris, doigt, stylet)
    barre.addEventListener('pointerdown', e => {
      if (e.target.closest('button')) return;
      const r = el.getBoundingClientRect(), dx = e.clientX - r.left, dy = e.clientY - r.top;
      barre.setPointerCapture(e.pointerId);
      const bouger = m => placer(el, Math.min(Math.max(MARGE, m.clientX - dx), innerWidth - r.width - MARGE), Math.min(Math.max(MARGE, m.clientY - dy), innerHeight - 40));
      const fin = () => { barre.removeEventListener('pointermove', bouger); barre.removeEventListener('pointerup', fin); borner(el); memo[id] = { ...memo[id], x: el.style.left, y: el.style.top }; sauver(); };
      barre.addEventListener('pointermove', bouger); barre.addEventListener('pointerup', fin);
    });
    // clavier : Alt + flèches déplace, Échap réduit
    el.addEventListener('keydown', e => {
      if (e.key === 'Escape' && !e.target.matches('input,textarea,select')) { reduire(el); return; }
      if (!e.altKey) return;
      const d = { ArrowLeft: [-24, 0], ArrowRight: [24, 0], ArrowUp: [0, -24], ArrowDown: [0, 24] }[e.key];
      if (!d) return; e.preventDefault(); const r = el.getBoundingClientRect(); placer(el, r.left + d[0], r.top + d[1]); borner(el);
    });
    new ResizeObserver(() => { if (!el.classList.contains('gf-reduite') && el.offsetWidth) borner(el); }).observe(el);
    const m = memo[id];
    requestAnimationFrame(() => {
      if (m?.x) placer(el, parseFloat(m.x), parseFloat(m.y));
      const r = el.getBoundingClientRect(); if (!m?.x) placer(el, r.left, r.top);
      borner(el); eviterActions(el);
      if (m?.reduite) reduire(el);
    });
  }
  function balayer() { document.querySelectorAll(SELECTEURS.join(',')).forEach(gerer); }
  addEventListener('resize', () => document.querySelectorAll('.gf-fenetre:not(.gf-reduite)').forEach(borner));
  let attente = 0; const planifier = () => { if (!attente) attente = requestAnimationFrame(() => { attente = 0; balayer(); }); };
  const demarrer = () => { prete(); balayer(); new MutationObserver(planifier).observe(document.body, { childList: true, subtree: true }); };
  document.readyState === 'loading' ? document.addEventListener('DOMContentLoaded', demarrer) : demarrer();
  window.GATLFenetres = { gerer, reduire, balayer };
})();
