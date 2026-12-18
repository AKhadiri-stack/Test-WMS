'use strict';
/* 18/12 · Couche smartphone commune (environ 360 à 430 px, écran tactile).
   Chargée par fenetres-docs.js, donc par toutes les pages élèves qui ont « Ouvrir à côté ».
   Tout est limité aux écrans de moins de 760 px : l'affichage sur ordinateur et sur Chromebook ne change pas.
   - aucune page plus large que l'écran : tableaux et documents défilent dans leur cadre ;
   - boutons et champs d'au moins 44 px, champs en 16 px (pas de zoom automatique sur iPhone) ;
   - marges imbriquées réduites pour garder une colonne de lecture lisible ;
   - barre d'outils « Documents / Détacher / Plein écran » repliée derrière un seul bouton ;
   - fenêtre « Ouvrir à côté » affichée en panneau du bas, la page reste lisible au-dessus.
   Aucun envoi réseau, aucune donnée enregistrée : uniquement l'affichage. */
(() => {
  if (window.__gatlMobile) return; window.__gatlMobile = true;
  const MQ = '(max-width: 760px)';
  const css = `
  .gdf-dock .gm-outils{display:none}
  @media ${MQ} {
    html{-webkit-text-size-adjust:100%;text-size-adjust:100%}
    body{overflow-wrap:break-word}
    fieldset{min-width:0;max-width:100%}
    img,video{max-width:100%;height:auto}
    iframe{max-width:100%}
    pre{white-space:pre-wrap;overflow-x:auto}
    table.gm-large{display:block;max-width:100%;overflow-x:auto;-webkit-overflow-scrolling:touch;overscroll-behavior-x:contain}
    .gm-cadre{max-width:100%;overflow-x:auto;-webkit-overflow-scrolling:touch}
    .gm-petit{font-size:12.5px!important}
    /* cibles tactiles */
    button,[role=button],input[type=button],input[type=submit],input[type=reset],.btn,a.btn,select{min-height:44px}
    summary{min-height:44px;padding-block:.55rem;box-sizing:border-box}
    input:not([type=checkbox]):not([type=radio]):not([type=range]):not([type=file]):not([type=hidden]),select,textarea{font-size:16px!important;min-height:44px;max-width:100%;box-sizing:border-box}
    textarea{min-height:7.5rem}
    input[type=checkbox],input[type=radio]{width:22px;height:22px;min-width:22px}
    label:has(> input[type=checkbox]),label:has(> input[type=radio]){min-height:44px;display:flex;align-items:center;gap:.5rem}
    input[type=range]{min-height:44px}
    .gdf-open{min-height:40px;padding:8px 12px;font-size:14px;margin:6px 0 0}
    .docsRappel{min-height:44px;padding:8px 12px}
    /* colonnes de lecture : marges imbriquées réduites (atelier.css et portail élèves) */
    main{padding-inline:8px}
    .work,#sheet.work{padding:12px 10px}
    section.annex,.annex{padding-inline:8px}
    .docsEtape{padding:8px 6px;border-left-width:3px}
    details.workDoc{padding-inline:6px}
    .proPaper{padding-inline:8px}
    .gm-decolle{position:relative!important;top:auto!important}
    /* barre d'outils flottante : un seul bouton, déplié à la demande */
    .gdf-dock{right:8px;bottom:calc(10px + env(safe-area-inset-bottom,0px));gap:6px}
    .gdf-dock:not(.gm-ouvert)>:not(.gm-outils){display:none!important}
    .gdf-dock .gdf-btn{min-height:44px;padding:10px 16px}
    .gdf-dock .gm-outils{display:block;width:48px;height:48px;padding:0;border-radius:50%;font-size:20px;line-height:1}
    .gdf-dock.gm-ouvert .gm-outils{background:#f07628}
    .gdf-list{max-width:calc(100vw - 24px)}
    .gdf-list button{min-height:44px}
    /* fenêtre « Ouvrir à côté » : panneau du bas, la page défile au-dessus */
    .gdf-win{left:0!important;right:0!important;top:auto!important;bottom:0!important;width:100%!important;height:52vh!important;height:52dvh!important;max-width:none;min-width:0;border-radius:14px 14px 0 0;resize:none;padding-bottom:env(safe-area-inset-bottom,0px)}
    .gdf-win.gm-grand{height:86vh!important;height:86dvh!important}
    .gdf-win.gdf-min{height:auto!important}
    .gdf-head{cursor:default;padding:4px 6px 4px 12px}
    .gdf-head button{min-width:44px;height:44px;font-size:17px}
    .gdf-body{-webkit-overflow-scrolling:touch;overscroll-behavior:contain}
    .gdf-body table{display:block;max-width:100%;overflow-x:auto}
    body.gm-panneau{padding-bottom:54vh!important}
    .bar,.saveStrip{padding-right:62px!important}
    body.gm-panneau .gdf-dock{display:none}
  }`;
  const style = document.createElement('style'); style.id = 'gatl-mobile-css'; style.textContent = css; document.head.append(style);
  const mq = matchMedia(MQ);

  // tableaux plus larges que leur colonne : défilement horizontal dans le cadre, pas dans la page
  function cadrer() {
    if (!mq.matches) return;
    const W = document.documentElement.clientWidth;
    for (const t of document.querySelectorAll('table:not(.gm-large)')) {
      if (t.closest('.gdf-win')) continue;
      const box = t.parentElement; if (!box) continue;
      if (t.scrollWidth > box.clientWidth + 2 || t.getBoundingClientRect().right > W + 1) t.classList.add('gm-large');
    }
    // autres blocs trop larges (schémas, grilles) : on les fait défiler dans leur cadre
    for (const e of document.querySelectorAll('svg, canvas, .scroll, figure, .plan, [class*="grid"], [class*="schema"]')) {
      if (e.closest('.gdf-win, .gdf-dock, .gm-cadre')) continue;
      const r = e.getBoundingClientRect();
      if (r.width > 0 && r.right > W + 1 && e.parentElement && e.parentElement !== document.body) e.parentElement.classList.add('gm-cadre');
    }
    // texte de tableau ou de légende sous 12 px : remonté à 12,5 px
    for (const e of document.querySelectorAll('th, td, small, label, figcaption, caption, .muted')) {
      if (e.classList.contains('gm-petit') || !e.textContent.trim()) continue;
      if (parseFloat(getComputedStyle(e).fontSize) < 12) e.classList.add('gm-petit');
    }
  }
  // en-têtes collés en haut de l'écran et trop hauts : ils redeviennent normaux sur téléphone
  function decoller() {
    if (!mq.matches) return;
    for (const e of document.querySelectorAll('body header, body .top, body .topbar')) {
      const cs = getComputedStyle(e);
      if ((cs.position === 'sticky' || cs.position === 'fixed') && e.getBoundingClientRect().height > innerHeight * 0.12 && !e.closest('.gdf-win')) e.classList.add('gm-decolle');
    }
  }
  // barre d'outils de fenetres-docs.js repliée derrière un bouton
  function outils() {
    const dock = document.querySelector('.gdf-dock'); if (!dock || dock.querySelector('.gm-outils')) return;
    const b = document.createElement('button'); b.type = 'button'; b.className = 'gdf-btn gm-outils';
    b.textContent = '🧰'; b.setAttribute('aria-label', 'Outils d’affichage : documents, détacher une zone, plein écran'); b.setAttribute('aria-expanded', 'false');
    b.onclick = e => { e.stopPropagation(); const o = dock.classList.toggle('gm-ouvert'); b.setAttribute('aria-expanded', String(o)); b.textContent = o ? '✕' : '🧰'; };
    dock.append(b);
    // un choix dans la barre la replie
    dock.addEventListener('click', e => { const t = e.target.closest('.gdf-btn'); if (t && t !== b && !/Documents/.test(t.textContent)) setTimeout(() => { dock.classList.remove('gm-ouvert'); b.textContent = '🧰'; b.setAttribute('aria-expanded', 'false'); }, 0); });
  }
  // fenêtres « Ouvrir à côté » : bouton agrandir/réduire le panneau, et espace laissé en bas de page
  function fenetres() {
    const wins = [...document.querySelectorAll('.gdf-win')];
    document.body.classList.toggle('gm-panneau', mq.matches && wins.some(w => !w.classList.contains('gdf-min')));
    for (const w of wins) {
      const head = w.querySelector('.gdf-head'); if (!head || head.querySelector('.gm-taille')) continue;
      const b = document.createElement('button'); b.type = 'button'; b.className = 'gm-taille'; b.textContent = '↕'; b.title = 'Agrandir ou réduire le panneau';
      b.onclick = e => { e.stopPropagation(); w.classList.toggle('gm-grand'); };
      const fs = head.querySelector('[data-a="fs"]'); fs ? fs.before(b) : head.append(b);
      if (!mq.matches) b.hidden = true;
    }
    for (const b of document.querySelectorAll('.gdf-win .gm-taille')) b.hidden = !mq.matches;
  }
  let t = 0;
  const tout = () => { clearTimeout(t); t = setTimeout(() => { try { outils(); fenetres(); cadrer(); decoller(); } catch (e) { console.warn('Couche mobile', e); } }, 200); };
  const start = () => {
    tout();
    new MutationObserver(tout).observe(document.body, { childList: true, subtree: true, attributes: true, attributeFilter: ['class', 'open', 'hidden'] });
    addEventListener('resize', tout);
    mq.addEventListener?.('change', () => { if (!mq.matches) document.body.classList.remove('gm-panneau'); tout(); });
  };
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', start, { once: true }); else start();
})();
