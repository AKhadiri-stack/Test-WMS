'use strict';
const endpoint = 'https://vcrodgslfonzcwfoaqsg.supabase.co/rest/v1/rpc/';
const key = "sb_publishable_ikYImUebaJgUTjz_dMKZmA_7rzbBfYj";
const $ = id => document.getElementById(id);
const authUrl = new URL('../../../auth/v1/', endpoint).href;
const keyName = 'gatl-session-professeur';
let session = null;
let missions = [], classes = [], rows = [];
let detailSeq = 0, listingSeq = 0, resourceSeq = 0, liveSeq = 0;
let liveTimer, liveSignature;
const views = {
  direct:{button:'adminBtn',title:'Suivi en direct'},
  copies:{button:'copiesBtn',title:'Copies rendues'},
  correction:{button:'correctionBtn',title:'Correction'},
  bibliotheque:{button:'libraryBtn',title:'Bibliothèque'}
};
let view='direct';
let displayedRows=[];
const fmt = new Intl.NumberFormat('fr-FR',{maximumFractionDigits:2});
const labels = values => values.filter(Boolean).join(' · ');
const date = value => value ? new Date(value).toLocaleString('fr-FR') : '—';
function el(tag,text,cls) {
  const node = document.createElement(tag);
  if (text != null) node.textContent = text;
  if (cls) node.className = cls;
  return node;
}
function status(message) { $('status').textContent = message; }
async function call(url, body, token) {
  const response = await fetch(url,{method:'POST',headers:{
    'Content-Type':'application/json',apikey:key,...(token ? {Authorization:'Bearer '+token}: {})
  },body:JSON.stringify(body)});
  const result = await response.json().catch(() => ({}));
  if (!response.ok) throw new Error(result.message || 'Service indisponible');
  return result;
}
function saveSession(tokens) {
  session = {...tokens, expires:Date.now() + tokens.expires_in*1000};
  sessionStorage.setItem(keyName,JSON.stringify(session));
}
let refreshSession;
async function rpc(name,body={}) {
  if (session.expires < Date.now()+30000) {
    if (!refreshSession) refreshSession = call(authUrl+'token?grant_type=refresh_token',{refresh_token:session.refresh_token})
      .then(saveSession).finally(() => {refreshSession = null;});
    await refreshSession;
  }
  return call(endpoint+name,body,session.access_token);
}
function clear() {
  sessionStorage.removeItem(keyName);
  session = null;
  ++detailSeq; ++listingSeq; ++resourceSeq; ++liveSeq;
  clearTimeout(liveTimer); $('liveRows').replaceChildren(); liveSignature = null;
  rows=[]; displayedRows=[];
  $('resource').replaceChildren(); $('results').replaceChildren(); $('copy').replaceChildren();
  $('app').hidden = true; $('logout').hidden = true; $('login').hidden = false;
}
function grid(headers,rows) {
  const table = el('table'), header = table.createTHead().insertRow(), body = table.createTBody();
  for (const label of headers) {const th = el('th',label); th.scope='col'; header.append(th);}
  for (const values of rows) {
    const tr = body.insertRow();
    for (const value of values) {
      const td = tr.insertCell();
      if (value instanceof Node) td.append(value);
      else td.textContent = value ?? '—';
    }
  }
  return table;
}
function setOptions(select, options, placeholder) {
  select.replaceChildren(new Option(placeholder,''));
  for (const [value,label] of options) select.append(new Option(label,value));
}
async function enter() {
  await rpc('cel_t_me');
  [missions,classes] = await Promise.all([rpc('cel_catalog'),rpc('cel_t_classes')]);
  classes = classes.filter(c => !c.archived);
  setOptions($('mission'),missions.map(m=>[m.id,m.title]),'Choisir un exercice');
  setOptions($('taskFilter'),missions.map(m=>[m.id,m.title]),'Tous les exercices');
  setOptions($('classFilter'),classes.map(c=>[c.id,c.label]),'Toutes mes classes');
  $('login').hidden = true; $('logout').hidden = false; $('app').hidden = false;
  const params=new URLSearchParams(location.search);
  const preferred=classes.find(c=>c.id===params.get('classe') || c.code===params.get('classe'));
  if (preferred) $('classFilter').value=preferred.id;
  const exercise=params.get('exercice');
  if (missions.some(m=>m.id===exercise)) $('taskFilter').value=exercise;
  tab(Object.hasOwn(views,params.get('vue')) ? params.get('vue') : 'direct');
}
$('login').addEventListener('submit',async event => {
  event.preventDefault();
  const button = event.currentTarget.querySelector('button');
  button.disabled = true;
  $('loginStatus').textContent = 'Connexion…';
  try {
    saveSession(await call(authUrl+'token?grant_type=password',{email:$('email').value.trim(),password:$('password').value}));
    $('password').value = '';
    await enter();
    $('loginStatus').textContent = '';
  } catch { clear(); $('loginStatus').textContent = 'Connexion refusée. Vérifiez votre compte professeur.'; }
  finally { button.disabled = false; }
});
$('logout').addEventListener('click',async () => {
  const token = session?.access_token;
  clear();
  if (token) {try {await call(authUrl+'logout?scope=local',{},token);} catch {}}
});
function scheduleRefresh() {
  clearTimeout(liveTimer);
  if (!session || view==='bibliotheque') return;
  liveTimer=setTimeout(async ()=>{
    if (!document.hidden) await refreshDashboard();
    scheduleRefresh();
  },5000);
}
function tab(name) {
  view=name;
  const library=name==='bibliotheque';
  $('library').hidden=!library;
  $('admin').hidden=library;
  $('live').hidden=name!=='direct';
  $('copy').hidden=name!=='correction';
  $('dashboardTitle').textContent=views[name].title;
  $('resultsTitle').textContent=name==='direct'?'Copies enregistrées':name==='copies'?'Remises de la sélection':'Choisir une copie à corriger';
  for (const [id,config] of Object.entries(views)) {
    const selected=id===name;
    $(config.button).classList.toggle('secondary',!selected);
    $(config.button).setAttribute('aria-pressed',String(selected));
  }
  status('');
  if (!library) {
    renderRows();
    refreshDashboard();
  }
  scheduleRefresh();
}
for (const [name,config] of Object.entries(views)) $(config.button).onclick=()=>tab(name);
const bank = id => missions.some(m=>m.id===id && m.bank);
function expandable(label, content) {
  const details = el('details');
  details.append(el('summary',label),content);
  return details;
}
function questions(data) {
  return (data.steps || []).flatMap(step => (step.questions || []).map(q=>({...q,annex:step.title.split(' · ')[0]})));
}
function expected(entry) {
  if (!entry) return '—';
  if (entry.manual) return 'À relire';
  if ('value' in entry) return String(entry.value);
  if (entry.values) return entry.values.join(' · ');
  if (entry.cells) return Object.entries(entry.cells).map(([k,v])=>k+' = '+v.value).join(' · ');
  return 'Voir le corrigé détaillé';
}
function metadata(m) { try { return JSON.parse(m.note || '{}'); } catch { return {}; } }
async function resource() {
  const version = ++resourceSeq;
  const box = $('resource');
  box.replaceChildren();
  const item = missions.find(m=>m.id===$('mission').value);
  if (!item) return;
  status('Ouverture du dossier enseignant…');
  try {
    const m=await rpc('cel_t_get_mission',{p_id:item.id,p_version:item.version});
    if (version !== resourceSeq || !session) return;
    const c=m.content, mark=m.answer_key || {}, info=metadata(m);
    const tools = el('div',null,'toolbar');
    const test=el('button','Tester en mode élève'); test.type='button';
    const preview=el('div'); tools.append(test);
    test.disabled=!c.steps?.length;
    test.onclick=()=>{
      if (preview.firstChild) {preview.replaceChildren(); test.textContent='Tester en mode élève'; return;}
      const frame=el('iframe'); frame.title='Aperçu élève sans sauvegarde'; frame.src=m.id==='CAP-BUS-27'?'cap-bus-ligne-27.html?apercu=1':'activites-gatl.html?apercu='+encodeURIComponent(m.id);
      preview.append(frame); test.textContent='Fermer l’aperçu';
    };
    const assign = el('form',null,'work screen-only');
    const select = el('select'); select.id='assignClass';
    const label=el('label','Classe à laquelle attribuer ce TP'); label.htmlFor=select.id;
    setOptions(select,classes.map(cls=>[cls.id,cls.label]),'Choisir une classe');
    const button = el('button','Attribuer et ouvrir'); const lock = el('button','Verrouiller','secondary'); lock.type='button';
    const summary = el('p',null,'status'); summary.setAttribute('role','status');
    const actions = el('div',null,'toolbar'); actions.append(button,lock);
    assign.append(label, select, actions, summary);
    function assigned() {
      const a = classes.find(cls=>cls.id===select.value)?.assignments.find(a=>a.mission_id===m.id);
      summary.textContent=a ? (a.unlocked?'Actuellement accessible à cette classe.':'Actuellement verrouillé pour cette classe.') : 'Choisissez une classe pour gérer l’accès.';
      button.disabled=!select.value; lock.disabled=!a?.unlocked;
      return a;
    }
    select.onchange=assigned; assigned();
    async function assignToClass(unlocked) {
      const a=assigned(), cls=classes.find(cls=>cls.id===select.value);
      if (!cls) return;
      button.disabled=lock.disabled=true;
      try {
        await rpc('cel_t_assign',{p_class:cls.id,p_mission:m.id,p_version:m.version,p_unlocked:unlocked,p_due:a?.due_at || null});
        classes=(await rpc('cel_t_classes')).filter(cls=>!cls.archived); assigned();
      } catch { assigned(); summary.textContent='Attribution impossible. Réessayez.'; }
    }
    assign.onsubmit=event=>{event.preventDefault();assignToClass(true);}; lock.onclick=()=>assignToClass(false);
    const corrigé = el('div',null,'scroll');
    corrigé.append(grid(['Annexe et question','Corrigé et critères','Points'],questions(c).map(q=>[q.annex+' · '+q.label,info.corrections?.[q.id] || expected(mark[q.id]),mark[q.id]?.points ?? 0])));
    if (m.id==='CAP-BUS-27') {
      const guide=el('a','Déroulé et sujet imprimable');
      guide.href='cap-bus-ligne-27.html?guide=1'; guide.target='_blank'; guide.rel='noopener';
      const print=el('button','Imprimer le corrigé','secondary'); print.type='button';
      print.onclick=()=>{
        const doc=window.open('','_blank');
        if (!doc) { status('Autorisez l’ouverture de la fenêtre d’impression.'); return; }
        doc.document.title='Corrigé · Ligne 27';
        const style=el('style','@page{size:A4;margin:13mm}body{font:11pt/1.35 Arial,sans-serif;color:#14243b}table{border-collapse:collapse;width:100%}td,th{border:1px solid #8a9ab1;padding:5px;text-align:left}tr{break-inside:avoid}');
        doc.document.head.append(style);
        doc.document.body.append(el('h1',m.title),el('p','Corrigé professeur · 1 point par décision · Total sur 20'),corrigé.cloneNode(true));
        doc.focus(); doc.print();
      };
      tools.append(guide,print);
    }
    const hints = el('div',null,'scroll');
    if (c.hints) hints.append(grid(['Annexe','Premier indice','Deuxième indice'],c.hints));
    if (info.images) hints.append(expandable('Cadrage des deux preuves visuelles',el('p',info.images.join('\n\n'),'prompt')));
    const rubric=el('div',null,'scroll');
    if (c.rubric) rubric.append(grid(['Objectif','N1 · Non atteint','N2 · Partiellement atteint','N3 · Atteint','N4 · Dépassé'],c.rubric));
    const dossier=el('div',null,'docs');
    dossier.append(el('p','PARTIE RÉSERVÉE À L’ENSEIGNANT','notice'),
      expandable('Guide d’animation et bilan',el('p',info.guide || 'Consulter le déroulé dans le TP élève.')),
      expandable('Corrigé et barème',corrigé),expandable('Cartes indices et preuves',hints),expandable('Grille d’évaluation',rubric));
    box.append(el('h2',m.title),el('p',labels([c.levels?.join(' / '),c.duration+' min',c.production])),tools,preview,dossier,assign);
    status('');
  } catch { if (version===resourceSeq) status('Impossible d’ouvrir le dossier enseignant.'); }
}
$('mission').onchange=resource;
function signalText(kind) {
  if (kind==='focus_lost' || kind==='blur') return 'Écran quitté';
  if (['focus_gained','return','blur_long'].includes(kind)) return 'Retour à la page';
  return kind==='bulk_insert' ? 'Ajout soudain · IA à vérifier' : 'Collage ou dépôt bloqué';
}
async function loadLive() {
  if (!session || view!=='direct') return;
  const seq=++liveSeq, selected=$('taskFilter').value;
  try {
    const entries=selected && !bank(selected) ? rows.map(row=>({
      class_code:row.class_code,student:row.owner_name||row.owner_label,attempt_id:row.id,
      mission_id:row.mission_id,mission:row.mission_title,state:row.status,updated_at:row.updated_at,current_step:row.current_step
    })) : await rpc('cel_t_live_bank',{p_class:$('classFilter').value||null,p_mission:selected||null});
    if (seq!==liveSeq || !session || view!=='direct') return;
    const signature=JSON.stringify(entries);
    if (signature!==liveSignature) {
      liveSignature=signature;
      const match=entries.filter(r=>r.state!=='not_started');
      const remises=new Set(entries.filter(r=>r.state==='submitted').map(r=>r.attempt_id));
      const alerts=entries.filter(r=>(Number(r.blocked_paste)||0)+(Number(r.bulk_insert)||0)+(Number(r.tab_exits)||0)>0);
      $('liveSummary').textContent=entries.length ? match.length+' / '+entries.length+' ont ouvert un TP · '+remises.size+' copie(s) remise(s) · '+alerts.length+' élève(s) avec un signal de suivi' : 'Aucune activité enregistrée pour cette sélection.';
      const box=$('liveRows');
      box.replaceChildren();
      if (entries.length) box.append(grid(['Élève','Exercice','Avancement','Dernière sauvegarde','Signaux de suivi','Copie'],entries.map(row=>{
        const state=row.state==='submitted' ? 'Remis' : row.state==='not_started' ? 'À commencer' : Number(row.current_step)>0 ? 'Étape '+row.current_step : 'Briefing ouvert';
        const activity=state+(row.total>0?' · '+row.answered+'/'+row.total+' questions renseignées':'');
        const flags=el('div',null,'signalCell');
        if (row.blocked_paste>0) flags.append(el('span',row.blocked_paste+' collage(s) bloqué(s)','signal'));
        if (row.bulk_insert>0) flags.append(el('span','À vérifier · '+row.bulk_insert+' insertion(s) de texte','signal'));
        if (row.tab_exits > 0) flags.append(el('span',row.tab_exits+' sortie(s) de l’onglet · '+Math.round(row.hidden_seconds || 0)+' s','signal'));
        const button=el('button',row.state==='submitted'?'Corriger':'Voir le brouillon','secondary');
        button.type='button'; button.disabled=!row.attempt_id;
        button.onclick=()=>openCopy(rows.find(x=>x.id===row.attempt_id) || {
          id:row.attempt_id,mission_id:row.mission_id,mission_title:row.mission,class_code:row.class_code,owner_name:row.student
        });
        return [row.student+' · '+row.class_code,row.mission,activity,date(row.updated_at),flags.childElementCount?flags:'—',button];
      })));
    }
    $('liveStatus').textContent='Actualisé à '+new Date().toLocaleTimeString('fr-FR');
  } catch {
    if (seq===liveSeq) $('liveStatus').textContent='Suivi momentanément indisponible. Nouvel essai dans 5 s.';
  }
}
function reviewText(row) {return row.released?'Validée': row.score != null?'À valider':row.status==='submitted'?'Remise':'Brouillon';}
function listing(row) {return [row.class_code,row.owner_name||row.owner_label,row.mission_title,reviewText(row),date(row.submitted_at),row.auto_score == null ? '—' : fmt.format(row.auto_score)+' / '+row.auto_max,row.score == null ? '—' : fmt.format(row.score)+' / '+row.max];}
function renderRows() {
  displayedRows=view==='direct'?rows:rows.filter(row=>row.status==='submitted');
  $('resultsSummary').textContent=displayedRows.length?displayedRows.length+' copie(s) dans cette vue':
    (view==='direct'?'Aucune sauvegarde pour cette sélection.':'Aucune copie rendue pour cette sélection. Les brouillons restent visibles dans Suivi en direct.');
  $('results').replaceChildren();
  if (displayedRows.length) $('results').append(grid(['Classe','Élève','Exercice','État','Remise','Auto','Note','Copie'],displayedRows.map(row=>{
    const button=el('button',row.status==='submitted'?'Corriger':'Voir le brouillon','secondary screen-only');
    button.type='button'; button.onclick=()=>openCopy(row);
    return [...listing(row),button];
  })));
}
async function loadRows() {
  const version=++listingSeq;
  const p_filter={};
  if ($('classFilter').value) p_filter.class_id=$('classFilter').value;
  if ($('taskFilter').value) p_filter.mission_id=$('taskFilter').value;
  try {
    const result=await rpc('cel_t_attempts',{p_filter});
    if (!session || version!==listingSeq || view==='bibliotheque') return;
    if (!Array.isArray(result)) throw new Error('Résultat indisponible');
    if (JSON.stringify(rows)!==JSON.stringify(result) || /^(Impossible|Chargement)/.test($('resultsSummary').textContent)) {
      rows=result; renderRows();
    }
  } catch {
    if (version===listingSeq && view!=='bibliotheque') $('resultsSummary').textContent='Impossible d’actualiser les copies. Réessayez avec Actualiser.';
  }
}
async function refreshDashboard() {
  if (!session || view==='bibliotheque') return;
  const selected=$('taskFilter').value;
  if (selected && !bank(selected)) {
    await loadRows();
    if (selected===$('taskFilter').value) await loadLive();
  } else {
    await Promise.all([loadRows(),loadLive()]);
  }
}
function changeFilters() {
  ++detailSeq; ++liveSeq; ++listingSeq;
  rows=[]; liveSignature=null;
  $('copy').replaceChildren();
  $('liveRows').replaceChildren();
  $('liveSummary').textContent='Chargement de l’avancement…';
  renderRows();
  $('resultsSummary').textContent='Chargement des copies…';
  refreshDashboard();
}
$('classFilter').onchange=changeFilters; $('taskFilter').onchange=changeFilters;
$('refresh').onclick=refreshDashboard;
function response(a) {
  if (a == null || a === '') return 'Sans réponse';
  if (Array.isArray(a)) return a.join(' → ');
  if (typeof a === 'object') return Object.entries(a).map(([k,v])=>k+' · '+v).join('\n');
  return String(a);
}
async function openCopy(row) {
  if (view!=='correction') tab('correction');
  const version=++detailSeq;
  const box=$('copy'); box.replaceChildren();
  status('Lecture de la copie…');
  try {
    const result=await rpc('cel_t_attempt',{p_attempt:row.id});
    if (!session || version!==detailSeq) return;
    const {attempt,mission,grade}=result, fields=new Map();
    const form=el('form',null,'work');
    const heading=el('h2',row.mission_title); heading.tabIndex=-1;
    form.append(heading,el('p',labels([row.class_code,row.owner_name||row.owner_label,attempt.submitted_at?'Remise '+date(attempt.submitted_at):'Brouillon · dernière sauvegarde '+date(attempt.updated_at)]),'identity'));
    const isBankCopy=Boolean(mission.content.bank);
    {
      const activity=(result.events || []).filter(event=>['focus_lost','focus_gained','blur','return','blur_long'].includes(event.kind));
      if (activity.length) {
        const timeline=grid(['Heure','Événement observé','Durée'],activity.map(event=>[
          date(event.at),signalText(event.kind),Number.isFinite(event.detail?.seconds)?event.detail.seconds+' s':'—'
        ]));
        const exits=activity.filter(e=>['focus_lost','blur'].includes(e.kind)).length;
        const seconds=activity.reduce((sum,e)=>sum+(Number(e.detail?.seconds)||0),0);
        form.append(expandable('Activité de la page · '+exits+' sortie(s) · '+Math.round(seconds)+' s',timeline));
      }
      const flagged=(result.events || []).filter(event=>['bulk_insert','paste_blocked'].includes(event.kind));
      if (flagged.length) {
        const note=el('div',null,'scroll');
        note.append(el('p','À vérifier avec l’élève. Un signal de saisie peut avoir plusieurs causes et ne permet pas de conclure à un usage de l’IA.'));
        const labelOf = id => {
          const index = /^bilan[1-9]\d*$/.test(id || '') ? Number(id.slice(5))-1 : -1;
          return mission.content.reflection?.[index] || questions(mission.content).find(q=>q.id===id)?.label || id || '—';
        };
        note.append(grid(['Heure','Question','Signal observé','Taille du bloc'],flagged.map(event=>[
          date(event.at),labelOf(event.detail?.question),signalText(event.kind),
          (event.detail?.characters ?? event.detail?.chars) ? event.detail.characters+' caractères':'—'
        ])));
        const eventPanel=expandable('Signaux de saisie · '+flagged.length,note);
        eventPanel.open=true; form.append(eventPanel);
      }
    }
    const canEdit=attempt.status==='submitted';
    if (!canEdit) form.append(el('p','Ce brouillon est consultable. La notation s’ouvre quand l’élève remet sa copie.','muted'));
    const data=questions(mission.content);
    const grading = attempt.auto_detail?.items || {};
    const table=grid(['Question','Réponse de l’élève','Points auto','Relecture','Points retenus'],data.map(q=>{
      const item=grading[q.id];
      const raw=attempt.answers[q.id];
      const choices=q.options || q.items || [];
      const label=value=>choices.find(item=>item.v===value)?.label || value;
      const answerText=mission.id==='CAP-BUS-27' && raw!=null ? (Array.isArray(raw)?raw.map(label).join(' → '):label(raw)) : response(raw);
      const answer=el('div',answerText,'monosmall');
      const input=el('input'); input.type='number'; input.step='.01'; input.min=0; input.max=item?.max ?? 0; input.required=true;
      input.disabled=!canEdit || !item || !isBankCopy;
      input.value=grade?.item_points?.[q.id] ?? item?.score ?? 0;
      input.setAttribute('aria-label','Points · '+q.label);
      if (item) fields.set(q.id,input);
      return [q.annex+' · '+q.label,answer,item?fmt.format(item.score)+' / '+item.max:'—',item?.manual?'À relire':'',isBankCopy && item?input:'—'];
    }));
    const answers=el('div',null,'scroll'); answers.append(table); form.append(answers);
    if (mission.content.reflection?.length) form.append(expandable(mission.id==='CAP-BUS-27'?'Réponses écrites de l’élève':'Retour réflexif de l’élève',grid(['Question','Réponse'],mission.content.reflection.map((question,i)=>[question,response(attempt.answers['bilan'+(i+1)])]))));
    if (canEdit) {
      const points=el('p',null,'status'); points.setAttribute('aria-live','polite');
      const final = el('input'); final.id='final'; final.className='notefield'; final.type='number'; final.min=0; final.max=20; final.step='.01'; final.required=!isBankCopy;
      final.value=grade?.score ?? (isBankCopy ? '' : attempt.auto_score ?? '');
      const finalLabel=el('label','Note finale / 20'); finalLabel.htmlFor=final.id;
      if (isBankCopy) final.placeholder='Total des points';
      const comment=el('textarea'); comment.id='comment'; comment.maxLength=4000; comment.value=grade?.comment || '';
      const commentLabel=el('label','Appréciation'); commentLabel.htmlFor=comment.id;
      const actions=el('div',null,'toolbar screen-only');
      const draft=el('button','Enregistrer la correction','secondary'); draft.type='submit';
      const valid=el('button','Valider et transmettre'); valid.type='submit';
      actions.append(draft,valid);
      const line=el('p',grade?.released?'Correction validée.':'Correction à valider.','status'); line.setAttribute('role','status');
      function total() { points.textContent='Total des points retenus · '+fmt.format([...fields.values()].reduce((sum,input)=>sum+Number(input.value),0))+' / 20'; }
      if (isBankCopy) { form.append(points);form.addEventListener('input',total);total(); }
      form.append(finalLabel,final,commentLabel,comment,actions,line);
      let updated=grade?.updated_at || null;
      form.onsubmit=async event=>{
        event.preventDefault();
        const released = event.submitter===valid;
        draft.disabled=valid.disabled=true;
        try {
          const p_points=Object.fromEntries([...fields].map(([id,input])=>[id,Number(input.value)]));
          const record = isBankCopy
            ? await rpc('cel_t_review_bank',{p_attempt:row.id,p_points,p_final:final.value===''?null:Number(final.value),p_comment:comment.value,p_validate:released,p_expected_at:updated})
            : await rpc('cel_t_grade',{p_attempt:row.id,p_score:Number(final.value),p_max:20,p_comment:comment.value,p_released:released});
          updated=record.updated_at; row.score=record.score; row.max=record.max; row.released=record.released;
          const position=rows.findIndex(entry=>entry.id===row.id);
          if (position>=0) Object.assign(rows[position],{score:record.score,max:record.max,released:record.released});
          renderRows();
          line.textContent=released?'Correction validée. La note est visible dans l’Atelier élève.':'Correction enregistrée.';
        } catch (error) {
          line.textContent=error.message.includes('CORRECTION_MODIFIEE')?'Une autre correction a été enregistrée. Rouvrez la copie.':'Correction non enregistrée. Vérifiez les points et réessayez.';
        } finally { draft.disabled=valid.disabled=false; }
      };
    }
    box.replaceChildren(form); heading.focus(); status('');
  } catch { if (version===detailSeq) status('Impossible de lire cette copie.'); }
}
$('pdf').onclick=()=>window.print();
$('csv').onclick=()=>{
  const headings=['Classe','Élève','Exercice','État','Remise','Auto','Note'];
  const quote = value => {
    let text=String(value ?? '');
    if (/^[\s]*[=+@-]/.test(text)) text="'"+text;
    return '"'+text.replaceAll('"','""')+'"';
  };
  const body=[headings,...displayedRows.map(listing)].map(cols=>cols.map(quote).join(';')).join('\r\n');
  const url=URL.createObjectURL(new Blob(['\uFEFF'+body],{type:'text/csv;charset=utf-8'}));
  const a=el('a'); a.href=url; a.download='resultats-atelier-gatl.csv'; a.click();
  setTimeout(()=>URL.revokeObjectURL(url),1000);
};
try {
  session=JSON.parse(sessionStorage.getItem(keyName));
  if (session) enter().catch(clear);
} catch { clear(); }
