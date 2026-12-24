const fs=require('node:fs'),vm=require('node:vm'),assert=require('node:assert/strict');
const path=require('node:path');
const fixture=process.env.GATL_TABLEAU_FIXTURE;
if(!fixture){console.log('SKIP : indiquer GATL_TABLEAU_FIXTURE vers le tableau professeur décompressé de recette.');process.exit(0)}
const wrapper=fs.readFileSync(process.env.GATL_WRAPPER_FILE||path.join(__dirname,'../../recette-rc8/plateforme-professeur.html'),'utf8');
const wa=wrapper.indexOf('function rc8Correctifs(html)'),wb=wrapper.indexOf('  async function enter(session)',wa);
assert.ok(wa>0&&wb>wa);const wctx={api:'https://example.supabase.co',apikey:'sb_publishable_xxxxxxxxxxxxxxxxxxxxxxx',console};
vm.runInNewContext(wrapper.slice(wa,wb)+';this.appliquer=rc8Correctifs',wctx);
const brut=fs.readFileSync(fixture,'utf8'),code=wctx.appliquer(brut);
assert.throws(()=>wctx.appliquer(brut.replace('Note sur 20, avant alertes','Valeur modifiée')),/Correctif de notation indisponible/);
const debut=code.indexOf('async function review(summary){'),fin=code.indexOf("$('open').onclick=",debut);
assert.ok(debut>0&&fin>debut);
const review=code.slice(debut,fin);
class Element{
  constructor(tag,text){this.tag=tag;this.children=[];this.value='';this.hidden=false;this.disabled=false;this.listeners={};this.textContent=text||'';this.firstChild=text!==undefined?{textContent:text}:null;this.classList={toggle(){}}}
  append(...x){this.children.push(...x)} replaceChildren(...x){this.children=[...x]} after(x){this.afterElement=x}
  querySelector(q){return q==='label'?this.children.find(x=>x.tag==='label'):null}
  addEventListener(name,fn){this.listeners[name]=fn}setAttribute(){}scrollIntoView(){}
}
function node(tag,text){return new Element(tag,text)}
async function cas({score,max,auto,portal=false}){
 const article=node('article'), appels=[], errors=[], vueMax=[];
 const copy={attempt:{answers:{},auto_max:auto},mission:{content:{steps:[],competences:[{ref:'C1.4.1',evaluated:true},'C1.6.1']},answer_key:{}},grade:max===undefined?null:{score,max,released:true,comment:''},evaluations:[],events:[]};
 const ctx={node,$:()=>article,Map,Number,Boolean,Option:function(t,v){this.value=v},portalId:()=>portal,correctAnswer:()=>'',table(){},openTool(){},notice(){},reportError:e=>errors.push(e.message),loadClass:async()=>{},rpc:async(name,args)=>{appels.push({name,args});return name==='cel_t_attempt'?copy:{}},GATLAlertes:{panneau({note,comment,max}){vueMax.push(max());return{el:node('p'),appliquer:()=>({score:note.value===''?null:Number(note.value),comment:comment.value})}}}};
 vm.runInNewContext(review+';this.start=review',ctx);
 await ctx.start({id:'fictif',owner_name:'Élève',mission_title:'Mission',status:'submitted',mission_id:portal?'PORT-EXEMPLE':'CMD150-09'});
 const form=article.children.find(x=>x.tag==='form');assert.ok(form);const labels=form.children.filter(x=>x.tag==='label');
 assert.ok(labels.some(x=>x.firstChild.textContent.startsWith('C1.4.1')));assert.ok(labels.every(x=>!x.firstChild.textContent.includes('[object Object]')));
 const grade=labels[0].children[0];if(score!==undefined&&!copy.grade)grade.value=String(score);
 await form.onsubmit({preventDefault(){}});
 return{appels,errors,vueMax,grade,labels};
}
(async()=>{
 let x=await cas({score:13.5,max:17,auto:17});assert.equal(x.appels.find(x=>x.name==='cel_t_grade').args.p_max,17);assert.equal(x.vueMax[0],17);assert.match(x.labels[0].firstChild.textContent,/17/);
 x=await cas({score:6.5,auto:8});assert.equal(x.appels.find(x=>x.name==='cel_t_grade').args.p_max,8);
 x=await cas({score:8,auto:null});assert.equal(x.grade.disabled,true);assert.ok(x.errors.includes('BAREME_VERIFICATION_REQUISE'));assert.ok(!x.appels.some(x=>x.name==='cel_t_grade'));
 x=await cas({score:6,max:8,auto:8,portal:true});assert.ok(!x.appels.some(x=>x.name==='gatl_platform_teacher_review'));assert.ok(x.errors.includes('BAREME_PORTAIL_INCOMPATIBLE'));
 x=await cas({score:13.5,max:20,auto:20,portal:true});assert.ok(x.appels.some(x=>x.name==='gatl_platform_teacher_review'));
 const a=code.indexOf('const GATLAlertes='),b=code.indexOf('\n})();',a)+6;assert.ok(a>0&&b>a);const c={localStorage:{getItem:()=>JSON.stringify({actif:true})},document:{createElement:t=>node(t)},window:{}};vm.runInNewContext(code.slice(a,b)+';this.alertes=GATLAlertes',c);const events=[{kind:'paste_blocked',at:'2026-12-01T10:00:00Z'},{kind:'bulk_insert',at:'2026-12-01T10:02:00Z'}],r=c.alertes.calculer(events);assert.equal(r.total,2);assert.equal(r.retrait,0);assert.equal(c.alertes.bareme().actif,false);
 const note=node('input');note.value='13.5';const commentaire=node('textarea');commentaire.value='';let panneau=c.alertes.panneau({events,grade:null,note,comment:commentaire,max:()=>17});assert.equal(panneau.appliquer().score,13.5);assert.equal(panneau.appliquer().comment,'');
 const ancienne=node('input');ancienne.value='12';const comAncien=node('textarea');comAncien.value='Ancien commentaire\n— Alertes : 2 point(s) retiré(s), note avant alertes 14/17.';panneau=c.alertes.panneau({events,grade:{score:12,comment:comAncien.value},note:ancienne,comment:comAncien,max:()=>17});assert.equal(panneau.appliquer().score,12);assert.match(panneau.appliquer().comment,/note avant alertes 14\/17/);
 console.log('OK : notes /17 et /8, barème inconnu, parcours PORT- non compatible, compétences texte/objets, signalements sans retrait automatique.');
})().catch(e=>{console.error(e);process.exitCode=1});
