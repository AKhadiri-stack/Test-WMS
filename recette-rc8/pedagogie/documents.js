'use strict';
/* RC7.5 · « Mes documents » : le professeur importe un fichier, le relit, puis le rattache à un module et à des compétences.
   Le fichier reste un brouillon privé de la base tant qu'il n'est pas partagé. Portail élèves : lecture des documents partagés avec la classe. */
const GATLDocuments=(()=>{
  const INDEX='DOCS-ELEVES',MAX=4*1024*1024;
  const TYPES={cours:'Cours',exercice:'Exercice ou TP',methode:'Fiche méthode',evaluation:'Évaluation',corrige:'Corrigé (professeur seulement)',autre:'Autre ressource'};
  const FORMATS={pdf:'application/pdf',jpg:'image/jpeg',jpeg:'image/jpeg',png:'image/png',docx:'application/vnd.openxmlformats-officedocument.wordprocessingml.document',pptx:'application/vnd.openxmlformats-officedocument.presentationml.presentation',xlsx:'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet'};
  const el=(t,x,c)=>{const e=document.createElement(t);if(x!=null)e.textContent=x;if(c)e.className=c;return e;};
  const bt=(t,f,c='secondary')=>{const b=el('button',t,c);b.type='button';b.onclick=f;return b;};
  const base64=b=>new Promise((ok,ko)=>{const r=new FileReader();r.onload=()=>ok(String(r.result).split(',')[1]);r.onerror=()=>ko(r.error);r.readAsDataURL(b);});
  const blob=f=>new Blob([Uint8Array.from(atob(f.data),c=>c.charCodeAt(0))],{type:Object.values(FORMATS).includes(f.type)?f.type:'application/octet-stream'});
  async function lire(file){
    const ext=file.name.split('.').pop().toLowerCase();
    if(!FORMATS[ext])throw Error('« '+file.name+' » : formats acceptés PDF, JPG, PNG, Word, PowerPoint et Excel.');
    let b=file,type=FORMATS[ext];
    if(type.startsWith('image/')){                                 // photo allégée et redressée
      let im;try{im=await createImageBitmap(file,{imageOrientation:'from-image'});}catch{throw Error('« '+file.name+' » n’est pas une image lisible.');}
      const k=Math.min(1,1800/Math.max(im.width,im.height)),c=document.createElement('canvas');c.width=im.width*k;c.height=im.height*k;const g=c.getContext('2d');g.fillStyle='#fff';g.fillRect(0,0,c.width,c.height);g.drawImage(im,0,0,c.width,c.height);b=await new Promise(r=>c.toBlob(r,'image/jpeg',.86));type='image/jpeg';
    }else{const t=new Uint8Array(await file.slice(0,4).arrayBuffer()),s=String.fromCharCode(...t);if(ext==='pdf'?s!=='%PDF':s.slice(0,2)!=='PK')throw Error('« '+file.name+' » est abîmé ou n’est pas un vrai fichier '+ext.toUpperCase()+'.');}
    if(b.size>MAX)throw Error('« '+file.name+' » est trop lourd ('+(b.size/1048576).toFixed(1).replace('.',',')+' Mo). Maximum : 4 Mo.');
    return {nom:file.name,type,taille:b.size,data:await base64(b)};
  }
  function montrer(f,fenetre){
    const url=URL.createObjectURL(blob(f));
    if(/^(image\/|application\/pdf)/.test(f.type)){if(fenetre)fenetre.location=url;else window.open(url,'_blank');}
    else{fenetre?.close();const a=el('a');a.href=url;a.download=f.nom;a.click();}
    setTimeout(()=>URL.revokeObjectURL(url),120000);
  }
  const contenu=d=>({title:d.titre,service:'Document',summary:'',levels:[],competences:[],documents:[],steps:[],open:false,fichier:d.fichier});

  // ================= élève
  async function eleve(hote,ctx){
    hote.replaceChildren(el('p','Chargement des documents…'));
    const r=await ctx.rpc('cel_get_mission',{p_id:INDEX,p_token:ctx.token}).catch(()=>null),l=(r?.liste||[]).filter(d=>d.classes.includes(ctx.user.class?.id));
    const msg=el('p','','status');msg.setAttribute('role','status');
    hote.replaceChildren(el('h1','Mes documents'),el('p','Les documents partagés par ton professeur, rangés par module.'),msg);
    if(!l.length){hote.append(el('p','Aucun document pour l’instant.'));return;}
    for(const m of [...new Set(l.map(d=>d.module))]){
      const s=el('section',null,'pf-sec');s.append(el('h2',m||'Autres documents'));const z=window.GATLReperes?.module(m);if(z)s.append(z);
      for(const d of l.filter(x=>x.module===m)){
        const c=el('article',null,'pf-comp');c.append(el('h3',d.titre),el('p',TYPES[d.type]||'Document','muted'));
        if(d.descriptif||d.attendu)c.append(GATLReperes.descriptif(d.descriptif||'—',d.attendu||'—'));
        if(d.codes.length)c.append(el('p','Compétences : '+d.codes.join(', ')));
        const b=bt(/^(image|application\/pdf)/.test(d.format)?'Ouvrir':'Télécharger',async()=>{
          const w=/^(image|application\/pdf)/.test(d.format)?window.open('','_blank'):null;b.disabled=true;msg.textContent='';
          try{const x=await ctx.rpc('cel_get_mission',{p_id:d.id,p_version:d.version,p_token:ctx.token});if(!x?.fichier)throw 0;montrer(x.fichier,w);}
          catch{w?.close();msg.textContent='Ce document n’est pas disponible pour le moment.';}finally{b.disabled=false;}
        },'');c.append(b);s.append(c);
      }
      hote.append(s);
    }
  }
  return {INDEX,TYPES,lire,montrer,contenu,eleve};
})();
window.GATLDocuments=GATLDocuments;
