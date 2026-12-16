'use strict';
/* RC8 · « Que dois-je faire maintenant ? » — parcours guidé de l'élève dans le portail.
   Une seule action principale, choisie dans cet ordre :
     1. reprendre le brouillon commencé le plus récemment ;
     2. commencer le premier exercice attribué non commencé (ordre du catalogue du professeur) ;
     3. sinon : tout est rendu, consulter ses notes.
   Les simulations 3D n'entrent jamais dans ce parcours : elles restent un module libre à part
   (leurs résultats continuent de remonter vers les notes et les compétences). */
const GATLParcours = (() => {
  const el = (t, x, c) => { const e = document.createElement(t); if (x != null) e.textContent = x; if (c) e.className = c; return e; };
  const ETAPES = ['Ouvre l’exercice', 'Lis la situation et les documents', 'Réponds : tout s’enregistre seul', 'Relis, puis « Rendre mon travail »'];
  const css = document.createElement('style');
  css.textContent = `
  #gf-maintenant{background:#fff;border:2px solid #1e88e5;border-left:8px solid #f1a648;border-radius:1rem;padding:1rem 1.2rem;margin:0 0 1rem;box-shadow:0 6px 20px rgba(17,40,65,.08)}
  #gf-maintenant h2{margin:0 0 .3rem;font-size:1.35rem;color:#112841}
  #gf-maintenant .gp-action{display:flex;flex-wrap:wrap;align-items:center;gap:.8rem;margin:.6rem 0}
  #gf-maintenant .gp-action p{margin:0;flex:1;min-width:14rem;font-size:1.05rem}
  #gf-maintenant .gp-go{font-size:1.05rem;padding:.75rem 1.2rem;border-radius:.6rem;border:0;background:#1565c0;color:#fff;font-weight:700;cursor:pointer}
  #gf-maintenant .gp-go:focus-visible{outline:3px solid #f1a648;outline-offset:3px}
  #gf-maintenant ol{display:flex;flex-wrap:wrap;gap:.4rem;list-style:none;padding:0;margin:.6rem 0 0;counter-reset:gp}
  #gf-maintenant li{counter-increment:gp;flex:1;min-width:9.5rem;background:#e8f0f7;border-radius:.6rem;padding:.45rem .6rem;font-size:.9rem;color:#173a57}
  #gf-maintenant li::before{content:counter(gp);display:inline-grid;place-items:center;width:1.4rem;height:1.4rem;margin-right:.35rem;border-radius:50%;background:#112841;color:#fff;font-weight:700;font-size:.8rem}
  #gf-maintenant li.gp-ici{background:#fff2df;outline:2px solid #f1a648}
  #gf-maintenant .gp-compteurs{display:flex;flex-wrap:wrap;gap:.5rem;margin:.2rem 0 0;font-size:.9rem;color:#476177}
  #gf-maintenant .gp-compteurs b{color:#112841}
  #gf-maintenant .gp-3d{margin-top:.7rem;font-size:.92rem}
  #gf-maintenant .gp-3d button{margin-left:.4rem;border:1px solid #1565c0;background:#fff;color:#1565c0;border-radius:.5rem;padding:.35rem .7rem;font-weight:600;cursor:pointer}`;
  document.head.append(css);

  function afficher({ missions = [], attempts = [], gameStatus = new Map(), boutons = new Map(), isWms = id => /^PORT-WMS-/.test(id), avant }) {
    let zone = document.getElementById('gf-maintenant');
    if (!zone) { zone = el('section'); zone.id = 'gf-maintenant'; zone.setAttribute('aria-labelledby', 'gp-titre'); }
    zone.replaceChildren();
    const h = el('h2', 'Que dois-je faire maintenant ?'); h.id = 'gp-titre'; zone.append(h);
    const exos = missions.filter(m => !isWms(m.id));
    const copie = m => attempts.filter(a => a.mission_id === m.id && a.mission_version === m.version)
      .sort((a, b) => String(b.updated_at || '').localeCompare(String(a.updated_at || '')))[0];
    const etat = exos.map(m => ({ m, c: copie(m) }));
    const brouillons = etat.filter(x => x.c && x.c.status !== 'submitted')
      .sort((a, b) => String(b.c.updated_at || '').localeCompare(String(a.c.updated_at || '')));
    const nouveaux = etat.filter(x => !x.c);
    const rendus = etat.filter(x => x.c?.status === 'submitted');
    const notes = rendus.filter(x => x.c.grade);
    const c = el('p', null, 'gp-compteurs');
    c.innerHTML = `<span>À commencer : <b>${nouveaux.length}</b></span> · <span>En cours : <b>${brouillons.length}</b></span> · <span>Rendus : <b>${rendus.length}</b></span> · <span>Notés : <b>${notes.length}</b></span>`;
    const action = el('div', null, 'gp-action'); let ici = 0, cible = null, texte, libelle;
    if (brouillons.length) {
      cible = brouillons[0].m; ici = 2;
      const etape = Number(brouillons[0].c.current_step) || 0;
      texte = `Tu as commencé « ${cible.title} »${etape ? ' (tu étais à l’étape ' + (etape + 1) + ')' : ''}. Termine-le avant d’en ouvrir un autre.`;
      libelle = 'Reprendre mon brouillon';
    } else if (nouveaux.length) {
      cible = nouveaux[0].m; ici = 0;
      texte = `Prochain exercice : « ${cible.title} »${cible.duration ? ' · environ ' + cible.duration + ' min' : ''}.`;
      libelle = 'Commencer cet exercice';
    } else if (exos.length) {
      ici = 3; texte = notes.length ? 'Tout est rendu. Tes notes publiées sont affichées sous chaque exercice.' : 'Tout est rendu. Ton professeur va corriger tes copies.';
    } else {
      texte = 'Ton professeur n’a pas encore ouvert d’exercice. Reviens plus tard ou actualise la page.';
    }
    action.append(el('p', texte));
    if (cible && boutons.get(cible.id)) {
      const go = el('button', libelle, 'gp-go'); go.type = 'button';
      go.onclick = () => { const b = boutons.get(cible.id); b.scrollIntoView({ block: 'center', behavior: matchMedia('(prefers-reduced-motion: reduce)').matches ? 'auto' : 'smooth' }); b.click(); };
      action.append(go);
    }
    const ol = el('ol'); ETAPES.forEach((t, i) => { const li = el('li', t); if (i === ici && exos.length) { li.className = 'gp-ici'; li.setAttribute('aria-current', 'step'); } ol.append(li); });
    zone.append(c, action, ol);
    const jeux = missions.filter(m => isWms(m.id));
    if (jeux.length && boutons.get(jeux[0].id)) {
      const p = el('p', 'Entrepôt 3D : module libre pour t’entraîner à la conduite et à la manutention. Il ne remplace pas tes exercices.', 'gp-3d');
      const b = el('button', 'Aller à l’entrepôt 3D'); b.type = 'button';
      b.onclick = () => boutons.get(jeux[0].id).closest('section')?.scrollIntoView({ block: 'start' });
      p.append(b); zone.append(p);
    }
    if (!zone.isConnected && avant?.parentNode) avant.parentNode.insertBefore(zone, avant);
    return zone;
  }
  return { afficher };
})();
window.GATLParcours = GATLParcours;
