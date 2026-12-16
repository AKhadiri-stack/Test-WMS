(() => {
  'use strict';
  document.documentElement.style.visibility = 'hidden';
  const base = 'https://bknuhbaitmtmtvkfeyxf.supabase.co';
  const key = 'sb_publishable_vu4hGF4zOuoVznb37djYMQ_IVRzmro0';
  const ids = {
    'ligne-95.html': 'CAPR-LIGNE95',
    'bons-mots.html': 'CAPR-MOTS',
    'info-voyageurs.html': 'CAPR-INFO',
    'client-mecontent.html': 'CAPR-RECLAM'
  };
  const page = location.pathname.split('/').pop().toLowerCase();
  const fail = message => {
    document.body.replaceChildren();
    const main = document.createElement('main');
    main.style.cssText = 'max-width:640px;margin:12vh auto;padding:24px;font:16px/1.5 system-ui;color:#14263c';
    const title = document.createElement('h1');
    title.textContent = 'Accès aux exercices CAP R';
    const note = document.createElement('p');
    note.textContent = message;
    const link = document.createElement('a');
    link.href = '../plateforme-eleves.html';
    link.textContent = 'Retour au portail élèves';
    main.append(title, note, link);
    document.body.append(main);
  };
  const teacherToken = () => {
    try {
      const session = JSON.parse(sessionStorage.getItem('rc79-live-gatl-session-professeur') || 'null');
      const preview = JSON.parse(localStorage.getItem('gatl-mode-test-prof') || 'null');
      return session?.access_token || (preview?.exp > Date.now() ? preview.token : null);
    } catch { return null; }
  };
  async function teacherPreview() {
    if (new URLSearchParams(location.search).get('prof') !== '1') return false;
    const token = teacherToken();
    if (!token) return false;
    try {
      const response = await fetch(base + '/auth/v1/user', {headers:{apikey:key,Authorization:'Bearer ' + token},cache:'no-store'});
      return response.ok;
    } catch { return false; }
  }
  // Correctif 16/12 : en aperçu professeur, les liens internes (← Modules CAP, cartes) gardent ?prof=1 ;
  // sinon le retour à l'accueil redemandait un code élève.
  function keepQuery() {
    const q = new URLSearchParams(location.search), keep = new URLSearchParams();
    for (const k of ['prof', 'serie']) if (q.get(k)) keep.set(k, q.get(k));
    if (![...keep].length) return;
    document.querySelectorAll('a[href]').forEach(a => {
      const h = a.getAttribute('href'); if (!h || /^(https?:|mailto:|#|\.\.\/)/.test(h)) return;
      const u = new URL(h, location.href); for (const [k, v] of keep) if (!u.searchParams.has(k)) u.searchParams.set(k, v);
      a.setAttribute('href', u.pathname.split('/').pop() + u.search + u.hash);
    });
  }
  // Correctif 16/12 : un élève CAP R est renvoyé automatiquement du portail vers ces modules ;
  // il lui faut donc un bouton « Se déconnecter » ici (poste partagé), sinon il ne pouvait plus quitter sa session.
  function logoutButton(token) {
    const back = document.querySelector('header a.back[href*="plateforme-eleves"]');
    const b = document.createElement('button'); b.type = 'button'; b.className = 'back'; b.textContent = '⏻ Se déconnecter';
    b.style.cssText = 'background:none;border:0;color:inherit;cursor:pointer;font:inherit;text-decoration:underline';
    b.onclick = async () => {
      b.disabled = true;
      try { await fetch(base + '/rest/v1/rpc/cel_student_logout', { method:'POST', headers:{apikey:key,'Content-Type':'application/json'}, body:JSON.stringify({p_token:token}), cache:'no-store' }); } catch {}
      try { sessionStorage.removeItem('gatl-plateforme-eleve'); } catch {}
      location.replace('../plateforme-eleves.html');
    };
    if (back) back.replaceWith(b); else document.querySelector('header .right, header')?.append(b);
  }
  // Correctif 16/12 : les notes des modules sont gardées dans le navigateur ; sur un poste partagé,
  // l'élève suivant ne doit pas voir (ni « hériter ») des notes du précédent.
  async function ownNotes(token) {
    try {
      const r = await fetch(base + '/rest/v1/rpc/cel_student_me', { method:'POST', headers:{apikey:key,'Content-Type':'application/json'}, body:JSON.stringify({p_token:token}), cache:'no-store' });
      if (!r.ok) return; const me = await r.json(), id = me?.student?.id; if (!id) return;
      if (localStorage.getItem('gatl-capr:eleve') !== id) {
        for (const k of Object.keys(localStorage)) if (/^gatl-modules:capr-/.test(k) || /^gatl-modules:serie:capr-|^gatl-modules:serie:ligne95$/.test(k)) localStorage.removeItem(k);
        localStorage.setItem('gatl-capr:eleve', id);
        localStorage.setItem('gatl-capr:nom', me.student.display_name || me.student.identifier || '');
        localStorage.setItem('gatl-capr:classe', me.class?.code || '');
        if (page === 'index.html' || page === '') location.reload();
      }
    } catch {}
  }
  async function check() {
    keepQuery();
    if (await teacherPreview()) return;
    const token = sessionStorage.getItem('gatl-plateforme-eleve');
    if (!token) { fail('Connecte-toi avec ton code élève pour voir les exercices ouverts à ta classe.'); return; }
    await ownNotes(token);
    if (page === 'index.html' || page === '') logoutButton(token);
    try {
      const response = await fetch(base + '/rest/v1/rpc/gatl_student_open_activities', {
        method:'POST', headers:{apikey:key,'Content-Type':'application/json'},
        body:JSON.stringify({p_token:token}), cache:'no-store'
      });
      if (!response.ok) throw new Error('Vérification indisponible');
      const opened = new Set((await response.json()).map(item => item.activity_id));
      if (page === 'index.html') {
        document.querySelectorAll('a.mod').forEach(card => {
          const id = ids[card.getAttribute('href')?.split('?')[0]];
          if (!opened.has(id)) card.remove();
        });
        if (!document.querySelector('a.mod')) {
          const p = document.createElement('p');
          p.textContent = 'Aucun exercice de relation clientèle ouvert pour ta classe actuellement.';
          document.getElementById('grid')?.append(p);
        }
      } else if (!opened.has(ids[page])) {
        fail('Cet exercice est fermé pour ta classe. Demande à ton professeur de l’ouvrir.');
      }
    } catch {
      fail('Impossible de vérifier l’ouverture des exercices. Réessaie depuis le portail élèves.');
    }
  }
  addEventListener('DOMContentLoaded', () => {
    check().finally(() => { document.documentElement.style.visibility = 'visible'; });
  }, {once:true});
})();
