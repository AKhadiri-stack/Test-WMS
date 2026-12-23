const vm = require('node:vm');
const fs = require('node:fs');
const assert = require('node:assert/strict');
const pending = [];
const calls = [];
const sel = { value: 'A', innerHTML: '', onchange: null };
const liste = { innerHTML: '', querySelectorAll: () => [], querySelector: () => null };
const section = { innerHTML: '', querySelector: (q) => q === '#gc-classe' ? sel : liste };
const document = {
  getElementById: () => null,
  createElement: () => ({}),
  head: { append() {} }
};
const sandbox = { document, window: {}, confirm: () => true, alert: () => {}, console };
vm.runInNewContext(fs.readFileSync(require('node:path').join(__dirname, '../../recette-rc8/pedagogie/corrections.js'), 'utf8'), sandbox);
const rpc = (name, args) => {
  calls.push([name, args]);
  if (name === 'cel_t_classes') return Promise.resolve([{id: 'A', label:'Classe A'}, {id:'B', label:'Classe B'}]);
  return new Promise((resolve) => pending.push({ args, resolve }));
};
(async () => {
  const start = sandbox.window.GATLCorrections.ouvrir(section, rpc);
  await new Promise(setImmediate);
  assert.equal(pending[0].args.p_class, 'A');
  sel.value = 'B';
  const switchClass = sel.onchange();
  assert.equal(pending[1].args.p_class, 'B');
  pending[1].resolve([{mission:'MISSION-B', titre:'Classe B', mode:'ferme', remises:0}]);
  await switchClass;
  assert.match(liste.innerHTML, /MISSION-B/);
  pending[0].resolve([{mission:'MISSION-A', titre:'Classe A', mode:'ferme', remises:0}]);
  await start;
  assert.match(liste.innerHTML, /MISSION-B/);
  assert.doesNotMatch(liste.innerHTML, /MISSION-A/);
  console.log('OK : une réponse tardive de classe A ne remplace pas la liste de classe B.');
})().catch(err => { console.error(err); process.exitCode = 1; });
