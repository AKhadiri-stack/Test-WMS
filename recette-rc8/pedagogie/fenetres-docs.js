'use strict';
/* Correctif 16/12 · Documents en fenêtres flottantes + plein écran (élève et professeur).
   - Chaque document d'un exercice (#sheet .docs > details, details.workDoc) reçoit un bouton « Ouvrir à côté » :
     le document s'ouvre dans une fenêtre flottante, déplaçable et redimensionnable, au-dessus des questions.
     L'élève lit le document ET répond sans remonter la page.
   - Un bouton « Documents » en bas à droite liste tous les documents de la page.
   - Chaque fenêtre a un bouton plein écran ; un bouton « Plein écran » vaut pour toute la page.
   Aucun envoi réseau, aucune donnée enregistrée en base : uniquement l'affichage. */
(() => {
  if (window.__gatlDocsFlottants) return; window.__gatlDocsFlottants = true;
  const css = `
  .gdf-dock{position:fixed;right:14px;bottom:58px;z-index:2147483000;display:flex;flex-direction:column;align-items:flex-end;gap:8px;font:600 14px/1.3 system-ui,"Segoe UI",sans-serif}
  .gdf-btn{border:0;border-radius:24px;padding:9px 14px;background:#102b48;color:#fff;box-shadow:0 4px 14px #0004;cursor:pointer;font:inherit}
  .gdf-btn:hover,.gdf-btn:focus-visible{background:#f07628;outline:none}
  .gdf-list{background:#fff;color:#14263c;border:1px solid #cfd9e3;border-radius:12px;box-shadow:0 8px 26px #0003;padding:6px;max-height:50vh;overflow:auto;min-width:240px;max-width:min(380px,90vw)}
  .gdf-list button{display:block;width:100%;text-align:left;border:0;background:none;padding:8px 10px;border-radius:8px;cursor:pointer;font:500 14px/1.3 system-ui,sans-serif;color:#14263c}
  .gdf-list button:hover{background:#fff3e6}
  .gdf-open{margin-left:8px;border:1px solid #9fb3c6;border-radius:14px;background:#fff;color:#0d628d;padding:2px 9px;font:600 12.5px/1.4 system-ui,sans-serif;cursor:pointer;vertical-align:middle}
  .gdf-open:hover{border-color:#f07628;color:#f07628}
  .gdf-win{position:fixed;z-index:2147482000;background:#fff;color:#14263c;border:1px solid #9fb3c6;border-radius:12px;box-shadow:0 14px 40px #0005;display:flex;flex-direction:column;resize:both;overflow:hidden;min-width:280px;min-height:160px;max-width:98vw;max-height:96vh}
  .gdf-win:fullscreen{border-radius:0;max-width:none;max-height:none;width:100vw!important;height:100vh!important;resize:none}
  .gdf-head{display:flex;align-items:center;gap:6px;background:#102b48;color:#fff;padding:7px 8px 7px 12px;cursor:move;user-select:none;touch-action:none;font:700 14px/1.3 system-ui,sans-serif}
  .gdf-head span{flex:1;overflow:hidden;text-overflow:ellipsis;white-space:nowrap}
  .gdf-head button{border:0;border-radius:7px;background:#ffffff22;color:#fff;min-width:30px;height:28px;cursor:pointer;font:700 14px system-ui,sans-serif}
  .gdf-head button:hover{background:#f07628}
  .gdf-body{overflow:auto;padding:10px 12px;flex:1}
  .gdf-win.gdf-min .gdf-body{display:none}.gdf-win.gdf-min{height:auto!important;min-height:0;resize:none}
  .gdf-place{border:2px dashed #9fb3c6;border-radius:10px;padding:8px 10px;color:#53677b;font:500 13.5px system-ui,sans-serif;margin:6px 0}
  .gdf-place button{border:0;background:none;color:#0d628d;font-weight:700;cursor:pointer;text-decoration:underline}
  @media (max-width:700px){.gdf-win{left:2vw!important;right:2vw;width:96vw!important;top:auto!important;bottom:70px;height:55vh!important}}
  @media print{.gdf-dock,.gdf-open,.gdf-win{display:none!important}}`;
  const style = document.createElement('style'); style.textContent = css; document.head.append(style);

  const DOCS = '#sheet .docs > details, details.workDoc, details.gdf-doc';
  const wins = new Map(); let zTop = 2147482000, cascade = 0;
  const titleOf = d => (d.querySelector(':scope > summary')?.innerText || 'Document').replace(/\s*🪟.*$/, '').replace(/\s+/g, ' ').trim().slice(0, 90);
  const fsEl = () => document.fullscreenElement || document.webkitFullscreenElement;
  const fsToggle = el => { try { if (fsEl()) (document.exitFullscreen || document.webkitExitFullscreen).call(document); else (el.requestFullscreen || el.webkitRequestFullscreen).call(el); } catch {} };

  function openWin(d) {
    if (wins.has(d)) { const w = wins.get(d); w.el.classList.remove('gdf-min'); w.el.style.zIndex = ++zTop; return w; }
    const win = document.createElement('section'); win.className = 'gdf-win'; win.dataset.gfIgnore = ''; win.setAttribute('role', 'dialog'); win.setAttribute('aria-label', titleOf(d));
    const W = Math.min(560, innerWidth * 0.46), H = Math.min(innerHeight * 0.72, 640), off = (cascade++ % 5) * 28;
    Object.assign(win.style, { width: W + 'px', height: H + 'px', left: Math.max(8, innerWidth - W - 24 - off) + 'px', top: (70 + off) + 'px', zIndex: ++zTop });
    const head = document.createElement('div'); head.className = 'gdf-head';
    head.innerHTML = `<span></span><button type="button" data-a="fs" title="Plein écran">⛶</button><button type="button" data-a="min" title="Réduire">–</button><button type="button" data-a="x" title="Fermer et remettre le document dans la page">✕</button>`;
    head.querySelector('span').textContent = '📄 ' + titleOf(d);
    const body = document.createElement('div'); body.className = 'gdf-body';
    // on déplace (sans copier) le contenu : les champs, cases et plans restent les mêmes
    const moved = [...d.childNodes].filter(n => !(n.nodeType === 1 && n.matches('summary')));
    for (const n of moved) body.append(n);
    const place = document.createElement('div'); place.className = 'gdf-place';
    place.innerHTML = 'Ce document est ouvert dans une fenêtre à côté. <button type="button">Le remettre ici</button>';
    d.append(place); d.open = true;
    win.append(head, body); document.body.append(win);
    const w = { el: win, d, moved, place };
    const close = () => { if (fsEl() === win) fsToggle(win); for (const n of moved) d.insertBefore(n, place); place.remove(); win.remove(); wins.delete(d); };
    w.close = close; wins.set(d, w);
    place.querySelector('button').onclick = close;
    head.onclick = e => { const a = e.target.closest('button')?.dataset.a; if (a === 'x') close(); else if (a === 'min') win.classList.toggle('gdf-min'); else if (a === 'fs') fsToggle(win); };
    win.addEventListener('pointerdown', () => { win.style.zIndex = ++zTop; });
    // déplacement par la barre de titre
    head.addEventListener('pointerdown', e => {
      if (e.target.closest('button') || fsEl() === win) return;
      const r = win.getBoundingClientRect(), dx = e.clientX - r.left, dy = e.clientY - r.top; head.setPointerCapture(e.pointerId);
      const mv = ev => { win.style.left = Math.min(innerWidth - 80, Math.max(-r.width + 120, ev.clientX - dx)) + 'px'; win.style.top = Math.min(innerHeight - 40, Math.max(0, ev.clientY - dy)) + 'px'; };
      const up = () => { head.removeEventListener('pointermove', mv); head.removeEventListener('pointerup', up); head.removeEventListener('pointercancel', up); };
      head.addEventListener('pointermove', mv); head.addEventListener('pointerup', up); head.addEventListener('pointercancel', up);
    });
    return w;
  }

  // bouton « Ouvrir à côté » dans chaque document, et liste des documents
  const dock = document.createElement('div'); dock.className = 'gdf-dock'; dock.dataset.gfIgnore = '';
  const list = document.createElement('div'); list.className = 'gdf-list'; list.hidden = true;
  const docsBtn = document.createElement('button'); docsBtn.type = 'button'; docsBtn.className = 'gdf-btn'; docsBtn.hidden = true;
  const fsBtn = document.createElement('button'); fsBtn.type = 'button'; fsBtn.className = 'gdf-btn'; fsBtn.title = 'Afficher la page en plein écran (Échap pour sortir)';
  const fsLabel = () => { const t = fsEl() === document.documentElement ? '🗗 Quitter le plein écran' : '⛶ Plein écran'; if (fsBtn.textContent !== t) fsBtn.textContent = t; };
  fsBtn.onclick = () => fsToggle(document.documentElement); document.addEventListener('fullscreenchange', fsLabel); fsLabel();
  docsBtn.onclick = () => { list.hidden = !list.hidden; if (!list.hidden) renderList(); };
  dock.append(list, docsBtn, fsBtn);
  const attach = () => { if (!dock.isConnected) document.body.append(dock); };

  function docs() { return [...document.querySelectorAll(DOCS)].filter(d => d.querySelector(':scope > summary') && !d.closest('.gdf-win')); }
  function renderList() {
    list.replaceChildren(); const all = docs();
    const h = document.createElement('div'); h.style.cssText = 'padding:6px 10px;font:700 12.5px system-ui;color:#53677b'; h.textContent = 'Ouvrir un document à côté des questions'; list.append(h);
    for (const d of all) { const b = document.createElement('button'); b.type = 'button'; b.textContent = '📄 ' + titleOf(d); b.onclick = () => { list.hidden = true; openWin(d); }; list.append(b); }
  }
  function scan() {
    attach();
    for (const [d, w] of wins) if (!d.isConnected) { w.el.remove(); wins.delete(d); } // la page a été reconstruite
    const all = docs();
    for (const d of all) {
      const s = d.querySelector(':scope > summary');
      if (s && !s.querySelector('.gdf-open')) {
        const b = document.createElement('button'); b.type = 'button'; b.className = 'gdf-open'; b.textContent = '🪟 Ouvrir à côté'; b.title = 'Lire ce document dans une fenêtre flottante, à côté des questions';
        b.onclick = e => { e.preventDefault(); e.stopPropagation(); openWin(d); };
        s.append(b);
      }
    }
    docsBtn.hidden = !all.length; const lab = `📄 Documents (${all.length})`; if (docsBtn.textContent !== lab) docsBtn.textContent = lab;
    if (!all.length) list.hidden = true;
  }
  let timer = 0; const later = () => { clearTimeout(timer); timer = setTimeout(scan, 150); };
  const start = () => { scan(); new MutationObserver(later).observe(document.body, { childList: true, subtree: true }); };
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', start, { once: true }); else start();
  window.GATLDocsFlottants = { ouvrir: openWin, scan, fermerTout: () => [...wins.values()].forEach(w => w.close()) };
})();
