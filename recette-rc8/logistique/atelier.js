// Fermeture commune à tous les dossiers élève, y compris les liens directs.
// 17/12 · hors simulateur 3D, un repère {{sim.xxx|valeur}} affiche sa valeur par défaut au lieu des accolades.
const valeursSimulateur = t => String(t ?? '').replace(/\{\{\s*sim\.[A-Za-z0-9_]+\s*(?:\|\s*([^}]*?))?\s*\}\}/g, (_, v) => (v ?? '').trim() || '—');
{
  const guard = document.createElement('script');
  guard.src = new URL('../horaires-eleves.js', document.currentScript.src).href;
  document.head.append(guard);
}
const responseGuardReady = import(new URL('../integrite-reponses.js', document.currentScript.src).href);
let responseGuard = null, settleExerciseTab = null;

'use strict';
const endpoint = 'https://bknuhbaitmtmtvkfeyxf.supabase.co/rest/v1/rpc/';
const key = "sb_publishable_vu4hGF4zOuoVznb37djYMQ_IVRzmro0";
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
const MESSAGES_ACCES = {EXERCICE_FERME:'Cet exercice vient d’être fermé par ton professeur.', MISSION_NON_AFFECTEE:'Cet exercice n’est pas ouvert à ta classe.', EXERCICE_ARCHIVE:'Cet exercice a été retiré par ton professeur. Ta copie et ta note sont conservées : demande-les-lui si tu veux les revoir.', VERSION_NON_AFFECTEE:'Cette version de l’exercice n’est plus celle de ta classe. Recharge la page.', SESSION_INVALIDE:'Ta session a expiré. Reconnecte-toi avec ton code.', ACCES_ELEVES_FERME:'L’accès élève est fermé en dehors des heures de cours.'};
const texteAcces = e => MESSAGES_ACCES[String(e?.message || '').trim()] || e?.message || 'Exercice indisponible';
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
    if (result.demo) result.demoCode = $('code').value;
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
      if (item.bank) {
        const {key,work:[icon]}=stationFor(item.service);
        const art=el('div',null,'cardPictogram'); art.dataset.station=key; art.append(pictogram(icon)); card.append(art);
      }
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
    // 16/12 · Exercices retirés par le professeur (version archivée) : carte en LECTURE SEULE.
    // On n'affiche que ce qui a déjà été communiqué à l'élève : le serveur ne renvoie « grade »
    // que si la note a été publiée (cel_grades.released). Aucun bouton, aucun corrigé, pas d'énoncé.
    const retires = new Map();
    if (!user.demo) {
      const auCatalogue = new Set(listing.map(m => m.id));
      for (const a of attempts) {
        if (auCatalogue.has(a.mission_id)) continue;
        const vu = retires.get(a.mission_id);
        if (!vu || (a.grade && !vu.grade) || (!vu.grade && new Date(a.updated_at) > new Date(vu.updated_at))) retires.set(a.mission_id, a);
      }
    }
    for (const [missionId, record] of retires) {
      const titre = assigned.get(missionId)?.title || missionId;
      const card = el('article', null, 'card');
      card.dataset.retire = '1';
      card.style.cssText = 'opacity:.92;border-left:4px solid #8a93a0';
      card.dataset.title = [titre, missionId].join(' ').normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase();
      card.append(el('small', 'Exercice retiré par le professeur'), el('h2', titre),
        el('p', 'Version ' + (record.mission_version ?? '?') + ' · ' + (record.status === 'submitted' ? 'copie rendue' : 'travail commencé') + '. L’énoncé n’est plus accessible.'));
      if (record.grade) {
        card.append(el('p', 'Note : ' + new Intl.NumberFormat('fr-FR').format(record.grade.score) + '/' + record.grade.max
          + (record.grade.comment ? ' · ' + record.grade.comment : '')));
      } else {
        card.append(el('p', 'Aucune note publiée pour cet exercice.'));
      }
      $('cards').append(card);
    }
    if ($('courseSearch')) {
      $('courseSearch').value = '';
      $('courseCount').textContent = modules.length + ' exercice(s)' + (retires.size ? ' + ' + retires.size + ' retiré(s)' : '');
    }
    $('catalogStatus').textContent = user.demo ? 'Explore les missions. Les réponses saisies en démo restent dans cette page.' : (modules.length ? '' : (retires.size ? 'Aucun exercice ouvert en ce moment. Les exercices retirés par ton professeur restent affichés avec leur note publiée.' : 'Aucune activité attribuée pour le moment.'));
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
function queueSignal(kind, detail) {
  if (!current || current.closed || user?.demo || current.events.length >= 100) return;
  if (!current.id) current.dirty = true;
  current.events.push({kind,detail,at:new Date().toISOString()});
  clearTimeout(timer);
  timer=setTimeout(flush,650);
}
function inputSignal(kind, question, chars) {
  queueSignal(kind,{question,...(chars ? {characters:chars} : {})});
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
    if (type === 'text' && q.type === 'short') { const lim = Number(q.maxLength) || 40; control.maxLength = lim; control.placeholder ||= lim + ' caractères maximum'; control.title = 'Réponse courte : ' + lim + ' caractères maximum'; } // RC9 · réponses courtes limitées à 40 caractères
    control.value = value ?? '';
    responseGuard.protectResponse(control, {
      threshold: type === 'long' ? 60 : 20,
      onSignal: (kind, chars) => inputSignal(kind, q.id, chars),
    });
    control.addEventListener('input', () => update(control.value));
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
    responseGuard ||= await responseGuardReady;
    settleExerciseTab ||= responseGuard.observeTab({
      active: () => current && !current.closed && !user?.demo,
      onExit: () => queueSignal('focus_lost', {}),
      onReturn: ms => queueSignal('focus_gained', {seconds:Math.round(ms / 1000)}),
    });
    settleExerciseTab();
    const saved = user.demo ? null : await rpc('cel_load_attempt',{p_token:user.token,p_mission:item.id,p_team:null});
    const version = saved?.mission_version || access?.version || item.version;
    let mission;
    if (direct && version === 1) {
      const inline = document.getElementById('bank-content')?.textContent;
      if (inline) {try {mission = JSON.parse(inline);} catch {}}
    }
    if (!mission) mission = await rpc('cel_get_mission',{p_id:item.id,p_version:version,p_token:user.token || user.demoCode || null});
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
  } catch (error) { $('catalogStatus').textContent = texteAcces(error); }
  finally { button.disabled = false; }
}
function stopAudio() { if ('speechSynthesis' in window) window.speechSynthesis.cancel(); }

const illustrations = {
  depot:['M2 21h20M3 21V9l9-6 9 6v12M7 21v-8h10v8M7 16h10M7 19h10'],
  box:['M3 7l9-4 9 4v10l-9 4-9-4zM3 7l9 4 9-4M12 11v10M7.5 5l9 4'],
  label:['M3 4h10l8 8-8 8-10-10zM7 8h.01M11 8l5 5M9 11l4 4'],
  list:['M8 4H5v17h14V4h-3M8 3h8v4H8zM8 11h8M8 15h8M8 18h5'],
  pallet:['M2 19h20M4 16h16v3M5 19v2M12 19v2M19 19v2M5 16V8h6v8M13 16V4h6v12'],
  truck:['M3 5h12v12H3zM15 9h4l3 4v4h-7M8 19a2 2 0 1 0-4 0 2 2 0 1 0 4 0M20 19a2 2 0 1 0-4 0 2 2 0 1 0 4 0'],
  target:['M5 11l4 4 10-10M18 12v7H4V5h10'],
  safety:['M12 2l9 4v6c0 5-6 8-9 10-3-2-9-5-9-10V6zM12 7v5M12 16h.01'],
  scan:['M3 8V4h5M16 4h5v4M21 16v4h-5M8 20H3v-4M7 8v8m3-8v8m4-8v8m3-8v8'],
  graph:['M4 4v16h16M8 16l3-4 3 2 5-7M16 7h3v3'],
  moves:['M3 8h16l-4-4m4 4-4 4M21 16H5l4-4m-4 4 4 4'],
  message:['M3 5h18v14H3zM3 6l9 7 9-7'],
  map:['M3 6l6-3 6 3 6-3v15l-6 3-6-3-6 3zM9 3v15M15 6v15']
};
const operations = {
  'reception':['truck','De l’arrivée du lot au compte rendu',['Identifier les lots','Rapprocher les documents','Décider du sort des lots','Transmettre le contrôle']],
  'adressage':['map','De l’étiquette à l’emplacement',['Lire les codes de zone','Vérifier les emplacements','Choisir une affectation','Consigner la décision']],
  'rangement':['pallet','Du quai à la zone de stockage',['Lire le plan et les étiquettes','Comparer les emplacements','Préparer les transferts','Informer le responsable']],
  'inventaire':['scan','Du comptage au rapprochement',['Repérer les références','Comparer terrain et stock','Traiter les écarts','Rendre compte']],
  'qualite':['target','Du contrôle à la décision',['Identifier le lot','Contrôler les données','Choisir une action','Rédiger le compte rendu']],
  'securite':['safety','Du repérage au signalement',['Repérer les zones','Contrôler les consignes','Décider de l’action','Transmettre l’alerte']],
  'reapprovisionnement':['moves','De l’écart au réapprovisionnement',['Repérer le besoin','Comparer les quantités','Décider des mouvements','Transmettre la demande']],
  'preparation':['box','Des références au bon de préparation',['Lire les références','Vérifier les quantités','Décider des actions','Remettre le relevé']],
  'palettisation':['pallet','Des colis au contrôle de la palette',['Identifier les lots','Contrôler les données','Justifier la décision','Consigner le résultat']],
  'expedition':['truck','Du dossier au départ du lot',['Vérifier les dossiers','Rapprocher les informations','Décider du départ','Compléter le document']]
};
function pictogram(name) {
  const ns='http://www.w3.org/2000/svg';
  const svg=document.createElementNS(ns,'svg'), path=document.createElementNS(ns,'path');
  svg.setAttribute('viewBox','0 0 24 24'); svg.setAttribute('fill','none'); svg.setAttribute('stroke','currentColor');
  svg.setAttribute('stroke-width','1.65'); svg.setAttribute('stroke-linecap','round'); svg.setAttribute('stroke-linejoin','round');
  svg.setAttribute('aria-hidden','true'); svg.setAttribute('focusable','false');
  path.setAttribute('d',(illustrations[name] || illustrations.list)[0]); svg.append(path); return svg;
}
function stationFor(service) {
  const key=(service || '').normalize('NFD').replace(/[\u0300-\u036f]/g,'').toLowerCase();
  return {key,work:operations[key] || ['depot','Parcours de la mission',['Repérer','Vérifier','Décider','Transmettre']]};
}
function brand(name='depot') {
  const unit=el('span',null,'logBrand');
  const mark=el('span',null,'logMark'); mark.append(pictogram(name));
  unit.append(mark,el('strong','Château d’Épluches Log'));
  return unit;
}
function resourceLink(text,id,icon) {
  const a=el('a',null,'resourceLink'); a.href='#'+id;
  a.append(pictogram(icon),el('span',text));
  a.addEventListener('click',()=>{
    const panel=$(id);
    if (!panel) return;
    panel.open=true;
    panel.querySelector('summary')?.focus({preventScroll:true});
  });
  return a;
}
function missionDiagram(mission) {
  const {key,work:[icon,title,labels]}=stationFor(mission.service);
  const root=el('section',null,'missionDiagram'); root.dataset.station=key;
  const head=el('div',null,'diagramHead');
  const heading=el('h2',title);
  head.append(heading,el('p','Sélectionne une étape pour aller à l’annexe correspondante.'));
  const em=el('span',null,'stationIcon'); em.append(pictogram(icon)); head.append(em); root.append(head);
  const flow=el('ol',null,'missionFlow');
  mission.steps.forEach((step,index)=>{
    const li=el('li');
    const anchor=el('a',null,'flowStep'); anchor.href='#ac'+(index+1);
    anchor.append(pictogram([icon,'scan','moves','message'][index] || 'list'),el('small','AC'+(index+1)),el('strong',labels[index] || step.title));
    li.append(anchor); flow.append(li);
  });
  root.append(flow);
  const tools=el('div',null,'resourceLinks');
  if (mission.documents.some(doc=>Array.isArray(doc.map))) tools.append(resourceLink('Explorer le plan','dr1','map'));
  const proofDocs=mission.documents.filter(doc=>/^Preuve visuelle/.test(doc.title));
  proofDocs.forEach((doc,i)=>tools.append(resourceLink(i===0?'Voir les repères terrain':'Voir le relevé de contrôle','preuve-'+(i+1),i===0?'label':'list')));
  if (tools.childElementCount) root.append(tools);
  return root;
}
function fieldLegend(label,value) {
  const row=el('div');
  row.append(el('dt',label),el('dd',String(value ?? '')));
  return row;
}
function evidenceDiagram(doc,icon) {
  const root=el('figure',null,'evidenceDiagram');
  const cards=el('div',null,'evidenceCards');
  if (doc.rows.length===1 && doc.columns.length===3) {
    doc.rows[0].forEach((status,i)=>{
      const tile=el('div',null,'evidenceCard bayCard');
      if (/condamn|ruban/i.test(String(status))) tile.classList.add('bayBlocked');
      tile.append(pictogram('depot'),el('strong',doc.columns[i]),el('span',String(status)));
      cards.append(tile);
    });
  } else {
    for (const row of doc.rows) {
      const tile=el('div',null,'evidenceCard');
      const topping=el('div',null,'evidenceHeading'); topping.append(pictogram(icon));
      topping.append(el('strong',String(row.length===5 ? row[1] : row[2] && doc.columns[0]==='Position dans le secteur' ? row[2] : row[0])));
      tile.append(topping);
      const fields=el('dl');
      doc.columns.forEach((name,i)=>fields.append(fieldLegend(name,row[i])));
      tile.append(fields); cards.append(tile);
    }
  }
  root.append(cards);
  return root;
}
function sectorPlan(map) {
  const figure=el('figure',null,'sectorPlan');
  figure.append(el('figcaption','Plan d’entrepôt · vue de dessus'));
  const diagram=el('div',null,'planBands');
  map.forEach((row,i)=>{
    const band=el('div',null,'planBand');
    band.append(el('strong',String(row[0])));
    const cells=el('div',null,'planCells');
    for (const area of row.slice(1)) {
      const cell=el('div',null,'planCell');
      cell.append(pictogram(['depot','moves','truck','safety'][i] || 'map'),el('span',String(area)));
      cells.append(cell);
    }
    band.append(cells); diagram.append(band);
  });
  figure.append(diagram);
  return figure;
}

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
    const video=el('video',null,'missionVideo');
    video.controls=true;
    video.playsInline=true;
    video.preload='metadata';
    video.src=(individualPage?'':'logistique/')+mediaFile;
    video.setAttribute('aria-label','Capsule vidéo de briefing');
    const directLink=el('a','Ouvrir le fichier vidéo','missionVideoLink');
    directLink.href=video.src;
    directLink.target='_blank';
    directLink.rel='noopener';
    block.append(el('h3','Capsule vidéo NotebookLM'),video,directLink);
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
  if (!user.demo && !current.closed) sheet.append(el('p','Pendant le TP, les sorties de cette page, leur durée, les collages bloqués et les ajouts soudains de texte sont signalés au professeur.','muted'));
  if (mission.bank) {
    const cls = user.class?.code || user.student?.class_code || mission.levels.join(' / ');
    const titleBar=el('div',null,'missionBrandBar');
    titleBar.append(brand(),el('span',[mission.service,cls,mission.duration+' min'].filter(Boolean).join(' · '),'identity'));
    sheet.prepend(titleBar);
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
    sheet.append(missionDiagram(mission),toc,briefing(mission));
  }
  for (const entry of mission.intro || []) if (entry.text) sheet.append(el('p',entry.text,'notice'));

  // 17/12 · Les documents rejoignent la question qui les utilise : les élèves n'ont plus à remonter
  // en haut de page pour chercher lequel consulter. On suit step.docs quand l'exercice le renseigne,
  // sinon les renvois écrits dans la consigne (DR2, preuve visuelle 1, document 3).
  function styleDocsEtape() {
    if (document.getElementById('gatl-docs-etape')) return;
    const st = document.createElement('style'); st.id = 'gatl-docs-etape';
    st.textContent = `
      .docsEtape{margin:10px 0 14px;padding:10px 12px;border:1px solid #d8dee8;border-left:4px solid #ee7d1f;border-radius:10px;background:#fbfcfe}
      .docsEtapeTitre{margin:0 0 8px;font-weight:700;color:#14324f;font-size:.95rem}
      .docsRappel{display:inline-block;margin:2px 6px 2px 0;padding:6px 10px;border:1px solid #c6d0dc;border-radius:999px;background:#fff;color:#14324f;font:inherit;font-size:.9rem;cursor:pointer}
      .docsRappel:hover{background:#eef4fb;border-color:#1a5a96}
      @media print{.docsRappel{display:none}}`;
    document.head.append(st);
  }
  function documentsParEtape(mission) {
    const liste = mission.documents || [], etapes = mission.steps || [];
    const parRenvoi = texte => {
      const t = ' ' + String(texte || '').toLowerCase().replace(/\s+/g, ' ') + ' ', trouves = [];
      liste.forEach((d, i) => {
        const titre = String(d.title || '').toLowerCase();
        const dr = titre.match(/^dr\s*([1-9])/);
        const preuve = titre.match(/^preuve visuelle\s*([1-9])/);
        let cite = false;
        if (dr && new RegExp('\\bdr\\s*' + dr[1] + '\\b').test(t)) cite = true;
        if (preuve && new RegExp('(preuve visuelle|preuve|relev\u00e9)\\s*' + preuve[1] + '\\b').test(t)) cite = true;
        if (new RegExp('\\b(document|annexe|doc\\.?)\\s*' + (i + 1) + '\\b').test(t)) cite = true;
        if (d.id && new RegExp('\\b' + String(d.id).toLowerCase() + '\\b').test(t)) cite = true;
        if (cite) trouves.push(d);
      });
      return trouves;
    };
    return etapes.map(s => {
      const refs = Array.isArray(s.docs) ? s.docs : [];
      const declares = refs.map(r => liste.find(d => d.id === r || d.title === r ||
        String(d.id || '').toLowerCase() === String(r).toLowerCase())).filter(Boolean);
      if (declares.length) return declares;
      const texte = [s.title, s.brief, ...(s.questions || []).map(q => [q.label, q.help, q.hint].join(' '))].join(' ');
      return parRenvoi(texte);
    });
  }
  function rappelDocument(noeud, doc) {
    const b = el('button', '\ud83d\udcc4 ' + (doc.title || 'Document') + ' \u2014 ouvrir', 'docsRappel');
    b.type = 'button';
    b.addEventListener('click', () => {
      noeud.open = true;
      if (window.GATLDocsFlottants && window.GATLDocsFlottants.ouvrir) window.GATLDocsFlottants.ouvrir(noeud);
      else noeud.scrollIntoView({ behavior: 'smooth', block: 'center' });
    });
    return b;
  }
  styleDocsEtape();
  const noeudsDoc = new Map();
  const docs = el('div',null,'docs');
  let proofIndex=0;
  for (const doc of mission.documents || []) {
    const disclosure = el('details');
    const proof=/^Preuve visuelle/.test(doc.title);
    const ref=doc.title.match(/^DR[1-4]/)?.[0]?.toLowerCase();
    if (ref && mission.bank) disclosure.id=ref;
    if (proof && mission.bank) disclosure.id='preuve-'+(++proofIndex);
    disclosure.append(el('summary',doc.title));
    if (proof && doc.rows?.length && doc.columns?.length && mission.bank) disclosure.append(evidenceDiagram(doc,proofIndex===1?'label':'list'));
    if (doc.map) {
      const map = table(['Repère','Ouest','Centre','Est'],doc.map,v => document.createTextNode(v));
      map.classList.add('plan');
      if (mission.bank) disclosure.append(sectorPlan(doc.map));
      else disclosure.append(map);
    }
    if (doc.kind === 'table') {
      const grid = table(doc.columns,doc.rows,v => document.createTextNode(String(v ?? '')));
      if (/Preuve visuelle/.test(doc.title)) grid.classList.add('evidence');
      if (proof && mission.bank) {
        const data=el('details',null,'evidenceOriginal');
        data.append(el('summary','Voir le relevé en tableau'),grid); disclosure.append(data);
      } else disclosure.append(grid);
    }
    else if (doc.html) disclosure.append(safeDocument(valeursSimulateur(doc.html)));
    else if (doc.text) disclosure.append(el('p',valeursSimulateur(doc.text)));
    if (doc.note) disclosure.append(el('p',doc.note,'muted'));
    if (mission.bank) disclosure.classList.add('paginated','workDoc');
    noeudsDoc.set(doc, disclosure);
  }
  const plansEtapes = documentsParEtape(mission);
  const premiereEtape = new Map();                     // document -> première étape qui l'affiche
  plansEtapes.forEach((l, i) => { for (const d of l) if (!premiereEtape.has(d)) premiereEtape.set(d, i); });
  for (const [doc, noeud] of noeudsDoc) if (!premiereEtape.has(doc)) docs.append(noeud);
  if (docs.childElementCount) sheet.append(el('h2', premiereEtape.size ? 'Autres documents de la mission' : 'Documents de travail'), docs);
  let position = 0;
  mission.steps.forEach((step,i) => {
    const section = mission.bank ? el('section',null,'paginated') : sheet;
    if (mission.bank) { section.classList.add('annex'); section.id = 'ac' + (i + 1); section.addEventListener('input',()=>{if (current) current.step=i+1;}); sheet.append(section); }
    const stepTitle=el('h2',step.title);
    if (mission.bank) {stepTitle.classList.add('annexHeading'); stepTitle.prepend(pictogram(['label','scan','moves','message'][i] || 'list'));}
    section.append(stepTitle);
    if (step.brief) section.append(el('p',step.brief));
    const docsIci = (plansEtapes[i] || []).filter(d => noeudsDoc.has(d));
    if (docsIci.length) {
      const bloc = el('div', null, 'docs docsEtape');
      bloc.append(el('p', docsIci.length > 1 ? 'Documents à utiliser pour cette partie' : 'Document à utiliser pour cette partie', 'docsEtapeTitre'));
      for (const d of docsIci) {
        const noeud = noeudsDoc.get(d);
        if (premiereEtape.get(d) === i) { if (docsIci.length === 1) noeud.open = true; bloc.append(noeud); }
        else bloc.append(rappelDocument(noeud, d));     // déjà posé à une partie précédente : rappel cliquable
      }
      section.append(bloc);
    }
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
  settleExerciseTab?.();
  if (!await flush()) return;
  stopAudio();
  if (window.GATL_APERCU_LOCAL) { window.close(); return; }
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
  settleExerciseTab?.();
  if (!current) return;
  if (!Object.values(current.answers).some(filled)) { $('saveStatus').textContent = 'Saisis au moins une réponse avant de remettre ta copie.'; return; }
  if (!confirm('Veux-tu remettre ta copie ? Elle deviendra non modifiable.')) return;
  window.GATLDocsFlottants?.fermerTout?.();   // 16/12 : les documents détachés reviennent dans la page avant la remise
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
  // P4 · 16/12 : aperçu d'un brouillon depuis l'atelier du professeur. L'énoncé est fourni par la page
  // (balise #bank-content) et n'existe pas encore au catalogue : on ouvre directement, en mode démo.
  if (window.GATL_APERCU_LOCAL) {
    const brouillon = JSON.parse(document.getElementById('bank-content').textContent);
    show('catalog');
    await openMission({ id: brouillon.id, version: brouillon.version || 1, title: brouillon.title || brouillon.id,
      service: brouillon.service || '', summary: brouillon.summary || '', duration: brouillon.duration || null,
      levels: brouillon.levels || [] }, null, document.createElement('button'));
    return;
  }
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
