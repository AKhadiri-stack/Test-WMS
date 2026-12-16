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
  async function check() {
    if (await teacherPreview()) return;
    const token = sessionStorage.getItem('gatl-plateforme-eleve');
    if (!token) { fail('Connecte-toi avec ton code élève pour voir les exercices ouverts à ta classe.'); return; }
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
