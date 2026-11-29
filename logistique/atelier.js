
'use strict';
const endpoint = 'https://vcrodgslfonzcwfoaqsg.supabase.co/rest/v1/rpc/';
const key = "sb_publishable_ikYImUebaJgUTjz_dMKZmA_7rzbBfYj";
const $ = id => document.getElementById(id);
const sessionKey = 'gatl-portail-session';
const previewParam = new URLSearchParams(location.search).get('apercu') || '';
const individualPage = Boolean(document.body.dataset.exercise);
const direct = document.body.dataset.exercise || (/^[A-Z0-9-]{2,60}$/.test(previewParam) ? previewParam : '');
const preview = Boolean(direct && (previewParam === '1' || previewParam === direct));
const baseHref = individualPage ? '../activites-gatl.html' : 'activites-gatl.html';
const printState = new Map();
let user = null, current = null, queue = Promise.resolve(), timer;
const el = (name, content, cls) => {
  const item = document.createElement(name);
  if (content != null) item.textContent = content;
  if (cls) item.className = cls;
  return item;
};
async function rpc(name, args = {}) {
  const response = await fetch(endpoint + name, {
    method: 'POST',
    headers: { apikey: key, 'Content-Type': 'application/json' },
    body: JSON.stringify(args)
  });
  const data = await response.json();
  if (!response.ok) throw new Error(data.message || 'Service indisponible');
  return data;
}
function show(id) {
  ['login','catalog','activity'].forEach(name => { $(name).hidden = name !== id; });
  if ($('accessWrap')) $('accessWrap').hidden = id !== 'login';
  $('logout').hidden = id === 'login';
}
function errText() { return 'Connexion au serveur impossible. Réessaie dans un instant.'; }
$('login').addEventListener('submit', async event => {
  event.preventDefault();
  const button = event.currentTarget.querySelector('button');
  button.disabled = true;
  $('loginStatus').textContent = 'Vérification du code…';
  try {
    const result = await rpc('gatl_portal_login', {p_code: $('code').value});
    if (result.error) { $('loginStatus').textContent = 'Code incorrect ou expiré. Vérifie le message reçu sur Pronote.'; return; }
    if (!result.demo) sessionStorage.setItem(sessionKey, result.token);
    user = result;
    $('code').value = '';
    $('loginStatus').textContent = '';
    await entry();
  } catch { $('loginStatus').textContent = errText(); }
  finally { button.disabled = false; }
});
async function catalog() {
  show('catalog');
  $('welcome').textContent = user.demo ? 'Démo professeur' : 'Tes activités';
  $('cards').replaceChildren();
  $('catalogStatus').textContent = 'Chargement…';
  if ($('courseFilter')) $('courseFilter').hidden = true;
  try {
    const [listing, dashboard] = await Promise.all([
      rpc('cel_catalog'),
      user.demo ? Promise.resolve(null) : rpc('cel_student_dashboard',{p_token:user.token})
    ]);
    const assigned = new Map((dashboard?.assignments || []).map(a => [a.mission_id,a]));
    const attempts = dashboard?.attempts || [];
    const modules = user.demo ? listing : listing.filter(m => assigned.has(m.id));
    modules.sort((a,b) => {
      const order = ['CEL-LOG-01','CMD150-04','CMD150-05','CMD150-06','LOG-INV-01'];
      const rank = m => order.includes(m.id) ? order.indexOf(m.id) : order.length;
      return rank(a) - rank(b);
    });
    if ($('courseFilter')) $('courseFilter').hidden = !modules.length;
    const featured = $('featured');
    if (featured) {
      const pilot = modules.find(m => m.id === 'CEL-LOG-01' && (user.demo || assigned.get(m.id)?.unlocked));
      featured.hidden = !pilot;
      const featuredButton = $('startPilot');
      if (pilot) {
        const attempt = attempts.find(a=>a.mission_id === pilot.id && a.team_id == null);
        featuredButton.textContent = attempt?.status === 'submitted' ? 'Voir ma copie' : attempt ? 'Reprendre le TP' : 'Commencer le TP';
        featuredButton.onclick = () => openMission(pilot,assigned.get(pilot.id),featuredButton);
      }
    }
    for (const item of modules) {
      const record = attempts.find(a => a.mission_id === item.id && a.team_id == null);
      const access = assigned.get(item.id);
      const card = el('article', null, 'card');
      card.dataset.title = [item.title,item.service,item.summary].filter(Boolean).join(' ').normalize('NFD').replace(/[\u0300-\u036f]/g,'').toLowerCase();
      card.append(el('small', [item.service,item.duration+' min'].filter(Boolean).join(' · ')), el('h2',item.title), el('p',item.summary));
      if (record?.grade) card.append(el('p', 'Note : ' + new Intl.NumberFormat('fr-FR').format(record.grade.score) + '/' + record.grade.max + (record.grade.comment ? ' · ' + record.grade.comment : '')));
      const button = el('button', record?.status === 'submitted' ? 'Voir ma copie' : (record ? 'Reprendre' : 'Ouvrir la mission'));
      button.disabled = Boolean(access && !access.unlocked);
      button.addEventListener('click', () => {
        openMission(item, access, button);
      });
      card.append(button);
      $('cards').append(card);
    }
    if ($('courseSearch')) {
      $('courseSearch').value = '';
      $('courseCount').textContent = modules.length + ' exercice(s)';
    }
    $('catalogStatus').textContent = user.demo ? 'Explore les missions. Les réponses saisies en démo restent dans cette page.' : (modules.length ? '' : 'Aucune activité attribuée pour le moment.');
  } catch (error) {
    if (/SESSION_INVALIDE/.test(error.message)) { await logout(); $('loginStatus').textContent = 'Session expirée. Entre de nouveau ton code.'; }
    else $('catalogStatus').textContent = errText();
  }
}
$('courseSearch')?.addEventListener('input',event=>{
  const term=event.target.value.trim().normalize('NFD').replace(/[\u0300-\u036f]/g,'').toLowerCase();
  let visible=0;
  for (const card of $('cards').children) {
    card.hidden=!card.dataset.title.includes(term);
    if (!card.hidden) visible++;
  }
  $('courseCount').textContent=visible+' exercice(s)';
});
function filled(value) {
  if (value == null) return false;
  if (typeof value === 'object') return Object.values(value).some(filled);
  return String(value).trim() !== '';
}
function inputSignal(kind,question,cells) {
  if (!current || !current.bank || current.closed || user?.demo) return;
  if (current.events.length >= 30) return;
  current.events.push({kind,detail:{question,...(cells ? {characters:cells} : {})}});
  clearTimeout(timer);
  timer=setTimeout(flush,650);
}
async function saveSignals(state,token) {
  if (!state.id || !state.events.length) return;
  const list=state.events.splice(0);
  try { await rpc('cel_log_events',{p_token:token,p_attempt:state.id,p_events:list}); }
  catch { state.events.unshift(...list); }
}
function safeDocument(markup) {
  const allowed = new Set(['P','DIV','SPAN','BR','B','STRONG','EM','I','U','UL','OL','LI','TABLE','THEAD','TBODY','TR','TH','TD','H3','H4','BLOCKQUOTE','DL','DT','DD','SUP','SUB']);
  const excluded = new Set(['SCRIPT','STYLE','IFRAME','OBJECT','SVG','MATH']);
  const copy = (parent, target) => {
    for (const node of parent.childNodes) {
      if (node.nodeType === Node.TEXT_NODE) target.append(document.createTextNode(node.textContent));
      else if (!excluded.has(node.tagName)) {
        const child = allowed.has(node.tagName) ? el(node.tagName.toLowerCase()) : document.createDocumentFragment();
        copy(node, child);
        target.append(child);
      }
    }
  };
  const fragment = document.createDocumentFragment();
  copy(new DOMParser().parseFromString(markup || '', 'text/html').body, fragment);
  return fragment;
}
function table(columns, rows, draw) {
  const wrap = el('div',null,'scroll'), grid = el('table'), head = el('thead'), hr = el('tr'), body = el('tbody');
  for (const col of columns || []) hr.append(el('th',col));
  head.append(hr);
  for (const row of rows || []) {
    const tr = el('tr');
    for (const value of row) { const td = el('td'); td.append(draw(value)); tr.append(td); }
    body.append(tr);
  }
  grid.append(head,body);
  wrap.append(grid);
  return wrap;
}
function localDraft() {
  if (user.demo || current.closed) return;
  try { sessionStorage.setItem(current.storage,JSON.stringify(current.answers)); } catch {}
}
function changed(id, value) {
  current.answers[id] = value;
  current.dirty = true;
  localDraft();
  if (user.demo) return;
  $('saveStatus').textContent = 'Enregistrement…';
  clearTimeout(timer);
  timer = setTimeout(() => flush(), 650);
}
function question(q, position) {
  const field = el('fieldset');
  const legend = el('legend', position + '. ' + q.label + (q.unit ? ' (' + q.unit + ')' : ''));
  field.append(legend);
  if (q.help) field.append(el('p',q.help,'muted'));
  const value = current.answers[q.id];
  const mark = (control, label) => {
    control.setAttribute('aria-label', label);
    control.disabled = current.closed;
    return control;
  };
  const input = (name, value, update, type = 'text') => {
    const control = mark(el(type === 'long' ? 'textarea' : 'input'),name);
    if (type === 'number') control.inputMode = 'decimal';
    control.value = value ?? '';
    let previous = String(control.value);
    control.addEventListener('input', event => {
      const inserted = typeof event.data === 'string' ? event.data.length : 0;
      const increase = control.value.length - previous.length;
      if (type === 'long' && !event.isComposing && event.inputType !== 'insertCompositionText' && Math.max(inserted,increase)>=90) {
        inputSignal('bulk_insert',q.id,Math.max(inserted,increase));
      }
      previous=control.value;
      update(control.value);
    });
    function blockTransfer(event) { event.preventDefault(); inputSignal('paste_blocked',q.id); }
    control.addEventListener('paste',blockTransfer);
    control.addEventListener('drop',blockTransfer);
    control.addEventListener('copy', event=>event.preventDefault());
    control.addEventListener('cut', event=>event.preventDefault());
    control.addEventListener('contextmenu', event => event.preventDefault());
    return control;
  };
  if (q.type === 'multi' || q.type === 'choice') {
    const selected = new Set(Array.isArray(value) ? value : []);
    (q.options || []).forEach(option => {
      const label = el('label',null,'option'), control = mark(el('input'),option.label);
      control.type = q.type === 'multi' ? 'checkbox' : 'radio';
      control.name = q.id;
      control.checked = q.type === 'multi' ? selected.has(option.v) : value === option.v;
      control.addEventListener('change', () => {
        if (q.type === 'choice') changed(q.id,option.v);
        else { if (control.checked) selected.add(option.v); else selected.delete(option.v); changed(q.id,[...selected]); }
      });
      label.append(control, ' ' + option.label);
      field.append(label);
    });
  } else if (q.type === 'table') {
    const cells = {...(value || {})};
    field.append(table(q.columns,q.rows,cell => {
      if (cell && typeof cell === 'object' && cell.input) {
        return input(q.label + ' · ' + cell.input,cells[cell.input],v => { cells[cell.input] = v; changed(q.id,{...cells}); });
      }
      return document.createTextNode(String(cell ?? ''));
    }));
  } else if (q.type === 'order') {
    const choices = el('div',null,'order');
    for (let i = 0; i < q.items.length; i++) {
      const select = mark(el('select'),q.label + ' · position ' + (i + 1));
      select.append(new Option('Position ' + (i + 1), ''));
      const sorted = [...q.items].sort((a,b) => a.label.localeCompare(b.label,'fr'));
      sorted.forEach(item => select.append(new Option(item.label,item.v)));
      select.value = value?.[i] || '';
      select.addEventListener('change',() => changed(q.id,[...choices.querySelectorAll('select')].map(item => item.value)));
      choices.append(select);
    }
    field.append(choices);
  } else {
    if (q.minWords) field.append(el('small','Minimum conseillé : ' + q.minWords + ' mots.'));
    field.append(input(q.label,value,v => changed(q.id,v),q.type === 'number' ? 'number' : q.type === 'short' ? 'text' : 'long'));
  }
  return field;
}
async function openMission(item, access, button) {
  button.disabled = true;
  $('catalogStatus').textContent = 'Ouverture de la mission…';
  try {
    const saved = user.demo ? null : await rpc('cel_load_attempt',{p_token:user.token,p_mission:item.id,p_team:null});
    const version = saved?.mission_version || access?.version || item.version;
    let mission;
    if (direct && version === 1) {
      const inline = document.getElementById('bank-content')?.textContent;
      if (inline) {try {mission = JSON.parse(inline);} catch {}}
    }
    if (!mission) mission = await rpc('cel_get_mission',{p_id:item.id,p_version:version});
    if (!mission?.steps) throw new Error('Mission indisponible');
    const storage = 'gatl-brouillon:' + (user.student?.id || 'demo') + ':' + item.id + ':' + version;
    const closed = saved?.status === 'submitted';
    let pending = {};
    if (!user.demo && !closed) {
      try { pending = JSON.parse(sessionStorage.getItem(storage) || '{}'); } catch {}
    }
    current = {item,version,storage,closed,id:saved?.id,rev:saved?.rev || 0,answers:{...saved?.answers,...pending},dirty:Object.keys(pending).length > 0 || (Boolean(mission.bank) && !saved),bank:Boolean(mission.bank),step:saved?.current_step || 0,events:[]};
    render(mission);
    show('activity');
    window.scrollTo(0,0);
    $('sheet').querySelector('h1')?.focus({preventScroll:true});
    if (current.dirty) flush();
  } catch { $('catalogStatus').textContent = 'Impossible d’ouvrir cette mission. Réessaie.'; }
  finally { button.disabled = false; }
}
function stopAudio() { if ('speechSynthesis' in window) window.speechSynthesis.cancel(); }
function briefing(mission) {
  const intro=mission.intro?.[0]?.text || mission.summary;
  const titles=['Prise de poste','Documents de travail','Remise au responsable'];
  const scripts=mission.id==='CEL-LOG-01' ? [
    'Bienvenue chez Château d’Épluches Log. Trois palettes attendent au quai et le WMS affiche une adresse que l’équipe a fermée sur le terrain. Garde la sécurité en tête et vérifie les contraintes de poids et de hauteur avant de prévoir chaque mouvement.',
    'Prends le plan DR1, l’état du WMS dans DR2, la procédure DR3 et le journal DR4. Consulte aussi les étiquettes et le relevé terrain. Utilise ces documents pour avancer de l’annexe AC1 jusqu’à l’annexe AC4.',
    'Avant de transmettre ton travail au responsable, relis ton journal et ta justification. Vérifie que l’équipe suivante pourra exécuter les mouvements dans l’ordre. Précise quel signalement doit être transmis et comment le suivi sera contrôlé.'
  ] : [
    intro,
    'Ouvre d’abord le briefing DR1. Consulte le registre DR2 et compare-le aux preuves visuelles. Vérifie ensuite les contraintes de la procédure DR3.',
    'Complète les quatre annexes dans l’ordre. Utilise le modèle du document DR4 pour rédiger la synthèse. Relis ta copie avant de rendre ton travail.'
  ];
  const block=el('section',null,'missionBrief screen-only');
  block.setAttribute('aria-label','Briefing guidé');
  const title=el('h2','Briefing de prise de poste');
  const nav=el('div',null,'briefTabs');
  const chapter=el('h3'), reading=el('p'), controls=el('div',null,'toolbar');
  const audio=el('button','Écouter','secondary'), stop=el('button','Arrêter la lecture','secondary');
  audio.type=stop.type='button'; stop.hidden=true;
  let selected=0;
  const choose=i=>{
    stopAudio(); stop.hidden=true;
    selected=i; chapter.textContent=titles[i]; reading.textContent=scripts[i];
    [...nav.children].forEach((b,j)=>b.setAttribute('aria-pressed',String(i===j)));
  };
  for (const [i,label] of titles.entries()) {
    const b=el('button',label,'secondary'); b.type='button'; b.onclick=()=>choose(i); nav.append(b);
  }
  if ('speechSynthesis' in window && 'SpeechSynthesisUtterance' in window) {
    audio.onclick=()=>{
      stopAudio(); const msg=new SpeechSynthesisUtterance(scripts[selected]);
      msg.lang='fr-FR'; msg.rate=.92;
      msg.onend=msg.onerror=()=>{stop.hidden=true;};
      window.speechSynthesis.speak(msg); stop.hidden=false;
    };
    stop.onclick=()=>{stopAudio();stop.hidden=true;};
    controls.append(audio,stop);
  }
  choose(0); block.append(title,nav,chapter,reading,controls);
  const mediaFile=mission.media?.video;
  if (typeof mediaFile==='string' && /^[a-z0-9-]+\.mp4$/.test(mediaFile)) {
    const video=el('video',null,'canvaBrief');
    video.controls=true; video.playsInline=true; video.preload='metadata';
    video.src=(individualPage?'':'logistique/')+mediaFile;
    video.setAttribute('aria-label','Capsule de briefing');
    block.append(el('h3','Capsule vidéo'),video);
  }
  if (mission.id==='CEL-LOG-01') {
    const notes=el('details',null,'notebookNotes');
    notes.append(el('summary','Résumé de la mission'),el('p','Au Château d’Épluches Log, les données du logiciel et la réalité du terrain ne concordent pas. Tu identifies les marchandises, tu compares les informations des documents avec le relevé sur place, puis tu planifies les transferts en respectant les consignes de sécurité. Tes choix et ton compte rendu doivent permettre à l’équipe suivante de reprendre le travail.'),el('small','Résumé élaboré avec NotebookLM.'));
    block.append(notes);
    const image=el('img',null,'canvaBrief');
    image.src=individualPage?'briefing-rack-canva.jpg':'logistique/briefing-rack-canva.jpg';
    image.alt='Diapositive Château d’Épluches Log. Lire le plan, contrôler les emplacements, tracer les transferts.';
    image.loading='lazy'; image.addEventListener('error',()=>image.remove());
    block.prepend(image);
  }
  return block;
}
function render(mission) {
  const sheet = $('sheet');
  const pageTitle = el('h1',mission.title);
  pageTitle.tabIndex=-1;
  sheet.replaceChildren(pageTitle,el('p',mission.summary));
  if (mission.bank) {
    const cls = user.class?.code || user.student?.class_code || mission.levels.join(' / ');
    sheet.prepend(el('p','Château d’Épluches Log · ' + cls + ' · ' + mission.duration + ' min','identity'));
    if (user.student) sheet.append(el('p', [user.student.display_name || user.student.identifier, new Date().toLocaleDateString('fr-FR')].filter(Boolean).join(' · '),'identity'));
    sheet.append(el('p','Compétences · ' + mission.competences.join(' / '),'info'));
    if (mission.objectives) {
      const list = el('ul');
      mission.objectives.forEach(goal => list.append(el('li',goal)));
      const objectives = el('details');
      objectives.append(el('summary','Objectifs de la mission'),list);
      sheet.append(objectives);
    }
    const toc = el('nav',null,'toc screen-only');
    toc.setAttribute('aria-label','Aller à une annexe');
    ['AC1','AC2','AC3','AC4','Bilan'].forEach((label,i) => {
      const a = el('a',label);
      a.href = i === 4 ? '#bilan' : '#ac' + (i + 1);
      toc.append(a);
    });
    sheet.append(toc,briefing(mission));
  }
  for (const entry of mission.intro || []) if (entry.text) sheet.append(el('p',entry.text,'notice'));
  const docs = el('div',null,'docs');
  for (const doc of mission.documents || []) {
    const disclosure = el('details');
    disclosure.append(el('summary',doc.title));
    if (doc.map) {
      const map = table(['Repère','Ouest','Centre','Est'],doc.map,v => document.createTextNode(v));
      map.classList.add('plan'); disclosure.append(map);
    }
    if (doc.kind === 'table') {
      const grid = table(doc.columns,doc.rows,v => document.createTextNode(String(v ?? '')));
      if (/Preuve visuelle/.test(doc.title)) grid.classList.add('evidence');
      disclosure.append(grid);
    }
    else if (doc.html) disclosure.append(safeDocument(doc.html));
    else if (doc.text) disclosure.append(el('p',doc.text));
    if (doc.note) disclosure.append(el('p',doc.note,'muted'));
    if (mission.bank) disclosure.classList.add('paginated','workDoc');
    docs.append(disclosure);
  }
  if (docs.childElementCount) sheet.append(el('h2','Documents de travail'),docs);
  let position = 0;
  mission.steps.forEach((step,i) => {
    const section = mission.bank ? el('section',null,'paginated') : sheet;
    if (mission.bank) { section.classList.add('annex'); section.id = 'ac' + (i + 1); section.addEventListener('input',()=>{if (current) current.step=i+1;}); sheet.append(section); }
    section.append(el('h2',step.title));
    if (step.brief) section.append(el('p',step.brief));
    for (const q of step.questions || []) {
      const field = question(q,++position);
      if (i === 3 && mission.bank) field.classList.add('report');
      section.append(field);
    }
    if (mission.hints?.[i]) {
      for (const [index,text] of mission.hints[i].slice(1).entries()) {
        const hint = el('details',null,'screen-only');
        hint.append(el('summary','Indice ' + (index + 1)),el('p',text));
        section.append(hint);
      }
    }
  });
  if (mission.bank) {
    const consolidation = el('section',null,'paginated');
    consolidation.id = 'bilan';
    consolidation.append(el('h2','Ce qu’il faut retenir'),table(['Notion','À réutiliser'],mission.consolidation,v => document.createTextNode(v)));
    const reflection = el('section',null,'paginated');
    reflection.append(el('h2','Retour réflexif'),el('p','Ces réponses servent au bilan de séance.'));
    mission.reflection.forEach((label,i) => reflection.append(question({id:'bilan'+(i+1),label,type:'long'},i+1)));
    const rubric = el('section',null,'paginated');
    rubric.append(el('h2','Grille d’évaluation'),table(['Objectif','N1 · Non atteint','N2 · Partiellement atteint','N3 · Atteint','N4 · Dépassé'],mission.rubric,v => document.createTextNode(v)));
    sheet.append(consolidation,reflection,rubric,el('footer','Dossier élève','sheetFooter'));
  }
  $('saveStatus').textContent = user.demo ? 'Mode démo' : (current.closed ? 'Copie remise.' : (current.id ? 'Brouillon récupéré.' : 'Les réponses s’enregistrent pendant la saisie.'));
  $('submit').hidden = current.closed || user.demo;
}
async function flush() {
  clearTimeout(timer);
  const state = current;
  if (!state || !user || user.demo || state.closed) return true;
  const token = user.token;
  const run = async () => {
    if (state.closed) return true;
    if (!state.dirty) { await saveSignals(state,token); return true; }
    const payload = JSON.parse(JSON.stringify(state.answers));
    state.dirty = false;
    try {
      const result = await rpc('cel_save_attempt',{p_token:token,p_mission:state.item.id,p_version:state.version,p_team:null,p_answers:payload,p_step:state.bank ? state.step : 0,p_steps_done:[],p_base_rev:state.rev});
      if (result.error || !result.attempt_id || !Number.isInteger(result.rev)) throw new Error(result.error || 'Écriture non confirmée');
      state.id = result.attempt_id;
      state.rev = result.rev;
      if (!state.dirty) sessionStorage.removeItem(state.storage);
      await saveSignals(state,token);
      $('saveStatus').textContent = state.dirty ? 'Enregistrement…' : 'Brouillon enregistré en ligne.';
      return true;
    } catch {
      state.dirty = true;
      $('saveStatus').textContent = 'Sauvegarde en ligne en attente. Garde cet onglet ouvert.';
      return false;
    }
  };
  queue = queue.then(run,run);
  return queue;
}
$('back').addEventListener('click', async () => {
  if (!await flush()) return;
  stopAudio();
  if (direct) { location.href = baseHref; return; }
  current = null; await catalog(); window.scrollTo(0,0);
});
window.addEventListener('beforeprint', () => {
  document.querySelectorAll('#sheet details').forEach(item => { printState.set(item,item.open); item.open = true; });
});
window.addEventListener('afterprint', () => {
  printState.forEach((open,item) => {item.open = open;});
  printState.clear();
});
$('imprimer').addEventListener('click', () => window.print());
$('submit').addEventListener('click', async () => {
  if (!current) return;
  if (!Object.values(current.answers).some(filled)) { $('saveStatus').textContent = 'Saisis au moins une réponse avant de remettre ta copie.'; return; }
  if (!confirm('Veux-tu remettre ta copie ? Elle deviendra non modifiable.')) return;
  const button = $('submit');
  button.disabled = true;
  const inputs = [...$('sheet').querySelectorAll('input,textarea,select')];
  inputs.forEach(input => {input.disabled = true;});
  try {
    if (!await flush()) return;
    if (!current.id) { $('saveStatus').textContent = 'Saisis au moins une réponse avant de remettre ta copie.'; return; }
    const receipt = await rpc('cel_submit_attempt',{p_token:user.token,p_attempt:current.id});
    if (receipt.status !== 'submitted') throw new Error('Remise non confirmée');
    current.closed = true;
    $('saveStatus').textContent = 'Copie reçue par M. Khadiri à ' + new Date(receipt.submitted_at).toLocaleTimeString('fr-FR',{hour:'2-digit',minute:'2-digit'}) + '.';
    button.hidden = true;
  } catch { $('saveStatus').textContent = 'Remise non confirmée. Réessaie.'; }
  finally { button.disabled = false; if (!current.closed) inputs.forEach(input => {input.disabled = false;}); }
});
async function logout() {
  if (!await flush()) return;
  stopAudio();
  if (user?.token) {
    try { await rpc('cel_student_logout',{p_token:user.token}); } catch {}
  }
  sessionStorage.removeItem(sessionKey);
  for (const storage of Object.keys(sessionStorage)) {
    if (user?.student?.id && storage.startsWith('gatl-brouillon:' + user.student.id + ':')) sessionStorage.removeItem(storage);
  }
  user = current = null;
  $('sheet').replaceChildren();
  $('cards').replaceChildren();
  show('login');
}
$('logout').addEventListener('click', logout);
window.addEventListener('online', () => flush());

async function entry() {
  if (!direct) return catalog();
  const button = document.createElement('button');
  const [listing,dashboard] = await Promise.all([
    rpc('cel_catalog'),
    user.demo ? null : rpc('cel_student_dashboard',{p_token:user.token})
  ]);
  const item = listing.find(m => m.id === direct);
  const assignment = dashboard?.assignments?.find(a => a.mission_id === direct && a.unlocked);
  if (!item || (!user.demo && !assignment)) {
    location.href = baseHref;
    return;
  }
  show('catalog');
  await openMission(item,assignment,button);
}
if (preview) {
  document.body.classList.add('preview');
  user = {demo:true};
  entry().catch(() => {$('loginStatus').textContent = errText();});
} else {
  const token = sessionStorage.getItem(sessionKey);
  if (token) {
    user = {token};
    rpc('cel_student_me',{p_token:token}).then(data => {user = {...data,token}; return entry();})
      .catch(() => {sessionStorage.removeItem(sessionKey); user = null;});
  }
}
