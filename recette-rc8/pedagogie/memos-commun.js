'use strict';
/* RC7.4 · Mémos : règles communes aux deux portails.
   Un mémo est rattaché à une séquence de la progression et à des compétences du référentiel.
   Avancement : choix du professeur, sinon séances déclarées dans « Ma progression », sinon dates du planning de la classe. */
const GATLMemos=(()=>{
  const B=()=>window.GATL_MEMOS||{memos:[],sequences:[],plan:{},libelles:{},semaines:{}};
  const RUB={notion:'Notion',competence:'Compétence',methode:'Méthode'};
  const COUL={notion:'#1d6fb8',competence:'#1b7f5c',methode:'#a35a00'};
  const ID='MEMOS-ELEVES';
  const classePlan=c=>{const t=[c?.code,c?.label].filter(Boolean).join(' ').toUpperCase().replace(/\s/g,'');return Object.keys(B().plan).find(k=>t.includes(k))||(/CAP/.test(t)?'':/GATL|GTL/.test(t)?'2BACGTL1':/LOG/.test(t)?'1BACLOG':'');};
  const fusion=perso=>{const p=new Map((perso||[]).map(m=>[m.id,m]));return [...B().memos.map(m=>p.has(m.id)?{...p.get(m.id),base:true,modifie:true}:{...m,base:true}),...(perso||[]).filter(m=>!B().memos.some(b=>b.id===m.id))];};
  const jour=d=>{const x=d||new Date();return x.getFullYear()+'-'+String(x.getMonth()+1).padStart(2,'0')+'-'+String(x.getDate()).padStart(2,'0');};
  /* 'vu', 'encours', 'avenir' ou null (séquence absente du programme de la classe) */
  function etat(seq,cls,pub,d){
    if(!seq)return 'vu';
    const choix=pub?.regles?.[cls?.id+'|'+seq],suivi=pub?.suivi?.[classePlan(cls)]?.[seq],p=B().plan[classePlan(cls)]?.[seq],t=jour(d);
    if(choix==='ouvert')return p&&p[1]<t?'vu':'encours';
    if(choix==='ferme')return p?'avenir':null;
    if(!p)return null;
    if(suivi==='oui')return p[1]<t?'vu':'encours';
    if(suivi==='non')return 'avenir';
    return p[0]>t?'avenir':p[1]<t?'vu':'encours';
  }
  const sequences=cls=>{const k=classePlan(cls),p=B().plan[k]||{};return B().sequences.filter(s=>p[s.id]).sort((a,b)=>a.d.localeCompare(b.d,'fr')*-1||p[a.id][0].localeCompare(p[b.id][0])).map(s=>({...s,debut:p[s.id][0],fin:p[s.id][1]}));};
  /* Séances déclarées « réalisées », « reportées »… dans « Ma progression » (navigateur du professeur) */
  function suiviProgression(){
    let st={};try{st=JSON.parse(localStorage.getItem('rc79-test-gatl-v43-progression-demo-v1')||'{}').seances||{};}catch{}
    const r={};
    for(const [cle,v] of Object.entries(st)){
      const x=cle.split('|'),n=Number(x[0]?.slice(1)),seq=B().semaines[x[3]]?.[x[5]]?.[n];if(!seq||!v?.statut)continue;
      const c=r[x[3]]||={};(c[seq]||=[]).push(v.statut);
    }
    for(const c of Object.values(r))for(const [s,l] of Object.entries(c)){const v=l.some(x=>x==='realisee'||x==='partielle')?'oui':l.every(x=>x==='reportee'||x==='annulee')?'non':'';if(v)c[s]=v;else delete c[s];}
    return r;
  }
  const libelle=c=>window.CPRO?.libelle(c)||B().libelles[c]||'';
  const lignes=t=>String(t||'').split(/\n+/).map(x=>x.trim()).filter(Boolean);
  const mots=m=>lignes(m.mots).map(s=>{const i=s.indexOf(':');return i<0?[s,'']:[s.slice(0,i).trim(),s.slice(i+1).trim()];});
  const CSS=`@page{size:A4;margin:14mm 14mm 14mm 25mm}.memo{break-after:page;border:1.5px solid var(--c);border-radius:4mm;padding:6mm 7mm;margin-bottom:8mm}.memo:last-child{break-after:auto}.memo header{display:flex;justify-content:space-between;gap:5mm;color:var(--c);font-weight:700;font-size:10pt}.memo h1{color:var(--c);margin:2mm 0 1mm}.memo .ref{font-size:10pt;color:#444;margin:0 0 3mm}.memo h2{border-color:var(--c);color:var(--c);margin-top:5mm}.memo dt{font-weight:700;margin-top:2.5mm}.memo dd{margin:0 0 0 4mm}.trou{display:block;border-bottom:1px dotted #555;height:8mm}.att{border-left:4px solid #d9822b;padding-left:4mm;margin-top:5mm;break-inside:avoid}.memo .cases li{margin:1.5mm 0 1.5mm 8mm}.gatl-schema{margin:3mm 0;break-inside:avoid}.gatl-schema svg{max-height:52mm;max-width:150mm!important}.gatl-schema figcaption{text-align:center;font-size:9.5pt;color:#444}.deux .gatl-schema svg{max-height:30mm}.deux .gatl-schema{float:right;width:66mm;margin:1mm 0 1mm 4mm}.deux .gatl-schema figcaption{display:none}.avis{font-size:10pt;margin-top:6mm;border-top:1px solid #ccc;padding-top:2mm}
.deux{font-size:9.5pt}.deux .memo{break-after:auto;break-inside:avoid;margin-bottom:4mm;padding:3mm 5mm;line-height:1.28}.deux .memo h1{font-size:12.5pt;margin:1mm 0 0}.deux .memo h2{overflow:hidden;font-size:10.5pt;margin:2mm 0 1mm}.deux .memo dl{margin:0}.deux .memo :is(dt,dd){display:inline;margin:0}.deux .memo dt::after{content:' : '}.deux .memo dd::after{content:'\\A';white-space:pre}.deux .memo .trou{display:inline-block;width:70mm;height:5mm}.deux .memo :is(dt,p,li,.att,.avis){margin-top:.8mm;margin-bottom:.5mm}.deux .memo :is(header,.ref,.avis){font-size:8.5pt}.deux .case{width:3.5mm;height:3.5mm}`;
  const ETAT={vu:'Déjà vu',encours:'En ce moment',avenir:'À voir'};
  const tete=(t,c='')=>'<!doctype html><html lang="fr"><head><meta charset="utf-8"><title>'+GATLFeuille.h(t)+'</title><style>'+GATLFeuille.CSS+CSS+'</style></head><body class="'+c+'"><div class="outils"><button type="button" id="imp">Imprimer / Enregistrer en PDF</button><span>La marge de gauche laisse la place pour perforer.</span></div>';
  function html(l,{trous=false,deux=false,cls=null,pub=null}={}){
    const h=GATLFeuille.h,para=GATLFeuille.para,trou=n=>'<i class="trou"></i>'.repeat(n);
    return tete(l.length===1?'Mémo - '+l[0].titre:'Mémos',deux?'deux':'')+l.map(m=>{
      const s=B().sequences.find(x=>x.id===m.seq),e=cls?etat(m.seq,cls,pub):null;
      return '<article class="memo" style="--c:'+(COUL[m.type]||COUL.notion)+'"><header><span>'+h(RUB[m.type]||'')+(s?' · '+h(s.titre):'')+'</span><span>'+(e?h(ETAT[e]):'☐ Vu')+'</span></header><h1>'+h(m.titre)+'</h1>'
       +(m.codes.length?'<p class="ref">'+m.codes.map(c=>h(c+' · '+libelle(c))).join('<br>')+'</p>':'')
       +(window.GATLSchemas?GATLSchemas.figure(GATLSchemas.memo(m)):'')
       +(mots(m).length?'<h2>Les mots à connaître</h2><dl>'+mots(m).map(([a,b])=>'<dt>'+h(a)+'</dt><dd>'+(trous||!b?trou(b.length>90?2:1):h(b))+'</dd>').join('')+'</dl>':'')
       +(lignes(m.methode).length?'<h2>Ce que je dois savoir faire</h2><ul class="cases">'+lignes(m.methode).map(x=>'<li><span class="case"></span>'+h(x)+'</li>').join('')+'</ul>':'')
       +(m.exemple?.trim()?'<h2>Un exemple</h2>'+(trous?trou(3):para(m.exemple)):'')
       +(m.attention?.trim()?'<div class="att"><b>Attention</b>'+para(m.attention)+'</div>':'')
       +'<p class="avis">Je connais cette fiche : ☐ pas encore&nbsp;&nbsp; ☐ presque&nbsp;&nbsp; ☐ oui</p></article>';}).join('')+'</body></html>';
  }
  function sommaire(l,cls,pub,nom=''){
    const h=GATLFeuille.h;let x=tete('Sommaire des mémos')+'<h1>Sommaire de mes mémos</h1><p>Nom et prénom : '+h(nom||'……………………………………')+'&nbsp;&nbsp; Classe : '+h(cls?.label||'')+'</p>';
    for(const s of [...sequences(cls),{id:'',titre:'Autres mémos'}]){const r=l.filter(m=>(m.seq||'')===s.id);if(r.length)x+='<h2>'+h(s.titre)+'</h2><table><thead><tr><th>Mémo</th><th>Compétences</th><th>Avancement</th><th>Dans mon classeur</th><th>Je le connais</th></tr></thead><tbody>'+r.map(m=>'<tr><td>'+h(m.titre)+'</td><td>'+h(m.codes.join(', '))+'</td><td>'+h(ETAT[etat(m.seq,cls,pub)]||'')+'</td><td>☐</td><td>☐</td></tr>').join('')+'</tbody></table>';}
    return x+'</body></html>';
  }

  // ---------- portail élèves
  const el=(t,x,c)=>{const e=document.createElement(t);if(x!=null)e.textContent=x;if(c)e.className=c;return e;};
  const bt=(t,f,c='secondary')=>{const b=el('button',t,c);b.type='button';b.onclick=f;return b;};
  const frDate=s=>s.split('-').reverse().slice(0,2).join('/');
  async function eleve(hote,ctx){
    hote.replaceChildren(el('p','Chargement des mémos…'));
    const r=await ctx.rpc('cel_get_mission',{p_id:ID,p_token:ctx.token}).catch(()=>null),pub=r?.publies?{regles:r.regles,suivi:r.suivi}:null,cls=ctx.user.class;
    const tous=fusion(r?.publies||[]).filter(m=>!m.masque);
    hote.replaceChildren(el('h1','Mes mémos'),el('p','Les notions et les compétences de ta progression. Lis-les, imprime-les et range-les dans ton classeur.'));
    const msg=el('p','','status');msg.setAttribute('role','status');
    const sortir=h=>{if(!GATLFeuille.ouvrir(h))msg.textContent='Autorise l’ouverture de fenêtres pour imprimer.';};
    const groupes=[...sequences(cls),{id:'',titre:'Autres mémos'}].map(s=>({s,e:etat(s.id,cls,pub),l:tous.filter(m=>(m.seq||'')===s.id)})).filter(g=>g.l.length&&g.e);
    // séquence ouverte par le professeur hors du planning de la classe
    for(const s of B().sequences)if(!groupes.some(g=>g.s.id===s.id)){const e=etat(s.id,cls,pub),l=tous.filter(m=>m.seq===s.id);if(e&&e!=='avenir'&&l.length)groupes.push({s,e,l});}
    const dispo=groupes.filter(g=>g.e!=='avenir').flatMap(g=>g.l);
    if(dispo.length){const a=el('div',null,'pf-choix');a.append(bt('Imprimer tous mes mémos',()=>sortir(html(dispo,{cls,pub})),''),bt('Deux par page',()=>sortir(html(dispo,{cls,pub,deux:true}))),bt('Version à compléter',()=>sortir(html(dispo,{cls,pub,trous:true}))),bt('Sommaire du classeur',()=>sortir(sommaire(dispo,cls,pub,ctx.user.student.display_name))));hote.append(a);}
    else hote.append(el('p','Aucun mémo disponible pour ta classe pour l’instant.'));
    hote.append(msg);
    for(const [e,t] of [['encours','En ce moment'],['vu','Déjà vus'],['avenir','À voir plus tard']]){
      const g=groupes.filter(x=>x.e===e);if(!g.length)continue;
      const s=el('details',null,'pf-sec');s.open=e==='encours'||(e==='vu'&&!groupes.some(x=>x.e==='encours'));s.append(el('summary',t+' ('+g.reduce((n,x)=>n+x.l.length,0)+')'));
      for(const x of g){s.append(el('h3',x.s.titre));{const r=window.GATLReperes?.sequence(x.s.id);if(r)s.append(r);}
        if(e==='avenir'){const u=el('ul');for(const m of x.l)u.append(el('li',m.titre));s.append(el('p',x.s.debut&&jour()<x.s.debut?'Prévu à partir du '+frDate(x.s.debut)+'.':'Ton professeur l’ouvrira bientôt.','muted'),u);continue;}
        for(const m of x.l){const d=el('details',null,'pf-comp');d.append(el('summary',m.titre));
          if(m.codes.length)d.append(el('p',m.codes.map(c=>c+' · '+libelle(c)).join(' — '),'muted'));
          if(window.GATLSchemas){const z=el('div');z.innerHTML=GATLSchemas.figure(GATLSchemas.memo(m));d.append(z);}
          const dl=el('dl');for(const [a,b] of mots(m))dl.append(el('dt',a),el('dd',b));d.append(dl);
          if(lignes(m.methode).length){const u=el('ul');for(const y of lignes(m.methode))u.append(el('li',y));d.append(el('b','Ce que je dois savoir faire'),u);}
          if(m.exemple?.trim())d.append(el('b','Un exemple'),el('p',m.exemple));if(m.attention?.trim())d.append(el('b','Attention'),el('p',m.attention));
          d.append(bt('Imprimer ce mémo',()=>sortir(html([m],{cls,pub}))));s.append(d);}
      }
      hote.append(s);
    }
  }
  return {ID,RUB,ETAT,fusion,etat,sequences,classePlan,suiviProgression,libelle,html,sommaire,eleve,sources:()=>B().sequences};
})();
window.GATLMemos=GATLMemos;
