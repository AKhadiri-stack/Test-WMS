'use strict';
/* RC7.8 · Petits graphiques SVG (barres, courbe, seuil) pour les documents des exercices, à l'écran et en PDF.
   Spécification : {type:'bar'|'line', titre, unite, labels:[], series:[{nom, valeurs:[], couleur?}], seuil:{valeur, libelle}} */
window.GATLGraphique=(()=>{
  const e=s=>String(s??'').replace(/[&<>"]/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;'}[c]));
  const nb=v=>Number.isFinite(Number(v))?Number(v):0;
  const fr=v=>String(Math.round(v*100)/100).replace('.',',');
  const COUL=['#1a73c4','#ff8a2b','#2e9e6b','#7d93a6'];
  /* RC7.9 · barres horizontales : une ligne par élève ou par activité, hauteur adaptée au nombre de lignes */
  function hbar(g){
    const n=g.labels.length,W=nb(g.largeur)||600,ml=Math.min(Math.round(W*.42),12+7*Math.max(...g.labels.map(l=>String(l).length))),mr=46,mt=(g.titre?34:12)+(g.seuil?14:0),rh=24,H=mt+n*rh+28;
    const v=(g.series[0].valeurs||[]).map(nb),max=g.max!=null?nb(g.max):Math.max(...v,1),w=W-ml-mr,x=a=>ml+a/max*w;
    const couleur=g.couleurs||null;
    let s=`<svg viewBox="0 0 ${W} ${H}" role="img" aria-label="${e(g.titre||'Graphique')}" font-family="Arial,Helvetica,sans-serif" style="width:100%;max-width:${W}px;height:auto;display:block;margin:.4rem auto;background:#fff">`;
    if(g.titre)s+=`<text x="${W/2}" y="20" text-anchor="middle" font-size="14" font-weight="700" fill="#16304a">${e(g.titre)}</text>`;
    for(let k=0;k<=4;k++){const t=max*k/4,X=x(t);s+=`<path d="M${X.toFixed(1)} ${mt-4}V${mt+n*rh}" stroke="#e3ecf5"/><text x="${X.toFixed(1)}" y="${mt+n*rh+16}" text-anchor="middle" font-size="11" fill="#4c6479">${fr(t)}</text>`;}
    g.labels.forEach((l,i)=>{const y=mt+i*rh,val=v[i],c=(couleur&&couleur[i])||(g.seuil&&val<nb(g.seuil.valeur)?'#ff8a2b':'#1a73c4');
      s+=`<text x="${ml-8}" y="${y+16}" text-anchor="end" font-size="12" fill="#16304a">${e(l)}</text>`;
      if(val!=null&&Number.isFinite(val))s+=`<rect x="${ml}" y="${y+4}" width="${Math.max(2,x(val)-ml).toFixed(1)}" height="${rh-8}" rx="4" fill="${c}"/><text x="${(x(val)+5).toFixed(1)}" y="${y+16}" font-size="11" font-weight="700" fill="#16304a">${e(g.format?g.format(val):fr(val))}</text>`;});
    if(g.seuil){const X=x(nb(g.seuil.valeur));s+=`<path d="M${X.toFixed(1)} ${mt-6}V${mt+n*rh}" stroke="#c0392b" stroke-width="2" stroke-dasharray="6 4"/><text x="${(X+4).toFixed(1)}" y="${mt-8}" font-size="11" font-weight="700" fill="#c0392b">${e(g.seuil.libelle||'')}</text>`;}
    return s+'</svg>';
  }
  function svg(g){
    if(g&&g.type==='hbar'&&Array.isArray(g.labels)&&g.series?.length)return hbar(g);
    if(!g||!Array.isArray(g.labels)||!Array.isArray(g.series)||!g.series.length)return '';
    const W=nb(g.largeur)||600,H=nb(g.hauteur)||260,ml=52,mr=16,mt=g.titre?34:16,mb=g.series.length>1?62:44,w=W-ml-mr,h=H-mt-mb;
    const vals=g.series.flatMap(s=>(s.valeurs||[]).map(nb)).concat(g.seuil?[nb(g.seuil.valeur)]:[]);
    let max=Math.max(...vals,0),min=Math.min(...vals,0);if(g.min!=null)min=nb(g.min);if(g.max!=null)max=nb(g.max);
    if(max===min)max=min+1;
    const pas=(()=>{const r=(max-min)/5,p=10**Math.floor(Math.log10(r)),m=r/p;return (m<=1?1:m<=2?2:m<=5?5:10)*p;})();
    max=Math.ceil(max/pas)*pas;min=Math.floor(min/pas)*pas;
    const y=v=>mt+h-(nb(v)-min)/(max-min)*h,n=g.labels.length,cw=w/n;
    let s=`<svg viewBox="0 0 ${W} ${H}" role="img" aria-label="${e(g.titre||'Graphique')}" font-family="Arial,Helvetica,sans-serif" style="width:100%;max-width:600px;height:auto;display:block;margin:.4rem auto;background:#fff">`;
    if(g.titre)s+=`<text x="${W/2}" y="20" text-anchor="middle" font-size="14" font-weight="700" fill="#16304a">${e(g.titre)}</text>`;
    for(let v=min;v<=max+1e-9;v+=pas)s+=`<path d="M${ml} ${y(v).toFixed(1)}H${W-mr}" stroke="#e3ecf5"/><text x="${ml-6}" y="${(y(v)+4).toFixed(1)}" text-anchor="end" font-size="11" fill="#4c6479">${fr(v)}</text>`;
    if(g.unite)s+=`<text x="12" y="${mt+h/2}" font-size="11" fill="#4c6479" transform="rotate(-90 12 ${mt+h/2})" text-anchor="middle">${e(g.unite)}</text>`;
    g.labels.forEach((l,i)=>{s+=`<text x="${(ml+cw*i+cw/2).toFixed(1)}" y="${mt+h+16}" text-anchor="middle" font-size="11" fill="#16304a">${e(l)}</text>`;});
    const k=g.series.length;
    g.series.forEach((se,j)=>{const c=se.couleur&&/^#[0-9a-f]{3,6}$/i.test(se.couleur)?se.couleur:COUL[j%4];const v=(se.valeurs||[]).map(nb);
      if(g.type==='line'){s+=`<polyline fill="none" stroke="${c}" stroke-width="3" points="${v.map((x,i)=>(ml+cw*i+cw/2).toFixed(1)+','+y(x).toFixed(1)).join(' ')}"/>`;
        v.forEach((x,i)=>{s+=`<circle cx="${(ml+cw*i+cw/2).toFixed(1)}" cy="${y(x).toFixed(1)}" r="4.5" fill="#fff" stroke="${c}" stroke-width="3"/><text x="${(ml+cw*i+cw/2).toFixed(1)}" y="${(y(x)-9).toFixed(1)}" text-anchor="middle" font-size="11" font-weight="700" fill="${c}">${fr(x)}</text>`;});}
      else{const bw=Math.min(46,cw*.7/k);v.forEach((x,i)=>{const bx=ml+cw*i+cw/2-bw*k/2+bw*j,top=Math.min(y(x),y(0)),bh=Math.abs(y(x)-y(0));s+=`<rect x="${bx.toFixed(1)}" y="${top.toFixed(1)}" width="${(bw-3).toFixed(1)}" height="${bh.toFixed(1)}" rx="3" fill="${c}"/><text x="${(bx+bw/2-1.5).toFixed(1)}" y="${(top-4).toFixed(1)}" text-anchor="middle" font-size="11" font-weight="700" fill="#16304a">${fr(x)}</text>`;});}
    });
    if(g.seuil)s+=`<path d="M${ml} ${y(g.seuil.valeur).toFixed(1)}H${W-mr}" stroke="#c0392b" stroke-width="2" stroke-dasharray="7 5"/><text x="${ml+6}" y="${(y(g.seuil.valeur)-5).toFixed(1)}" text-anchor="start" font-size="11" font-weight="700" fill="#c0392b">${e(g.seuil.libelle||'Seuil')}</text>`;
    s+=`<path d="M${ml} ${y(0).toFixed(1)}H${W-mr}" stroke="#16304a" stroke-width="1.5"/>`;
    if(k>1)g.series.forEach((se,j)=>{const lx=ml+j*170;s+=`<rect x="${lx}" y="${H-20}" width="12" height="12" rx="2" fill="${se.couleur||COUL[j%4]}"/><text x="${lx+18}" y="${H-10}" font-size="12" fill="#16304a">${e(se.nom)}</text>`;});
    return s+'</svg>';
  }
  return {svg};
})();
