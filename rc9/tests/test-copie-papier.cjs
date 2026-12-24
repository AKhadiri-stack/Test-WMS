const fs = require('fs');
const vm = require('vm');
const path = require('path');
const assert = require('assert/strict');
const root = process.env.GATL_SOURCE_ROOT || path.join(__dirname, '../..');
const source = fs.readFileSync(path.join(root, 'recette-rc8/pedagogie/copies-papier.js'), 'utf8');
const ctx = { window: {}, document: { currentScript: null, getElementById: () => ({}) }, location: {href:'https://example.test/'}, URL };
vm.runInNewContext(source, ctx);
const evaluer = ctx.window.GATLCopiesPapier.proposer;
const question = { type:'multi', points:2, values:['a','b'] };
for (const [saisie, attendu] of [['a',1],['a,a',1],['a a a',1],['a,b',2],['a,b,c',1.5],['a,c,d',0],['c',0]]) {
  assert.equal(evaluer(question, saisie).v, attendu, saisie);
}
assert.equal(evaluer(question, ''), null);
assert.equal(evaluer({type:'number',points:2,value:100},'100').v,2);
const start = source.indexOf('const maj = () => {');
const end = source.indexOf('      for (const [id, k] of items)', start);
assert(start >= 0 && end > start);
const scores = {
  lignes: [
    {points:{value:'0'},max:0,c:'C1.4.1',vu:true},
    {points:{value:'1'},max:2,c:'C1.6.1',vu:true},
    {points:{value:'0'},max:2,c:'C3.3.1',vu:false},
  ],
  total:{},comp:{children:[],replaceChildren(){this.children=[]},append(x){this.children.push(x)}},
  validations:new Map(),signature:(a,b,n)=>`${a}/${b}/${n}`,
  document:{createTextNode:text=>({text})},fr:String,C:()=>({}),niveau:()=>2,NOMS:['','1','2','3','4'],
  el:()=>({children:[],append(...x){this.children.push(...x)}})
};
vm.runInNewContext(source.slice(start,end)+';this.calculer=maj;',scores);
let resultat = scores.calculer();
assert.equal(resultat.p,1);
assert.equal(resultat.m,4);
assert.deepEqual(Object.keys(resultat.parC), ['C1.6.1'], 'zéro point et question non corrigée ne créent pas de preuve');
assert.deepEqual(Array.from(resultat.parC['C1.6.1']), [1,2]);
let checkbox = scores.comp.children[0].children[0];
assert.equal(checkbox.checked, false, 'aucune validation par défaut');
checkbox.checked = true; checkbox.onchange();
assert.equal(scores.validations.get('C1.6.1'),'1/2/2');
scores.calculer(); checkbox = scores.comp.children[0].children[0];
assert.equal(checkbox.checked, true, 'validation conservée si les points sont inchangés');
scores.lignes[1].points.value='2'; scores.calculer();
assert.equal(scores.comp.children[0].children[0].checked, false, 'validation annulée après modification des points');
assert.equal(scores.validations.has('C1.6.1'), false);
assert(source.includes('validations.get(c) === signature(a, b, n)'), 'seuls les niveaux explicitement validés sont transmis');

class Element {
  constructor(tag, text = '') { this.tag = tag; this.textContent = text; this.children = []; this.options = []; this.value = ''; this.dataset = {}; this.classList = { add(){} }; }
  append(...items) { for (const x of items) { this.children.push(x); if (this.tag === 'select' && x instanceof Opt) { this.options.push(x); if (this.options.length === 1) this.value = x.value; } } }
  replaceChildren(...items) { this.children=[]; this.options=[]; this.value=''; this.append(...items); }
  get lastChild() { return this.children.at(-1); }
  get selectedOptions() { return this.options.filter(x=>x.value===this.value); }
}
class Opt { constructor(text,value) { this.text=text; this.value=value; } }
const documentFake = {currentScript:null,getElementById:()=>({}),createElement:t=>new Element(t),createTextNode:t=>({textContent:t})};
const simulation = {window:{},document:documentFake,location:{href:'https://example.test/'},URL,Option:Opt,alert:()=>{throw Error('alerte inattendue')},confirm:()=>true};
vm.runInNewContext(source,simulation);
const appels=[];
async function rpc(name) {
  const args=arguments[1];
  if(name==='cel_t_classes') return [{id:'classe-fictive',code:'F',label:'Fictive'}];
  if(name==='cel_catalog') return [{id:'TEST-01',version:1,title:'Mission fictive'}];
  if(name==='gatl_t_cpro_preuves') return {eleves:[{id:'eleve-fictif',nom:'Fictif',identifiant:'TEST'}]};
  if(name==='cel_t_get_mission') return {id:'TEST-01',title:'Mission fictive',content:{steps:[{title:'Étape',questions:[{id:'q1',label:'Question'}]}]},answer_key:{q1:{type:'choice',value:'a',points:2,competence:'C1.6.1'}}};
  if(name==='gatl_t_grade_set') { appels.push(args); return {}; }
  throw Error('Appel inattendu : '+name);
}
function nodes(node) { return [node,...(node.children||[]).flatMap(nodes)]; }
(async()=>{
  const panel = new Element('section');
  await simulation.window.GATLCopiesPapier.ouvrir(panel,rpc);
  let ligne = simulation.window.__cpLignes[0];
  ligne.points.value='1'; ligne.points.oninput();
  let save = nodes(panel).find(n=>n.tag==='button' && n.textContent.includes('niveaux validés'));
  assert(save,'bouton de notation introuvable');
  assert.equal(save.disabled,true,'écriture bloquée tant que la version de copie n’est pas sécurisée');
  await save.onclick();
  assert.equal(appels.length,0,'aucune note ne doit être transmise, même par appel direct du gestionnaire');

  // Exercice du futur chemin, exclusivement dans le harnais et avec un serveur simulé.
  const future = {...simulation,window:{}};
  const enabled = source.replace('const ENREGISTREMENT_PAPIER_BLOQUE = true;', 'const ENREGISTREMENT_PAPIER_BLOQUE = false;');
  assert.notEqual(enabled,source,'garde-fou absent');
  vm.runInNewContext(enabled,future);
  const panelFuture = new Element('section');
  await future.window.GATLCopiesPapier.ouvrir(panelFuture,rpc);
  ligne = future.window.__cpLignes[0]; ligne.points.value='1'; ligne.points.oninput();
  save = nodes(panelFuture).find(n=>n.tag==='button' && n.textContent.includes('niveaux validés'));
  await save.onclick();
  assert.deepEqual(Object.keys(appels[0].p_competences),[], 'une proposition non cochée ne doit pas être enregistrée comme niveau professeur');
  let choice=nodes(panelFuture).find(n=>n.tag==='label' && n.className==='cp-pap-c').children[0];
  choice.checked=true; choice.onchange();
  await save.onclick();
  assert.equal(appels[1].p_competences['C1.6.1'],2);
  ligne.points.value='2'; ligne.points.oninput();
  await save.onclick();
  assert.deepEqual(Object.keys(appels[2].p_competences),[], 'une modification de points annule la validation précédente');
  console.log('Copie papier : doublons, zéro point et validation explicite des niveaux : OK (RPC simulées).');
})().catch(err=>{console.error(err);process.exitCode=1;});
