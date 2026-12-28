(() => {
  'use strict';
  if (window.GATLHours) return;
  const root = document.documentElement;
  const endpoint = 'https://bknuhbaitmtmtvkfeyxf.supabase.co/rest/v1/rpc/gatl_student_hours';
  const apiKey = 'sb_publishable_vu4hGF4zOuoVznb37djYMQ_IVRzmro0';
  const refreshMs = 120000;
  const parisDate = new Intl.DateTimeFormat('fr-FR', { timeZone: 'Europe/Paris', dateStyle: 'full', timeStyle: 'short' });
  let vacation = null;
  let timer, pending, deadline, hasOpened = false, firstClosed = false;
  const pausedFrames = new Map();
  const state = window.GATLHours = { closed: false };

  root.dataset.gatlStudentHours = 'waiting';
  const style = document.createElement('style');
  style.textContent = `
    html[data-gatl-student-hours]:not([data-gatl-student-hours="open"]) body > :not(#gatl-hours-message) { display:none !important; }
    html[data-gatl-student-hours]:not([data-gatl-student-hours="open"]) body { display:block !important; position:static !important; min-height:100vh; margin:0; background:#eef4f8; color:#16324c; }
    #gatl-hours-message { display:none; }
    html[data-gatl-student-hours]:not([data-gatl-student-hours="open"]) #gatl-hours-message { display:block !important; position:fixed; box-sizing:border-box; top:12vh; left:50%; transform:translateX(-50%); width:min(42rem,calc(100% - 2rem)); padding:clamp(1.25rem,4vw,2.5rem); background:#fff; border:1px solid #d5e0e9; border-top:4px solid #ed922e; border-radius:.6rem; color:#16324c; font:1rem/1.5 system-ui,sans-serif; z-index:2147483647; }
    #gatl-hours-message h1 { font-size:clamp(1.5rem,4vw,2.1rem); line-height:1.15; margin:0 0 .75rem; }
    #gatl-hours-message p { margin:.5rem 0 0; }
  `;
  document.head.append(style);

  const updateMessage = () => {
    if (!document.body) return;
    let section = document.getElementById('gatl-hours-message');
    if (!section) {
      section = document.createElement('section');
      section.id = 'gatl-hours-message';
      section.setAttribute('role', 'status');
      section.append(document.createElement('h1'), document.createElement('p'));
      document.body.append(section);
    }
    const mode = root.dataset.gatlStudentHours;
    const vacationClosed = mode === 'closed' && vacation;
    const label = vacationClosed ? 'Vacances scolaires' : mode === 'closed' ? 'Accès élèves fermé' : 'Disponibilité des exercices';
    const detail = vacationClosed
      ? (Number.isFinite(vacation.reopens) ? `Les exercices rouvriront le ${parisDate.format(vacation.reopens)} (heure de Paris).` : 'Les exercices sont fermés pendant les vacances scolaires.')
      : mode === 'closed'
      ? 'Tu peux consulter les exercices et reprendre ton travail du lundi au vendredi, de 8 h 30 à 18 h, heure de Paris.'
      : mode === 'unavailable'
        ? 'La vérification des horaires est momentanément indisponible. Une nouvelle tentative se fera automatiquement.'
        : 'Vérification des horaires…';
    section.hidden = mode === 'open';
    if (section.firstChild.textContent !== label) section.firstChild.textContent = label;
    if (section.lastChild.textContent !== detail) section.lastChild.textContent = detail;
  };

  function show(mode) {
    state.closed = mode !== 'open';
    root.dataset.gatlStudentHours = mode;
    if (mode === 'closed') {
      if (!hasOpened) firstClosed = true;
      document.querySelectorAll('audio,video').forEach(media => media.pause());
      document.querySelectorAll('iframe').forEach(frame => {
        const src = frame.getAttribute('src');
        if (src && new URL(src, location.href).origin !== location.origin) {
          pausedFrames.set(frame, src);
          frame.removeAttribute('src');
        }
      });
    }
    if (mode === 'open') {
      hasOpened = true;
      for (const [frame, src] of pausedFrames) if (frame.isConnected) frame.setAttribute('src', src);
      pausedFrames.clear();
    }
    updateMessage();
  }

  function tick() {
    if (deadline && performance.now() >= deadline.time && deadline.open) show('closed');
  }

  function schedule(delay) {
    clearTimeout(timer);
    timer = setTimeout(sync, Math.max(50, delay));
  }

  async function check() {
    const started = performance.now();
    try {
      const result = await fetch(endpoint, {
        method: 'POST',
        headers: { apikey: apiKey, 'Content-Type': 'application/json' },
        body: '{}',
        cache: 'no-store',
        signal: AbortSignal.timeout(7000),
      });
      if (!result.ok) throw new Error('Horaires indisponibles');
      const status = await result.json();
      // Un compte fictif doté d'une exception horaire reste utilisable après 18 h.
      // Le jeton est vérifié par le serveur ; les autres élèves restent bloqués.
      if (!status.open) {
        let token = null;
        try { token = sessionStorage.getItem('cel:student:chateau-3d') || sessionStorage.getItem('gatl-plateforme-eleve'); } catch {}
        if (token) {
          try {
            const check = await fetch(endpoint.replace('/gatl_student_hours', '/cel_student_me'), {
              method: 'POST',
              headers: { apikey: apiKey, 'Content-Type': 'application/json' },
              body: JSON.stringify({ p_token: token }),
              cache: 'no-store',
              signal: AbortSignal.timeout(7000),
            });
            if (check.ok) {
              status.open = true;
              status.server_time = new Date().toISOString();
              status.next_change = new Date(Date.now() + 60000).toISOString();
              status.closure_reason = null;
            }
          } catch {}
        }
      }
      const elapsedUntilChange = Date.parse(status.next_change) - Date.parse(status.server_time);
      if (typeof status.open !== 'boolean' || !Number.isFinite(elapsedUntilChange) || elapsedUntilChange <= 0) {
        throw new Error('Horaires invalides');
      }

      // En cas de latence, fermer un peu plus tôt et ouvrir un peu plus tard.
      deadline = { open: status.open, time: (status.open ? started : performance.now()) + elapsedUntilChange };
      const mode = status.open && performance.now() < deadline.time ? 'open' : 'closed';
      vacation = mode === 'closed' && status.closure_reason === 'school_holiday'
        ? { reopens: Date.parse(status.reopens_at) }
        : null;
      if (mode === 'open' && firstClosed && !hasOpened) {
        location.reload();
        return;
      }
      show(mode);
      schedule(Math.min(refreshMs, deadline.time - performance.now()));
    } catch {
      tick();
      if (!deadline) show('unavailable');
      schedule(15000);
    }
  }

  function sync() {
    tick();
    if (!pending) pending = check().finally(() => { pending = null; });
  }

  /* RC8 · Mode test professeur. Actif seulement si l'adresse contient prof=1 ET qu'une session professeur
     valide est vérifiée auprès du serveur (jeton déposé par le portail professeur, durée 2 h, contrôle
     cel_is_teacher). Un élève ne peut donc pas l'activer. Les horaires des élèves ne changent pas, et le
     serveur continue d'appliquer ses propres contrôles à toute donnée élève. */
  async function modeTestProfesseur() {
    const params = new URLSearchParams(location.search + '&' + (location.hash.split('?')[1] || ''));
    if (params.get('prof') !== '1') return false;
    let jeton = null;
    try { const t = JSON.parse(localStorage.getItem('gatl-mode-test-prof') || 'null'); if (t?.token && t.exp > Date.now()) jeton = t.token; } catch {}
    if (!jeton) return false;
    const projet = endpoint.split('/rest/')[0];
    try {
      const r = await fetch(projet + '/rest/v1/rpc/cel_is_teacher', { method: 'POST', cache: 'no-store',
        headers: { apikey: apiKey, Authorization: 'Bearer ' + jeton, 'Content-Type': 'application/json' }, body: '{}', signal: AbortSignal.timeout(7000) });
      return r.ok && (await r.json()) === true;
    } catch { return false; }
  }
  function bandeauTest() {
    if (!document.body || document.getElementById('gatl-bandeau-test-prof')) return;
    const b = document.createElement('div'); b.id = 'gatl-bandeau-test-prof'; b.setAttribute('role', 'status'); b.dataset.gfIgnore = '';
    b.textContent = 'Mode test professeur · hors horaires · démonstration : rien n’est enregistré';
    const encart = document.querySelector('.sim3d');   // simulateur 3D : on s'intègre à l'encart existant, sans masquer la barre d'outils
    if (encart) { b.style.cssText = 'display:block;font-weight:700;color:#112841'; encart.prepend(b); }
    else {
      b.style.cssText = 'position:fixed;left:50%;bottom:8px;transform:translateX(-50%);z-index:2147483646;background:#112841;color:#fff;border:2px solid #f1a648;border-radius:999px;padding:.25rem .8rem;font:600 12px system-ui;pointer-events:none;max-width:calc(100vw - 20px);text-align:center;opacity:.95';
      document.body.append(b);
    }
    // Écran de connexion de démonstration (code fictif DEMO-0001 proposé) : le professeur entre directement.
    const essai = () => {
      const f = [...document.querySelectorAll('form')].find(x => /DEMO-0001/.test(x.textContent || ''));
      if (!f || f.dataset.gatlTestProf) return false;
      const champ = f.querySelector('input:not([type=hidden])'); if (champ && !champ.value) champ.value = 'DEMO-0001';
      f.dataset.gatlTestProf = '1'; f.requestSubmit ? f.requestSubmit() : f.submit(); return true;
    };
    let n = 0; const t = setInterval(() => { if (essai() || ++n > 20) clearInterval(t); }, 500);
  }

  document.addEventListener('DOMContentLoaded', updateMessage, { once: true });
  modeTestProfesseur().then(prof => {
    if (prof) {
      state.teacherTest = true; root.dataset.gatlTestProf = '1'; show('open');
      document.readyState === 'loading' ? document.addEventListener('DOMContentLoaded', bandeauTest, { once: true }) : bandeauTest();
      return;
    }
    document.addEventListener('visibilitychange', () => { if (!document.hidden) sync(); });
    window.addEventListener('focus', sync);
    window.addEventListener('pageshow', sync);
    sync();
  });
})();
