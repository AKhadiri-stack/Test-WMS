'use strict';
/* RC9 · Envoi au serveur des résultats des modules d'entraînement (gatl-dev).
   Chaque module enregistre déjà sa note sous la clé « gatl-modules:<module> » ({ note sur 20, serie, date }) ;
   le plan de tournée l'enregistre mission par mission (« gatl-tournee:res:m1 » … m4).
   Ce script intercepte ces enregistrements et les transmet sous le code de l'élève (gatl_module_submit) :
   le professeur les retrouve dans le Bilan CPro, le portfolio de l'élève et l'historique.
   Sans session élève (ordinateur personnel, aperçu professeur), tout reste local, comme avant.
   À charger avant le script du module. */
(() => {
  if (window.GATLModules) return;
  const API = 'https://bknuhbaitmtmtvkfeyxf.supabase.co', KEY = 'sb_publishable_vu4hGF4zOuoVznb37djYMQ_IVRzmro0';
  const token = () => { try { return sessionStorage.getItem('gatl-plateforme-eleve'); } catch { return null; } };
  const set = localStorage.setItem.bind(localStorage), get = localStorage.getItem.bind(localStorage);
  let bandeau = null;
  function signal(t, ok = true) {
    if (!document.body) return addEventListener('DOMContentLoaded', () => signal(t, ok), { once: true });
    bandeau ||= Object.assign(document.createElement('div'), { role: 'status' });
    bandeau.style.cssText = `position:fixed;left:50%;bottom:16px;transform:translateX(-50%);z-index:2147483600;max-width:min(560px,92vw);padding:10px 16px;border-radius:12px;font:600 14px/1.35 system-ui,sans-serif;box-shadow:0 6px 20px #0003;color:#fff;background:${ok ? '#1f8a52' : '#a35b00'}`;
    bandeau.textContent = t; document.body.append(bandeau); clearTimeout(bandeau.t); bandeau.t = setTimeout(() => bandeau.remove(), 6000);
  }
  async function envoyer(module, note, detail) {
    const t = token();
    if (!t) { signal('Résultat enregistré sur cet ordinateur. Connecte-toi au portail élèves pour que ton professeur le reçoive.', false); return; }
    try {
      const r = await fetch(API + '/rest/v1/rpc/gatl_module_submit', { method: 'POST', headers: { apikey: KEY, 'Content-Type': 'application/json' }, cache: 'no-store',
        body: JSON.stringify({ p_token: t, p_module: module, p_score: Math.max(0, Math.min(20, note)), p_max: 20, p_detail: detail || {} }) });
      const d = await r.json().catch(() => null);
      if (!r.ok) throw new Error(d?.message || 'serveur');
      if (!d?.doublon) signal('✓ Résultat envoyé à ton professeur : ' + String(d.note).replace('.', ',') + ' / 20 (tentative ' + d.tentative + ')');
    } catch (e) {
      const m = String(e?.message || '');
      signal(/ACCES_ELEVES_FERME/.test(m) ? 'Hors des horaires d’ouverture : ton résultat reste sur cet ordinateur.' : /SESSION/.test(m) ? 'Ta session a expiré : reconnecte-toi au portail pour envoyer ton résultat.' : 'Envoi impossible pour le moment : ton résultat reste sur cet ordinateur.', false);
    }
  }
  const lire = v => { try { return JSON.parse(v); } catch { return null; } };
  const MODULES = new Set(['plateau-visite', 'plateau', 'risques', 'reception', 'adressage', 'stocks', 'inventaire', 'palettisation', 'emballage', 'picking', 'plaque', 'chargement', 'cmr', 'incoterms', 'modes', 'tournee', 'conduite', 'cout', 'indicateurs', 'quiz']);
  localStorage.setItem = function (k, v) {
    const r = set(k, v);
    try {
      if (typeof k === 'string' && MODULES.has(k.slice(13)) && k.startsWith('gatl-modules:')) {
        const o = lire(v); if (o && typeof o.note === 'number') envoyer(k.slice(13), o.note, { serie: o.serie ?? null, date: o.date ?? null });
      } else if (typeof k === 'string' && /^gatl-tournee:res:m[1-4]$/.test(k)) {
        // même calcul que la page Bilan : moyenne des missions réalisées, ramenée sur 20
        const L = ['m1', 'm2', 'm3', 'm4'].map(m => lire(get('gatl-tournee:res:' + m))).filter(x => x && typeof x.auto === 'number');
        if (L.length) envoyer('tournee', Math.round(L.reduce((s, x) => s + x.auto, 0) / L.length / 16 * 20 * 2) / 2, { missions: L.length + '/4' });
      }
    } catch {}
    return r;
  };
  window.GATLModules = { envoyer, get connecte() { return !!token(); } };
})();
