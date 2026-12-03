(() => {
  'use strict';
  if (window.GATLHours) return;
  const root = document.documentElement;
  const endpoint = 'https://vcrodgslfonzcwfoaqsg.supabase.co/rest/v1/rpc/gatl_student_hours';
  const apiKey = 'sb_publishable_ikYImUebaJgUTjz_dMKZmA_7rzbBfYj';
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

  document.addEventListener('DOMContentLoaded', updateMessage, { once: true });
  document.addEventListener('visibilitychange', () => { if (!document.hidden) sync(); });
  window.addEventListener('focus', sync);
  window.addEventListener('pageshow', sync);
  sync();
})();
