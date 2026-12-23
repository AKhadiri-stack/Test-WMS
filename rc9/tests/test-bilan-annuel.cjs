const fs=require('fs'),vm=require('vm'),assert=require('assert/strict');
const ctx={window:{},Intl,Date}; vm.runInNewContext(fs.readFileSync(require('node:path').join(__dirname, '../../recette-rc8/pedagogie/bilan-annuel.js'),'utf8'),ctx);
const base={plan:{A:{S1:['2026-09-01','2026-09-30'],S2:['2027-01-01','2027-02-01']},B:{S1:['2026-10-01','2026-10-31']}},sequences:[{id:'S1',titre:'Réception',d:'TP'},{id:'S2',titre:'Stock',d:'TP'}],semaines:{A:{TP:{1:'S1',2:'S1',18:'S2'}},B:{TP:{1:'S1'}}},memos:[{seq:'S1',codes:['C1.4.1','C1.4.1']}]};
const saisies={'S1|a|b|A|g1|TP':{statut:'realisee'},'S2|a|b|A|g2|TP':{statut:'partielle'},'S1|a|b|B|g1|TP':{statut:'reportee'},'S2|a|b|A|g1|TP':{statut:'prevue'}};
const r=ctx.window.GATLAnnual.build(base,saisies,[{seq:'S1',entrepot:'Réception',magasin:'Quai'}],'2026-09-15');
assert.equal(r.length,3); const a=r.find(x=>x.classe==='A'&&x.id==='S1');assert.equal(a.realisee,1);assert.equal(a.partielle,1);assert.equal(a.calendrier,'Période en cours');assert.equal(a.codes.length,1);assert.equal(a.modules.entrepot,'Réception');
assert.equal(r.find(x=>x.classe==='A'&&x.id==='S2').calendrier,'À venir');assert.equal(r.find(x=>x.classe==='B').reportee,1);assert.equal(r.find(x=>x.id==='S2').modules,null);
assert.equal(ctx.window.GATLAnnual.build({plan:{}},{},[]).length,0);console.log('OK : classes, disciplines, statuts, périodes, compétences et modules.');
