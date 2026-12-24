const fs = require('fs');
const vm = require('vm');
const assert = require('assert');
const path = require('path');
const base = __dirname;
const root = process.env.GATL_SOURCE_ROOT || path.join(base, '../..');
const src = fs.readFileSync(path.join(root, 'recette-rc8/cpro-v4.js'), 'utf8');
const context = {window: {CPRO_NO_AUTO: true}, document: {currentScript:null, querySelector:()=>null, readyState:'complete'}, location:{href:'https://example.test/'}, URL};
vm.runInNewContext(src, context);
const cpro = context.window.CPRO;
for (const [points, attendu] of [[0,1],[34.99,1],[35,2],[59.99,2],[60,3],[84.99,3],[85,4],[100,4]]) {
  assert.equal(cpro.niveauDepuisPct(points), attendu, `${points} %`);
}
assert.equal(cpro.niveauDepuisPct(null), 0);
for (let level = 1; level <= 4; level++) {
  assert.equal(cpro.niveauDepuisPct(cpro.pctDepuisNiveau(level)), level,
    `le niveau saisi ${level} reste dans sa propre tranche`);
}
for (const file of ['cpro-bilan.js', 'copies-papier.js']) {
  const text = fs.readFileSync(path.join(root,'recette-rc8/pedagogie',file),'utf8');
  const match = text.match(/p >= 85 \? 4 : p >= 60 \? 3 : p >= 35 \? 2 : 1/);
  assert(match, `repli absent de ${file}`);
  const fallback = new Function('p', `return ${match[0]};`);
  for (const [pct, level] of [[34.99,1],[35,2],[59.99,2],[60,3],[84.99,3],[85,4]]) {
    assert.equal(fallback(pct), level, `${file} à ${pct} %`);
  }
}
if (process.env.GATL_TABLEAU_FIXTURE) {
  const wrapper = fs.readFileSync(path.join(root,'recette-rc8/plateforme-professeur.html'),'utf8');
  const start = wrapper.indexOf('function rc8Correctifs(html)');
  const end = wrapper.indexOf('  async function enter(session)',start);
  assert(start >= 0 && end > start);
  const wc = {api:'https://example.test',apikey:'fixture',console};
  vm.runInNewContext(wrapper.slice(start,end)+';this.apply=rc8Correctifs',wc);
  const bundle = wc.apply(fs.readFileSync(process.env.GATL_TABLEAU_FIXTURE,'utf8'));
  const levels = bundle.indexOf('  var NIVEAUX = [');
  const begin = bundle.lastIndexOf('(function () {',levels);
  const finish = bundle.indexOf('})();',bundle.indexOf('  window.CPRO =',levels));
  assert(begin >= 0 && finish > begin);
  const ctx = {window:{CPRO_NO_AUTO:true},document:{currentScript:null,querySelector:()=>null,readyState:'complete'},location:{href:'https://example.test/'},URL};
  vm.runInNewContext(bundle.slice(begin,finish+5),ctx);
  for (const [pct,level] of [[34.99,1],[35,2],[59.99,2],[60,3],[84.99,3],[85,4]]) {
    assert.equal(ctx.window.CPRO.niveauDepuisPct(pct),level,`tableau chargé : ${pct}`);
  }
  const expression = bundle.match(/const lv=p\?CPRO\.niv\(p\.niveau\):sg\?CPRO\.niv\(sg\.lv\):null/);
  assert(expression,'priorité du positionnement validé introuvable');
  const selected = new Function('p','sg','CPRO', expression[0]+';return lv;');
  assert.equal(selected({niveau:2},{lv:3},ctx.window.CPRO).n,2);
  assert.equal(selected(null,{lv:3},ctx.window.CPRO).n,3);
  console.log('Tableau chargé et priorité du niveau validé : OK.');
} else console.log('Tableau chargé : non testé (GATL_TABLEAU_FIXTURE absent).');
console.log('Seuils, cas limites et représentations des quatre niveaux : OK.');
