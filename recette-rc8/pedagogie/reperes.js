'use strict';
/* RC7.5 · Plus jamais un code seul : chaque compétence ou exercice cité par son numéro est suivi de son nom.
   Un clic sur une compétence ouvre son descriptif : à quoi elle correspond et ce qui est attendu. */
const GATLReperes=(()=>{
  const D=window.GATL_REPERES,el=(t,x,c)=>{const e=document.createElement(t);if(x!=null)e.textContent=x;if(c)e.className=c;return e;};
  const norm=s=>String(s).normalize('NFD').replace(/[̀-ͯ]/g,'').replace(/[’']/g,"'").toLowerCase();
  const CODE=/\bC[1-4]\.\d(?:\.\d)?\b/g,EXO=/\b(?:CEL-LOG-\d\d|SEANCE-[A-Z]\d\d|CMD150-\d\d|NOROIT-M\w+|TP-[A-Z0-9-]+)\b/g;
  function descriptif(quoi,attendu,c='rep-desc'){const d=el('div',null,c);for(const [t,v] of [['À quoi ça correspond',quoi],['Ce qui est attendu',attendu]]){const p=el('p');p.append(el('b',t+' : '),document.createTextNode(v));d.append(p);}return d;}
  const code=c=>D.codes[c]?descriptif(D.codes[c][2],D.codes[c][3]):null;
  const module=t=>D.modules[t]?descriptif(...D.modules[t]):null;
  const sequence=id=>D.sequences[id]?descriptif(D.sequences[id][1],D.sequences[id][2]):null;
  let bulle;
  function ouvrir(c,ancre){
    bulle?.remove();const x=D.codes[c];if(!x)return;
    bulle=el('div',null,'rep-bulle');bulle.setAttribute('role','dialog');bulle.setAttribute('aria-label',x[0]);
    const f=el('button','Fermer');f.type='button';f.className='secondary';const fermer=()=>{bulle?.remove();bulle=null;ancre.focus?.();};f.onclick=fermer;
    bulle.onkeydown=e=>{if(e.key==='Escape'){e.stopPropagation();fermer();}};
    bulle.append(el('strong',c+' · '+x[0]),el('p',x[1]),code(c),f);
    (ancre.closest('dialog')||document.body).append(bulle);f.focus({preventScroll:true});
  }
  document.addEventListener('click',e=>{if(bulle&&!bulle.contains(e.target)&&!e.target.closest?.('.rep-code')){bulle.remove();bulle=null;}});
  const IGNORE='script,style,textarea,input,select,svg,code,pre,.rep-code,.rep-bulle,.cpro-v4-sans,[contenteditable],#bank-content';
  function traiter(n){
    const t=n.nodeValue,p=n.parentElement;if(!p||p.closest(IGNORE))return;
    const inerte=Boolean(p.closest('button,a,label,summary,[role=button]'));   // dans un bouton : le nom s'ajoute, le clic du bouton reste le sien
    const l=[];
    for(const m of t.matchAll(CODE))if(D.codes[m[0]])l.push([m.index,m[0],'c']);
    for(const m of t.matchAll(EXO))if(D.exercices[m[0]])l.push([m.index,m[0],'e']);
    if(!l.length)return;l.sort((a,b)=>a[0]-b[0]);
    const bloc=norm((p.closest('li,tr,article,label,p,summary,section,fieldset,h2,h3,h4')||p).textContent),f=document.createDocumentFragment();let i=0,change=false;
    for(const [pos,k,g] of l){
      const apres=norm(t.slice(pos+k.length,pos+k.length+40)+(n.nextSibling?.textContent||p.nextElementSibling?.textContent||'').slice(0,60));
      f.append(t.slice(i,pos));i=pos+k.length;
      if(g==='e'){f.append(k);const titre=D.exercices[k];if(!bloc.includes(norm(titre).slice(0,18))){f.append(el('span',' · '+titre,'rep-nom'));change=true;}continue;}
      const s=el('span',k,'rep-code');if(!inerte){s.tabIndex=0;s.setAttribute('role','button');s.title='Voir le descriptif';s.setAttribute('aria-label',k+' '+D.codes[k][0]+', voir le descriptif');
      s.onclick=e=>{e.preventDefault();e.stopPropagation();ouvrir(k,s);};s.onkeydown=e=>{if(e.key==='Enter'||e.key===' '){e.preventDefault();ouvrir(k,s);}};}else s.classList.add('rep-inerte');
      if(!apres.includes(norm(D.codes[k][1]).slice(0,14)))s.append(el('span',' '+D.codes[k][0],'rep-nom'));
      f.append(s);change=true;
    }
    if(!change)return;f.append(t.slice(i));n.replaceWith(f);
  }
  function parcourir(racine){
    if(racine.nodeType===3){traiter(racine);return;}
    if(racine.nodeType!==1||racine.closest(IGNORE))return;
    const w=document.createTreeWalker(racine,NodeFilter.SHOW_TEXT,{acceptNode:n=>/C[1-4]\.\d|CEL-LOG-|SEANCE-|CMD150-|NOROIT-M|TP-/.test(n.nodeValue)?NodeFilter.FILTER_ACCEPT:NodeFilter.FILTER_SKIP}),l=[];
    while(w.nextNode())l.push(w.currentNode);l.forEach(traiter);
  }
  const file=new Set();let prevu=0;
  const vider=()=>{prevu=0;const l=[...file];file.clear();for(const n of l)if(n.isConnected)parcourir(n);};
  function lancer(){
    parcourir(document.body);
    new MutationObserver(ms=>{for(const m of ms){if(m.type==='characterData')file.add(m.target);else for(const n of m.addedNodes)file.add(n);}if(file.size&&!prevu)prevu=requestAnimationFrame(vider);}).observe(document.body,{subtree:true,childList:true,characterData:true});
  }
  if(document.readyState==='loading')document.addEventListener('DOMContentLoaded',lancer);else lancer();
  return {code,module,sequence,descriptif,court:c=>D.codes[c]?.[0]||'',cle:t=>Object.keys(D.cles).find(k=>D.cles[k]===t)||'',modules:()=>Object.entries(D.cles),codes:()=>Object.entries(D.codes).map(([c,x])=>[c,x[0]])};
})();
window.GATLReperes=GATLReperes;
