'use strict';
/* RC7.4 · Effet des alertes sur la note.
   - Côté professeur : points retirés calculés d'après les alertes de la copie, appliqués à la note, toujours modifiables avant validation.
   - Côté élève : la règle est annoncée et chaque alerte est signalée tout de suite.
   Le barème est gardé dans le navigateur du professeur (aucune modification de la base). */
const GATLAlertes=(()=>{
  const CLE='gatl-alertes-bareme', DEFAUT={actif:true,paste:1,bulk:2,sortie:.5,fenetre:.5,tolerance:1,plafond:5};
  const SEUIL=15, GROUPE=30000;                                   // sortie de moins de 15 s : sans effet ; rafale de 30 s : une seule alerte
  const NOMS={paste:['collage bloqué','collages bloqués'],bulk:['bloc de texte ajouté d’un coup','blocs de texte ajoutés d’un coup'],sortie:['sortie de page','sorties de page'],fenetre:['deuxième fenêtre','deuxièmes fenêtres']};
  const fr=n=>String(Math.round(n*100)/100).replace('.',','), num=s=>Number(String(s).replace(',','.'));
  const el=(t,x)=>{const e=document.createElement(t);if(x!=null)e.textContent=x;return e;};
  const bareme=()=>{try{return {...DEFAUT,...JSON.parse(localStorage.getItem(CLE)||'{}')};}catch{return {...DEFAUT};}};
  const enregistrer=b=>{try{localStorage.setItem(CLE,JSON.stringify(b));return true;}catch{return false;}};
  const duree=e=>e.detail?.duration_ms??e.duration_ms??(e.detail?.seconds!=null?e.detail.seconds*1000:null);
  function type(e){
    if(e.kind==='paste_blocked')return 'paste';
    if(e.kind==='bulk_insert')return 'bulk';
    if(e.kind==='duplicate_window')return 'fenetre';
    if(['blur_long','focus_gained','return'].includes(e.kind))return (duree(e)||0)>=SEUIL*1000?'sortie':null;
    return null;
  }
  function calculer(events){
    const b=bareme(),vus={},compte={};let total=0,points=0;
    for(const e of [...(events||[])].sort((x,y)=>String(x.at).localeCompare(String(y.at)))){
      const t=type(e);if(!t)continue;
      const at=Date.parse(e.at),cle=t+'|'+(e.student_id||'');
      if(vus[cle]!=null&&at-vus[cle]<GROUPE){vus[cle]=at;continue;}
      vus[cle]=at;total++;compte[t]=(compte[t]||0)+1;
      if(total>b.tolerance)points+=Number(b[t])||0;
    }
    return {total,compte,retrait:b.actif?Math.min(points,b.plafond):0,plafonne:points>b.plafond,
      texte:Object.entries(compte).map(([t,n])=>n+' '+NOMS[t][n>1?1:0]).join(', ')};
  }
  const MARQUE=/\n?— Alertes : ([\d,]+) point\(s\) retiré\(s\), note avant alertes ([\d,]+)\/([\d,]+)[^\n]*/;
  /* note : champ de la note AVANT alertes ; base() : note saisie ou total des questions ; max() : note maximale */
  function panneau({events,grade,note,comment,base,max=()=>20}){
    const r=calculer(events),b=bareme(),boite=el('div');boite.className='alertes-note';
    const deja=String(grade?.comment||'').match(MARQUE),champ=el('input'),resultat=el('p');
    if(deja){comment.value=comment.value.replace(MARQUE,'').trim();if(note.value!=='')note.value=num(deja[2]);}
    champ.type='number';champ.min='0';champ.max=String(max());champ.step='0.25';champ.setAttribute('aria-label','Points retirés pour les alertes');
    const propose=Math.round(r.retrait*max()/20*4)/4;
    champ.value=deja?num(deja[1]):grade?.score!=null?0:propose;
    const valeur=()=>base?base():note.value===''?null:Number(note.value);
    const finale=()=>{const v=valeur();return v==null?null:Math.max(0,Math.round((v-(Number(champ.value)||0))*100)/100);};
    const maj=()=>{const v=valeur();resultat.textContent=v==null?'Saisis la note avant alertes : le retrait sera appliqué.':'Note enregistrée : '+fr(v)+' − '+fr(Number(champ.value)||0)+' = '+fr(finale())+' / '+fr(max());};
    boite.append(el('strong','Effet des alertes'),el('p',r.total?r.total+' alerte(s) retenue(s) : '+r.texte+'.'+(r.plafonne?' Plafond de '+fr(b.plafond)+' points atteint.':'')+(b.actif&&b.tolerance?' '+(b.tolerance>1?'Les '+b.tolerance+' premières valent':'La première vaut')+' avertissement.':''):'Aucune alerte retenue pour cette copie.'));
    if(!b.actif)boite.append(el('p','Le retrait automatique est désactivé (onglet « Alertes »).'));
    if(grade?.score!=null&&!deja&&propose)boite.append(el('p','Cette copie est déjà notée : le retrait proposé ('+fr(propose)+') n’a pas été appliqué.'));
    const lab=el('label','Points retirés ');lab.append(champ);
    const zero=el('button','Ne rien retirer');zero.type='button';zero.className='secondary';zero.onclick=()=>{champ.value=0;maj();};
    boite.append(lab,zero,resultat);champ.oninput=maj;note.addEventListener('input',maj);maj();
    return {el:boite,maj,appliquer(){
      const v=valeur(),retrait=Math.min(Number(champ.value)||0,v??0);
      if(v==null||retrait<=0)return {score:v,comment:comment.value};
      const marque='— Alertes : '+fr(retrait)+' point(s) retiré(s), note avant alertes '+fr(v)+'/'+fr(max())+(r.texte?' ('+r.texte+')':'')+'.';
      return {score:finale(),comment:(comment.value.trim().slice(0,1800)+'\n'+marque).trim()};
    }};
  }
  function points(e){const b=bareme(),t=type(e);if(!b.actif)return 'Désactivé';return t&&Number(b[t])?'− '+fr(b[t]):'Sans effet';}
  function reglages(apres){
    const b=bareme(),boite=el('div');boite.className='alertes-note no-print';
    boite.append(el('strong','Points retirés sur 20'));
    const grille=el('div');grille.className='alertes-grille';const champs={};
    for(const [k,t] of [['paste','Collage bloqué'],['bulk','Bloc de texte ajouté d’un coup'],['sortie','Sortie de page de plus de 15 s'],['fenetre','Deuxième fenêtre ouverte'],['tolerance','Premières alertes sans retrait'],['plafond','Retrait maximal']]){
      const i=el('input');i.type='number';i.min='0';i.max=k==='tolerance'?'10':'20';i.step=k==='tolerance'?'1':'0.25';i.value=b[k];champs[k]=i;const l=el('label',t+' ');l.append(i);grille.append(l);
    }
    const a=el('input');a.type='checkbox';a.checked=b.actif;const la=el('label');la.append(a,' Retirer les points automatiquement lors de la correction');
    const ok=el('button','Enregistrer ce barème'),etat=el('span');ok.type='button';etat.setAttribute('role','status');
    ok.onclick=()=>{const n={actif:a.checked};for(const [k,i] of Object.entries(champs))n[k]=Math.max(0,Math.min(Number(i.max),Number(i.value)||0));etat.textContent=enregistrer(n)?' Barème enregistré sur cet ordinateur.':' Enregistrement impossible dans ce navigateur.';apres?.();};
    boite.append(la,grille,ok,etat,el('p','Plusieurs alertes du même type en moins de 30 secondes comptent pour une seule. Tu peux toujours corriger ou annuler le retrait sur chaque copie.'));
    return boite;
  }
  // ---- élève
  let cle='',n=0;
  function eleve(id){
    const bouton=document.getElementById('submit');if(!bouton)return;
    let p=document.getElementById('alerteNote');
    if(!p){p=el('p');p.id='alerteNote';p.setAttribute('role','status');bouton.before(p);}
    if(cle!==id){cle=id;n=0;}
    p.hidden=!id;p.classList.toggle('active',n>0);
    p.textContent=n?n+(n>1?' alertes signalées':' alerte signalée')+' à ton professeur. Les alertes peuvent retirer des points.':'Coller un texte ou quitter la page peut te retirer des points.';
  }
  function signaler(id,kind,ms){
    if(!type({kind,detail:{duration_ms:ms}}))return;
    if(cle!==id){cle=id;n=0;}
    const now=Date.now();if(signaler.dernier?.[kind]&&now-signaler.dernier[kind]<GROUPE){signaler.dernier[kind]=now;return;}
    (signaler.dernier||={})[kind]=now;n++;eleve(id);
  }
  return {bareme,calculer,panneau,reglages,points,eleve,signaler,type};
})();
window.GATLAlertes=GATLAlertes;
