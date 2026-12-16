'use strict';
/* RC7.4 · Feuilles A4 à imprimer ou à enregistrer en PDF : exercice, copie remplie, devoir sur table, corrigé.
   Le corrigé n'est imprimé que depuis le portail professeur, avec les clés déjà chargées dans sa session. */
const GATLFeuille=(()=>{
  const h=v=>String(v??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
  const fr=n=>String(Math.round(n*100)/100).replace('.',',');
  const para=t=>String(t??'').split(/\n+/).filter(Boolean).map(x=>'<p>'+h(x)+'</p>').join('');
  function propre(html){                                          // contenu riche : balises de texte seulement
    const ok=new Set('P DIV SPAN BR B STRONG EM I U UL OL LI TABLE THEAD TBODY TR TH TD H3 H4 BLOCKQUOTE DL DT DD SUP SUB'.split(' ')),non=new Set('SCRIPT STYLE IFRAME OBJECT SVG MATH'.split(' '));
    const lire=p=>[...p.childNodes].map(n=>n.nodeType===3?h(n.textContent):n.nodeType!==1||non.has(n.tagName.toUpperCase())?'':ok.has(n.tagName)?n.tagName==='BR'?'<br>':'<'+n.tagName.toLowerCase()+'>'+lire(n)+'</'+n.tagName.toLowerCase()+'>':lire(n)).join('');
    return lire(new DOMParser().parseFromString(html||'','text/html').body);
  }
  const grille=(cols,rows,cell)=>'<table><thead><tr>'+(cols||[]).map(c=>'<th>'+h(c)+'</th>').join('')+'</tr></thead><tbody>'+(rows||[]).map(r=>'<tr>'+r.map(cell).join('')+'</tr>').join('')+'</tbody></table>';
  function documentHtml(d){
    let x='<section class="doc"><h3>'+h(d.title)+'</h3>';
    if(d.from||d.subject)x+='<p>'+[['De',d.from],['À',d.to],['Date',d.date],['Objet',d.subject]].filter(a=>a[1]).map(a=>'<b>'+a[0]+' :</b> '+h(a[1])).join('<br>')+'</p>';
    if(d.columns||d.rows)x+=grille(d.columns,d.rows,c=>'<td>'+h(c&&typeof c==='object'?c.text??'':c)+'</td>');
    if(d.text)x+=para(d.text);if(d.body)x+=para(d.body);if(d.html)x+=propre(d.html);
    if(d.chart&&window.GATLGraphique)x+='<figure class="graphique">'+window.GATLGraphique.svg(d.chart)+'</figure>'; /* RC7.8 */
    if(d.note)x+='<p class="note">'+h(d.note)+'</p>';
    return x+'</section>';
  }
  const lignes=n=>'<div class="lignes">'+'<i></i>'.repeat(n)+'</div>';
  /* reponse : réponse de l'élève ; cle : corrigé du professeur */
  function champ(q,reponse,cle){
    const libelle=v=>(q.options||q.items||[]).find(o=>o.v===v)?.label??v;
    const cells=cle?.cells||cle?.variants?.[0];
    if(q.type==='table'){
      const autres=cle?.variants?.length>1?'<p class="cle">Autres réponses admises pour : '+h([...new Set(cle.variants.slice(1).flatMap(v=>Object.entries(v).filter(([k,x])=>String(x.value)!==String(cells[k]?.value)).map(([,x])=>x.value)))].join(', '))+'</p>':'';
      return grille(q.columns,q.rows,c=>c&&typeof c==='object'&&c.input?'<td class="vide">'+(cells?'<b class="cle">'+h(nombre(cells[c.input]?.value))+'</b>':h(reponse?.[c.input]??''))+'</td>':'<td>'+h(c)+'</td>')+autres+(cells?'':criteres(cle));
    }
    if(q.type==='choice'||q.type==='multi'){
      const bons=cle?[].concat(cle.values??cle.value??[]):[].concat(reponse??[]);
      return '<ul class="cases">'+(q.options||[]).map(o=>'<li class="'+(cle&&bons.includes(o.v)?'cle':'')+'"><span class="case">'+(bons.includes(o.v)?'✕':'')+'</span>'+h(o.label)+'</li>').join('')+'</ul>'+criteres(cle);
    }
    if(q.type==='order'){
      const suite=cle?.values||reponse||[],tri=[...(q.items||[])].sort((a,b)=>a.label.localeCompare(b.label,'fr'));
      return '<p class="note">Numérote dans l’ordre.</p><ul class="cases">'+tri.map(o=>'<li><span class="case'+(cle?' cle':'')+'">'+(suite.includes(o.v)?suite.indexOf(o.v)+1:'')+'</span>'+h(o.label)+'</li>').join('')+'</ul>';
    }
    if(cle){
      const v=cle.value!=null?nombre(libelle(cle.value))+(q.unit?' '+q.unit:''):'';
      return (v?'<p class="cle"><b>'+h(v)+'</b></p>':'')+(criteres(cle)||(cle.keywords?'<p class="cle">Attendu : '+h(cle.keywords.map(g=>g.join(' ou ')).join(' ; '))+'</p>':v?'':'<p class="cle">Réponse à apprécier.</p>'));
    }
    if(reponse!=null&&String(reponse).trim())return '<div class="rep">'+para(reponse)+'</div>';
    if(q.type==='number')return '<p class="court">Réponse : <span></span> '+h(q.unit||'')+'</p>';
    return lignes(q.lignes||(q.type==='long'?6:2));
  }
  const nombre=v=>typeof v==='number'?fr(v):v;
  const criteres=c=>c?.criteria?.length?'<p class="cle">'+c.criteria.map(h).join('<br>')+'</p>':'';
  const CSS=`@page{size:A4;margin:16mm 15mm 18mm}*{box-sizing:border-box}body{font:11.5pt/1.45 Arial,Helvetica,sans-serif;color:#111;margin:0 auto;max-width:180mm;padding:8mm 0}
h1{font-size:17pt;margin:3mm 0 1mm;color:#14406b}h2{font-size:13.5pt;margin:7mm 0 2mm;padding-bottom:1mm;border-bottom:1.5px solid #5aa9e6;color:#14406b;break-after:avoid}h3{font-size:11.5pt;margin:4mm 0 1.5mm;break-after:avoid}h4{font-size:11.5pt;margin:0 0 1.5mm;break-after:avoid}p{margin:1.5mm 0}
table{width:100%;border-collapse:collapse;margin:2mm 0}th,td{border:1px solid #777;padding:1.6mm 2mm;text-align:left;vertical-align:top;font-size:10.5pt;overflow-wrap:anywhere}th{background:#e8f3fc;-webkit-print-color-adjust:exact;print-color-adjust:exact}thead{display:table-header-group}tr{break-inside:avoid}td.vide{height:9mm;min-width:22mm}
.entete td{height:9mm;font-size:11pt}.entete td+td{width:55mm}.entete td.note{font-weight:700}.consignes{border:1px solid #5aa9e6;border-radius:2mm;padding:2mm 4mm;margin:4mm 0}
.question{margin:4mm 0 6mm}.question:not(.longue){break-inside:avoid}.pts{float:right;font-weight:700;margin-left:4mm}.doc{margin:3mm 0 5mm}.note{font-size:10pt;color:#444}
.cases{list-style:none;padding:0;margin:2mm 0}.cases li{margin:1.5mm 0 1.5mm 8mm;text-indent:-8mm}.case{display:inline-block;width:5mm;height:5mm;border:1px solid #111;margin-right:3mm;text-align:center;text-indent:0;line-height:4.6mm;vertical-align:middle;font-size:10pt}
.lignes i{display:block;height:9mm;border-bottom:1px dotted #777}.court span{display:inline-block;width:55mm;border-bottom:1px solid #111;height:6mm}.rep{border-left:3px solid #5aa9e6;padding-left:3mm}.cle{color:#0b6b36;font-weight:700}.etiquette{display:inline-block;border:1.5px solid #0b6b36;color:#0b6b36;font-weight:700;padding:1mm 3mm}
.exo{break-before:page}.exo.premier{break-before:auto}.outils{position:sticky;top:0;background:#e8f3fc;padding:3mm 4mm;display:flex;gap:4mm;align-items:center;font-size:10.5pt;margin-bottom:4mm}.outils button{font:inherit;font-weight:700;padding:2mm 4mm;background:#1d6fb8;color:#fff;border:0;border-radius:2mm;cursor:pointer}
@media print{.outils{display:none}body{padding:0;max-width:none}}`;
  /* parties : [{titre,intro,documents,questions:[{q,points,reponse,cle,etape,consigne}]}] */
  function page({titre,sousTitre='',consignes=[],parties,corrige=false,entete=true,eleve='',classe='',date='',note=''}){
    let n=0,x='<!doctype html><html lang="fr"><head><meta charset="utf-8"><title>'+h((corrige?'Corrigé - ':'')+titre).replace(/[\\/:*?<>|]/g,' ')+'</title><style>'+CSS+'</style></head><body>';
    x+='<div class="outils"><button type="button" id="imp">Imprimer / Enregistrer en PDF</button><span>Dans « Destination », choisis « Enregistrer au format PDF ».</span></div>';
    if(corrige)x+='<p class="etiquette">CORRIGÉ · DOCUMENT PROFESSEUR</p>';
    else if(entete)x+='<table class="entete"><tbody><tr><td>Nom et prénom : '+h(eleve)+'</td><td>Classe : '+h(classe)+'</td></tr><tr><td>Date : '+h(date)+'</td><td class="note">Note : '+h(note)+' / 20</td></tr></tbody></table>';
    x+='<h1>'+h(titre)+'</h1>'+(sousTitre?'<p>'+h(sousTitre)+'</p>':'')+(consignes.length?'<div class="consignes">'+consignes.map(c=>'<p>'+h(c)+'</p>').join('')+'</div>':'');
    parties.forEach((p,i)=>{
      x+='<div class="exo'+(i&&(p.documents?.length||p.intro?.length)?'':' premier')+'">'+(p.titre?'<h2>'+h(p.titre)+'</h2>':'');
      if(!corrige){x+=(p.intro||[]).map(b=>b.html?propre(b.html):para(b.text??b)).join('');if(p.documents?.length)x+='<h2>Documents</h2>'+p.documents.map(documentHtml).join('')+'<h2>Questions</h2>';}
      let etape=null;
      for(const it of p.questions){
        if(it.etape&&it.etape!==etape){etape=it.etape;x+='<h3>'+h(etape)+'</h3>'+(corrige||!it.consigne?'':'<p>'+h(it.consigne)+'</p>');}
        n++;x+='<div class="question'+((it.q.rows||[]).length>9?' longue':'')+'">'+(it.points?'<span class="pts">'+(corrige?fr(it.points)+' pt':'… / '+fr(it.points))+'</span>':'')+'<h4>'+n+'. '+h(it.q.label)+(it.q.unit?' ('+h(it.q.unit)+')':'')+'</h4>'+(it.q.help&&!corrige?'<p class="note">'+h(it.q.help)+'</p>':'')+champ(it.q,it.reponse,corrige?it.cle||{}:null)+'</div>';
      }
      if(!corrige&&p.bilan?.length)x+='<h3>Bilan</h3>'+p.bilan.map((t,j)=>'<div class="question"><h4>'+h(t)+'</h4>'+(p.reponsesBilan?.[j]?'<div class="rep">'+para(p.reponsesBilan[j])+'</div>':lignes(3))+'</div>').join('');
      x+='</div>';
    });
    return x+'</body></html>';
  }
  function ouvrir(html,auto=true){
    const w=window.open('','_blank');if(!w)return false;
    w.document.write(html);w.document.close();w.document.getElementById('imp').onclick=()=>w.print();
    if(auto)setTimeout(()=>{try{w.print();}catch{}},400);return true;
  }
  const etapes=c=>(c.steps||[]).flatMap(s=>(s.questions||[]).map(q=>({q,etape:s.title,consigne:s.brief})));
  function exercice(c,{reponses=null,cles=null,...o}={}){
    return page({titre:c.title,sousTitre:[c.service,c.duration?c.duration+' min':''].filter(Boolean).join(' · '),corrige:Boolean(cles),...o,
      parties:[{intro:[].concat(c.intro||(c.summary?[{text:c.summary}]:[])),documents:c.documents||[],questions:etapes(c).map(e=>({...e,points:cles?.[e.q.id]?.points??e.q.points,reponse:reponses?.[e.q.id],cle:cles?.[e.q.id]})),
        bilan:c.reflection||[],reponsesBilan:(c.reflection||[]).map((_,i)=>reponses?.['bilan'+(i+1)])}]});
  }
  return {exercice,page,ouvrir,etapes,fr,h,para,CSS};
})();
window.GATLFeuille=GATLFeuille;
