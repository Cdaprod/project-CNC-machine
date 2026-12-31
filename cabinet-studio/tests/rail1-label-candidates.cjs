'use strict';
/** Rail 1 provisional label schedule is reproducible and excluded from physical manufacturing. */
const assert=require('node:assert/strict'),fs=require('node:fs'),path=require('node:path');
const {spawnSync}=require('node:child_process'),root=path.resolve(__dirname,'..');
const p=require('../projects/cnc-6040.json');
assert.equal(p.rail1AsBuilt.labels.length,12);
for(const l of p.rail1AsBuilt.labels){
 assert(l.candidateText.length<=6,'short label text: '+l.id);
 assert.equal(l.physicalTerminalId,null,'physical label position must not be invented');
 assert.equal(l.candidateStatus.startsWith('unapproved'),true,'not approved for printing');
}
const before=fs.readFileSync(path.join(root,'manufacturing/rail1-ac-label-candidates.csv'),'utf8');
const result=spawnSync(process.execPath,[path.join(root,'scripts/rail1-label-candidates.cjs')],{encoding:'utf8'});
assert.equal(result.status,0,result.stderr);
assert.equal(fs.readFileSync(path.join(root,'manufacturing/rail1-ac-label-candidates.csv'),'utf8'),before,'candidate CSV deterministic');
assert.equal(before.trim().split('\n').length,13,'header plus 12 candidates');
for(const name of ['index.template.html','index.html']){
 const html=fs.readFileSync(path.join(root,name),'utf8');
 assert(html.includes('id="expRail1Labels"'),'separate candidate CSV export missing in '+name);
 assert(html.includes("rail1-ac-label-candidates.csv"),'candidate handler missing in '+name);
}
console.log('Rail 1 unapproved short-label schedule and separate CSV export passed');
