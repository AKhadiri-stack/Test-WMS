/* GATL — Visionneuse documentaire flottante, version pilote. Aucune modification des copies. */
(()=>{'use strict';
if(window.GATLViewer)return;
const css=document.createElement('style');css.textContent=`
#gatl-doc-launch{position:fixed;right:16px;bottom:18px;z-index:9000;background:#112841;color:#fff;border:2px solid #f4a44e;border-radius:14px;padding:12px 17px;font:700 14px system-ui;box-shadow:0 6px 22px #0004;cursor:pointer}
#gatl-doc-window{position:fixed;left:8vw;top:10vh;width:min(760px,84vw);height:min(640px,76vh);z-index:9001;background:white;border:2px solid #24415e;border-radius:14px;box-shadow:0 16px 55px #0006;display:flex;flex-direction:column;overflow:hidden;font:14px system-ui}
#gatl-doc-window[hidden],#gatl-doc-launch[hidden]{display:none!important}
#gatl-doc-head{display:flex;gap:6px;align-items:center;background:#112841;color:white;padding:9px;cursor:move;touch-action:none}
#gatl-doc-head strong{flex:1;overflow:hidden;white-space:nowrap;text-overflow:ellipsis}
#gatl-doc-head button,#gatl-doc-controls button{border:1px solid #becbd7;border-radius:8px;padding:7px 10px;cursor:pointer;background:white;color:#112841}
#gatl-doc-controls{display:flex;gap:6px;align-items:center;padding:8px;background:#edf3f7;flex-wrap:wrap}
#gatl-doc-controls select{flex:1;min-width:120px;padding:7px;max-width:100%}
#gatl-doc-body{flex:1;min-height:0;overflow:auto;background:#e6edf2}
#gatl-doc-body iframe{width:100%;height:100%;border:0;background:white}
#gatl-doc-body img{display:block;max-width:none;margin:12px auto}
#gatl-doc-resize{position:absolute;bottom:0;right:0;width:20px;height:20px;cursor:nwse-resize;background:linear-gradient(135deg,transparent 50%,#f4a44e 51%)}
#gatl-doc-window.gatl-max{inset:0!important;width:100vw!important;height:100dvh!important;border-radius:0}
@media(max-width:650px){#gatl-doc-window{left:3vw;top:8vh;width:94vw;height:78dvh}#gatl-doc-head button{padding:6px}}
`;document.head.append(css);
const launch=document.createElement('button');launch.id='gatl-doc-launch';launch.type='button';launch.textContent='📂 Documents';launch.hidden=true;
const box=document.createElement('section');box.id='gatl-doc-window';box.hidden=true;box.setAttribute('role','dialog');box.setAttribute('aria-label','Documents de travail');box.innerHTML='<div id="gatl-doc-head"><strong>📂 Documents de travail</strong><button type="button" data-action="min" title="Réduire">—</button><button type="button" data-action="max" title="Agrandir">⛶</button><button type="button" data-action="full" title="Plein écran">⛶ Plein écran</button><button type="button" data-action="close" title="Fermer">✕</button></div><div id="gatl-doc-controls"><select aria-label="Choisir un document"></select><button type="button" data-action="minus">−</button><button type="button" data-action="plus">+</button><button type="button" data-action="tab">↗ Nouvel onglet</button></div><div id="gatl-doc-body"></div><div id="gatl-doc-resize"></div>';
document.body.append(launch,box);
const head=box.querySelector('#gatl-doc-head'),sel=box.querySelector('select'),body=box.querySelector('#gatl-doc-body');
let docs=[],current=null,zoom=1,drag=null;
const safeUrl=url=>{try{const u=new URL(url,location.href);return ['http:','https:','blob:'].includes(u.protocol)?u.href:null}catch{return null}};
function add(url,label){url=safeUrl(url);if(!url||docs.some(d=>d.url===url))return;docs.push({url,label:label||'Document '+(docs.length+1)});const o=document.createElement('option');o.value=url;o.textContent=label||'Document '+docs.length;sel.append(o);launch.hidden=false}
function discover(root=document){root.querySelectorAll('a[href],iframe[src],embed[src],object[data]').forEach(el=>{if(el.closest('#gatl-doc-window'))return;const raw=el.getAttribute('href')||el.getAttribute('src')||el.getAttribute('data');if(!raw||raw.startsWith('#'))return;const url=safeUrl(raw);if(!url)return;const typ=/\.(pdf|png|jpe?g|webp|gif)(?:[?#]|$)/i.test(url)||el.matches('iframe,embed,object')||/document|annexe|bon de |fiche de |pièce jointe|support|pdf/i.test((el.textContent||'')+' '+(el.getAttribute('title')||''));if(typ)add(url,(el.textContent||el.getAttribute('title')||'Document').trim().slice(0,90))})}
function render(url){const d=docs.find(d=>d.url===url);if(!d)return;current=d;sel.value=url;zoom=1;body.replaceChildren();if(/\.(png|jpe?g|webp|gif)(?:[?#]|$)/i.test(url)){const im=document.createElement('img');im.alt=d.label;im.src=url;im.style.width='100%';body.append(im)}else{const frame=document.createElement('iframe');frame.title=d.label;frame.src=url;frame.setAttribute('referrerpolicy','strict-origin-when-cross-origin');body.append(frame)}}
function open(url){discover();if(!docs.length)return;box.hidden=false;launch.hidden=true;render(url||current?.url||docs[0].url)}
function close(){box.hidden=true;launch.hidden=!docs.length;if(document.fullscreenElement===box)document.exitFullscreen().catch(()=>{})}
launch.addEventListener('click',()=>open());sel.addEventListener('change',()=>render(sel.value));
box.addEventListener('click',async e=>{const btn=e.target.closest('button[data-action]');if(!btn)return;const a=btn.dataset.action;
if(a==='close'||a==='min'){close();return}
if(a==='max'){box.classList.toggle('gatl-max');return}
if(a==='full'){try{if(document.fullscreenElement===box)await document.exitFullscreen();else if(box.requestFullscreen)await box.requestFullscreen();else box.classList.add('gatl-max')}catch{box.classList.add('gatl-max')}return}
if(a==='tab'&&current){window.open(current.url,'_blank','noopener,noreferrer');return}
if((a==='plus'||a==='minus')&&current){zoom=Math.max(.5,Math.min(3,zoom+(a==='plus'?.2:-.2)));const im=body.querySelector('img');if(im)im.style.width=(zoom*100)+'%';else{const frame=body.querySelector('iframe');if(frame){frame.style.width=(zoom*100)+'%';frame.style.height=(zoom*100)+'%'}}}});
head.addEventListener('pointerdown',e=>{if(e.target.closest('button')||box.classList.contains('gatl-max')||document.fullscreenElement===box)return;drag={type:'move',x:e.clientX,y:e.clientY,left:box.offsetLeft,top:box.offsetTop};head.setPointerCapture(e.pointerId)});
box.querySelector('#gatl-doc-resize').addEventListener('pointerdown',e=>{if(box.classList.contains('gatl-max'))return;drag={type:'size',x:e.clientX,y:e.clientY,w:box.offsetWidth,h:box.offsetHeight};e.target.setPointerCapture(e.pointerId)});
box.addEventListener('pointermove',e=>{if(!drag)return;if(drag.type==='move'){box.style.left=Math.max(0,Math.min(innerWidth-100,drag.left+e.clientX-drag.x))+'px';box.style.top=Math.max(0,Math.min(innerHeight-50,drag.top+e.clientY-drag.y))+'px'}else{box.style.width=Math.max(320,Math.min(innerWidth,drag.w+e.clientX-drag.x))+'px';box.style.height=Math.max(220,Math.min(innerHeight,drag.h+e.clientY-drag.y))+'px'}});
for(const event of ['pointerup','pointercancel'])box.addEventListener(event,()=>drag=null);
document.addEventListener('keydown',e=>{if(e.key==='Escape'&&!box.hidden&&document.fullscreenElement!==box)close()});
window.GATLViewer={add,open,discover};
discover();new MutationObserver(()=>{clearTimeout(window.__gatlDocTimer);window.__gatlDocTimer=setTimeout(()=>discover(),350)}).observe(document.body,{childList:true,subtree:true});
})();