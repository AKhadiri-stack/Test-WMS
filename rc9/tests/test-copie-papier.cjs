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
console.log('Copie papier : doublons, pénalités et réponse numérique : OK.');
