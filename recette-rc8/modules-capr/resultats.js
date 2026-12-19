'use strict';
/* P1 · 16/12 · Résultats CAP R enregistrés côté serveur (gatl-dev).
   Avant : brouillons et notes restaient dans le navigateur, et acces.js les effaçait au changement d'élève.
   Maintenant :
     · chaque module ouvre une « tentative » liée à l'élève, à sa classe, au module et à son numéro de tentative ;
     · le brouillon part au serveur (au plus une fois toutes les 3 s) ; la note part à la remise ;
     · au retour de l'élève, le brouillon et les notes reviennent du serveur, sur n'importe quel poste ;
     · le stockage local reste utilisé comme copie de secours, mais rangé par élève : sur un poste partagé,
       l'élève suivant ne voit pas les réponses du précédent et celles du précédent ne sont pas effacées.
   Sans session élève (aperçu professeur), tout reste local : aucun appel au serveur.
   À charger AVANT le script du module (balise sans defer). */
(() => {
  if (window.GATLCapR) return;
  const API = 'https://bknuhbaitmtmtvkfeyxf.supabase.co', KEY = 'sb_publishable_vu4hGF4zOuoVznb37djYMQ_IVRzmro0';
  const PAGES = { 'ligne-95.html': 'capr-ligne95', 'bons-mots.html': 'capr-mots', 'info-voyageurs.html': 'capr-info', 'client-mecontent.html': 'capr-reclam', 'jeux-de-role.html': 'capr-roles' };
  const page = location.pathname.split('/').pop() || 'index.html';
  const MODULE = PAGES[page] || null;
  const token = () => { try { return sessionStorage.getItem('gatl-plateforme-eleve'); } catch { return null; } };
  const brut = { get: localStorage.getItem.bind(localStorage), set: localStorage.setItem.bind(localStorage), del: localStorage.removeItem.bind(localStorage) };
  let eleve = null, run = null, etatServeur = null, enLigne = false, erreur = null;

  async function rpc(nom, args) {
    const r = await fetch(API + '/rest/v1/rpc/' + nom, { method: 'POST', headers: { apikey: KEY, 'Content-Type': 'application/json' }, body: JSON.stringify(args), cache: 'no-store' });
    const d = await r.json().catch(() => null);
    if (!r.ok) throw new Error(d?.message || 'serveur');
    return d;
  }

  // --- rangement par élève : 'gatl-modules:x' devient 'gatl-modules:e<id>:x' ---
  const prefixe = k => (eleve && typeof k === 'string' && k.startsWith('gatl-modules:')) ? 'gatl-modules:e' + eleve + ':' + k.slice(13) : k;
  localStorage.getItem = function (k) { return brut.get(prefixe(k)); };
  localStorage.setItem = function (k, v) { const r = brut.set(prefixe(k), v); try { pousser(k, v); } catch {} return r; };
  localStorage.removeItem = function (k) { return brut.del(prefixe(k)); };

  // --- envoi au serveur ---
  let minuteur = 0, dernierEtat = null;
  const estNote = v => { try { const o = JSON.parse(v); return o && typeof o.note === 'number' ? o : null; } catch { return null; } };
  async function ouvrirRun() {
    if (run || !enLigne || !MODULE) return run;
    const d = await rpc('capr_open', { p_token: token(), p_module: MODULE });
    run = d.run; return run;
  }
  function pousser(cle, valeur) {
    if (!enLigne || !MODULE || typeof cle !== 'string' || !cle.startsWith('gatl-modules:')) return;
    const note = cle === 'gatl-modules:' + MODULE ? estNote(valeur) : null;
    if (note) {                     // remise : note définitive du module
      const det = detail();         // figé tout de suite : le module efface son brouillon juste après
      (async () => { try {
        await ouvrirRun();
        const d = await rpc('capr_submit', { p_token: token(), p_run: run, p_score: note.note, p_max: 20, p_detail: det, p_serie: note.serie ?? null });
        run = null;                 // la tentative suivante repartira sur un nouveau numéro
        if (typeof d?.note === 'number' && d.note !== note.note) brut.set(prefixe(cle), JSON.stringify({ ...note, note: d.note, brut: note.note }));
        signal('✓ Note envoyée à ton professeur : ' + String(d.note).replace('.', ',') + ' / 20 (tentative ' + d.tentative + ')');
      } catch (e) { signal('⚠ Note gardée sur cet ordinateur : ' + e.message, true); } })();
      return;
    }
    clearTimeout(minuteur);         // brouillon : au plus un envoi toutes les 3 s
    minuteur = setTimeout(async () => { try {
      await ouvrirRun(); if (!run) return;
      const etat = ramasserEtat(); const texte = JSON.stringify(etat);
      if (texte === dernierEtat) return; dernierEtat = texte;
      await rpc('capr_save', { p_token: token(), p_run: run, p_state: etat, p_serie: serie() });
    } catch {} }, 3000);
  }
  const serie = () => { const v = brut.get(prefixe('gatl-modules:serie:' + (MODULE || '').replace(/^capr-/, ''))) || brut.get(prefixe('gatl-modules:serie:' + MODULE)); return v ? Number(v) : null; };
  // toutes les clés locales du module : brouillon de manche, série, note
  function ramasserEtat() {
    const court = (MODULE || '').replace(/^capr-/, ''), out = {};
    for (let i = 0; i < localStorage.length; i++) {
      const k = localStorage.key(i); if (!k) continue;
      const nu = eleve ? k.replace('gatl-modules:e' + eleve + ':', 'gatl-modules:') : k;
      if (!nu.startsWith('gatl-modules:')) continue;
      const reste = nu.slice(13);
      if (reste.startsWith(court + ':') || reste.startsWith(MODULE + ':') || reste === 'serie:' + court || reste === 'serie:' + MODULE) out[reste] = brut.get(k);
    }
    return out;
  }
  const detail = () => { const e = ramasserEtat(); const d = {}; for (const k in e) { try { d[k] = JSON.parse(e[k]); } catch { d[k] = e[k]; } } return d; };

  function signal(texte, souci) {
    let z = document.getElementById('capr-sync');
    if (!z) { z = document.createElement('div'); z.id = 'capr-sync'; z.style.cssText = 'position:fixed;left:14px;bottom:14px;z-index:2147483100;background:#102b48;color:#fff;border-radius:10px;padding:8px 12px;font:600 13px system-ui,sans-serif;box-shadow:0 4px 14px #0004;max-width:min(420px,88vw)'; document.body.append(z); }
    z.style.background = souci ? '#8a3b2f' : '#102b48'; z.textContent = texte; clearTimeout(z._t); z._t = setTimeout(() => z.remove(), souci ? 9000 : 5000);
  }

  // --- démarrage : on récupère l'élève, son brouillon et ses notes avant que le module ne lise le stockage ---
  const pret = (async () => {
    const t = token(); if (!t) return { mode: 'local' };
    try {
      const mine = await rpc('capr_mine', { p_token: t });
      eleve = mine?.eleve?.id || null; enLigne = !!eleve;
      if (!eleve) return { mode: 'local' };
      try { brut.set('gatl-capr:nom', mine.eleve.nom || mine.eleve.identifiant || ''); brut.set('gatl-capr:classe', mine.classe || ''); brut.set('gatl-capr:eleve', eleve); } catch {}
      for (const [mod, info] of Object.entries(mine.modules || {})) {
        if (typeof info?.note === 'number') brut.set('gatl-modules:e' + eleve + ':' + mod, JSON.stringify({ note: info.note, serie: info.serie ?? 0, date: Date.parse(info.derniere) || Date.now(), tentatives: info.tentatives }));
      }
      if (MODULE) {
        const d = await rpc('capr_open', { p_token: t, p_module: MODULE });
        run = d.run; etatServeur = d.etat || {};
        for (const [k, v] of Object.entries(etatServeur)) if (typeof v === 'string') brut.set('gatl-modules:e' + eleve + ':' + k, v);
        dernierEtat = JSON.stringify(ramasserEtat());
        if (d.tentative > 1 || Object.keys(etatServeur).length) setTimeout(() => signal('Tentative ' + d.tentative + ' · tes réponses précédentes ont été retrouvées.'), 400);
      }
      return { mode: 'serveur', eleve, run };
    } catch (e) { erreur = e.message; return { mode: 'local', erreur: e.message }; }
  })();

  window.GATLCapR = { pret, get mode() { return enLigne ? 'serveur' : 'local'; }, get eleve() { return eleve; }, get erreur() { return erreur; }, rpc, signal, ramasserEtat };
})();
