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
  .gdf-pin, .gdf-pin *{cursor:crosshair!important}.gdf-hover{outline:3px dashed #f07628!important;outline-offset:2px}
  .gdf-barre-doc{text-align:right;margin:-4px 0 4px}
  .gdf-note-champs{margin:0 0 8px;padding:6px 9px;border-radius:8px;background:#eef5fb;color:#14263c;font:600 12.5px system-ui,sans-serif}
  @media print{.gdf-dock,.gdf-open,.gdf-win{display:none!important}}`;
  const style = document.createElement('style'); style.textContent = css; document.head.append(style);

  const DOCS = '#sheet .docs > details, details.workDoc, details.gdf-doc';
  // 16/12 (suite) : documents des autres modules et exercices, repérés par leur classe ou par leur titre.
  const DOC_CLASSES = '.doc, .document, .documents > *, .source-card, .sheet.docs, [data-document], .gdf-bloc, .trade-doc'; // RC9 : documents commerciaux des TP (bon de commande, BL, facture)
  const DOC_TITRE = /^\s*(?:📄|📋|🗂|🧾|🗺)?\s*(document|doc\.|annexe|dr\s?\d|ressource|source|fiche|plan\b|bon de|bon d’|bon d'|extrait|relevé|tableau|facture|lettre de voiture|cmr|étiquette|catalogue|grille tarifaire|tarif|horaires?|fiche horaire|planning|carte|consigne|procédure|mail|message de|courriel|note de service|dossier|ligne\s*\d|bordereau|liste de|commande|bl[\s-]|packing|picking|devis|contrat|schéma|graphique)/i;
  const HEAD = 'h2,h3,h4,legend,figcaption,caption,summary';
  const wins = new Map(); let zTop = 2147482000, cascade = 0;
  const headOf = d => d.matches('details') ? d.querySelector(':scope > summary') : (d.querySelector(':scope > .gdf-barre-doc') || d.querySelector(HEAD));
  const titleOf = d => ((headOf(d)?.innerText) || d.getAttribute('aria-label') || 'Document').replace(/\s*🪟.*$/, '').replace(/\s+/g, ' ').trim().slice(0, 90);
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
    // Les champs déplacés gardent leurs écouteurs (collage bloqué) et leurs réponses restent
    // enregistrées : atelier.js conserve les réponses en mémoire, pas en relisant la page.
    const champs = d.querySelectorAll('input:not([type=hidden]),textarea,select');
    const body = document.createElement('div'); body.className = 'gdf-body';
    // on déplace (sans copier) le contenu : les champs, cases et plans restent les mêmes
    const isDetails = d.matches('details');
    const moved = isDetails ? [...d.childNodes].filter(n => !(n.nodeType === 1 && n.matches('summary'))) : [d];
    const place = document.createElement('div'); place.className = 'gdf-place';
    place.innerHTML = 'Ce document est ouvert dans une fenêtre à côté. <button type="button">Le remettre ici</button>';
    if (isDetails) { for (const n of moved) body.append(n); d.append(place); d.open = true; }
    else { d.replaceWith(place); body.append(d); }
    if (champs.length) { const n = document.createElement('p'); n.className = 'gdf-note-champs'; n.textContent = '✍️ Tu peux répondre ici : tes réponses sont enregistrées comme dans la page, et le collage y reste bloqué.'; body.prepend(n); }
    win.append(head, body); document.body.append(win);
    const w = { el: win, d, moved, place };
    const close = () => { if (fsEl() === win) fsToggle(win); if (isDetails) { for (const n of moved) d.insertBefore(n, place); place.remove(); } else place.replaceWith(d); win.remove(); wins.delete(d); };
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
  const pinBtn = document.createElement('button'); pinBtn.type = 'button'; pinBtn.className = 'gdf-btn'; pinBtn.textContent = '📌 Détacher une zone'; pinBtn.title = 'Clique ensuite sur n’importe quel cadre de la page (plan, tableau, consigne…) pour l’ouvrir dans une fenêtre flottante';
  let pinMode = false, hov = null;
  const pinOff = () => { pinMode = false; hov?.classList.remove('gdf-hover'); hov = null; document.documentElement.classList.remove('gdf-pin'); pinBtn.textContent = '📌 Détacher une zone'; };
  const pickable = t => { const b = t?.closest?.(ZONE); if (!b || b.closest('.gdf-win, .gdf-dock, header, nav, #catalog') || b.matches('main, body, html, #sheet')) return null; return b; };
  pinBtn.onclick = e => { e.stopPropagation(); if (pinMode) return pinOff(); pinMode = true; document.documentElement.classList.add('gdf-pin'); pinBtn.textContent = '✕ Annuler (clique un cadre)'; };
  document.addEventListener('mouseover', e => { if (!pinMode) return; const b = pickable(e.target); if (b === hov) return; hov?.classList.remove('gdf-hover'); hov = b; b?.classList.add('gdf-hover'); }, true);
  document.addEventListener('click', e => { if (!pinMode || e.target.closest('.gdf-dock')) return; e.preventDefault(); e.stopPropagation(); const b = pickable(e.target); pinOff(); if (b) openWin(b); }, true);
  document.addEventListener('keydown', e => { if (pinMode && e.key === 'Escape') pinOff(); });
  dock.append(list, docsBtn, pinBtn, fsBtn);
  const attach = () => { if (!dock.isConnected) document.body.append(dock); };

  const ZONE = 'section, article, figure, fieldset, details, table, .card, .panel, .doc, [class*="doc"], [class*="card"], [class*="panel"], div[class]';
  function blocFromHead(h) {
    let b = h.closest('details') && h.matches('summary') ? h.parentElement : h.parentElement?.closest(ZONE);
    if (h.matches('caption')) b = h.closest('table');
    if (!b || b === document.body || b.matches('main, body, html, #sheet, #catalog, .gdf-win, .gdf-dock') || b.closest('.gdf-win, .gdf-dock, header, nav, #catalog, #st-sms, #st-ring')) return null;
    const r = b.getBoundingClientRect(); if (r.height > innerHeight * 2.6 || r.width < 120) return null;
    if (b.querySelectorAll('input:not([type=hidden]), textarea, select').length > 3) return null; // zone de questions, pas un document
    return b;
  }
  function docs() {
    const set = new Set([...document.querySelectorAll(DOCS)].filter(d => d.querySelector(':scope > summary')));
    for (const d of document.querySelectorAll(DOC_CLASSES)) if (d.getBoundingClientRect().height > 30 && !d.matches('main, body')) set.add(d);
    for (const h of document.querySelectorAll(HEAD)) { if (!DOC_TITRE.test(h.textContent || '')) continue; const b = blocFromHead(h); if (b) set.add(b); }
    // ni doublon imbriqué, ni élément déjà flottant, ni bloc invisible
    const list = [...set].filter(d => !d.closest('.gdf-win, .gdf-dock') && d.isConnected && (d.offsetParent !== null || d.matches('details')));
    return list.filter(d => !list.some(o => o !== d && o.contains(d)));
  }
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
      const s = headOf(d) || (() => { const x = document.createElement('div'); x.className = 'gdf-barre-doc'; d.prepend(x); return x; })();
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
  const start = () => { scan(); new MutationObserver(later).observe(document.body, { childList: true, subtree: true, attributes: true, attributeFilter: ['hidden', 'open'] }); }; // RC9 : rescan aussi quand une section cachée devient visible (après connexion)
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', start, { once: true }); else start();
  // P2 · 16/12 : un document détaché doit rester dans le PDF imprimé. Avant l'impression on le remet
  // à sa place dans la page (les champs de réponse gardent leur valeur : le nœud est déplacé, pas recréé),
  // et on rouvre les mêmes fenêtres juste après.
  let aRouvrir = [];
  const redocker = () => { if (!wins.size) return; if (!aRouvrir.length) aRouvrir = [...wins.keys()]; for (const w of [...wins.values()]) w.close(); };
  const rouvrir = () => { const l = aRouvrir; aRouvrir = []; for (const d of l) if (d.isConnected) openWin(d); scan(); };
  addEventListener('beforeprint', redocker);
  addEventListener('afterprint', rouvrir);
  if (window.matchMedia) { const mq = matchMedia('print'); mq.addEventListener?.('change', e => { if (e.matches) redocker(); else rouvrir(); }); }

  window.GATLDocsFlottants = { ouvrir: openWin, scan, redocker, rouvrir,
    fermerTout: () => { aRouvrir = []; for (const w of [...wins.values()]) w.close(); },
    get ouvertes() { return wins.size; } };
})();

// 18/12 · couche smartphone (mobile.js, même dossier) : uniquement sous 760 px de large.
(() => { try { const src = document.currentScript && document.currentScript.src; if (!src || window.__gatlMobile || document.getElementById('gatl-mobile-js')) return; const s = document.createElement('script'); s.id = 'gatl-mobile-js'; s.src = new URL('mobile.js', src).href; document.head.append(s); } catch {} })();
