'use strict';
/** Guard physical Rail 1 inventory and distinguish functional links from pin-level wires. */
const assert=require('node:assert/strict');
const fs=require('node:fs');
const path=require('node:path');
const {spawnSync}=require('node:child_process');
const root=path.join(__dirname,'..');
const p=require('../projects/cnc-6040.json');
const a=p.rail1AsBuilt;
assert.equal(a.revision,1);
const c=new Map(p.components.map(x=>[x.id,x]));
assert.equal(c.size,p.components.length,'component IDs unique');
for(const [side,count,ends] of [['left',3,6],['right',5,6]]){
 const bank=a.banks.find(b=>b.id==='TBAC-'+(side==='left'?'L':'R'));
 assert(bank,'bank exists');
 assert.equal(bank.blockIds.length,count,'physical terminal block count');
 assert.equal(bank.occupiedWireEnds,ends,'owner-confirmed wire ends');
 assert.equal(a.labels.filter(l=>l.side===side).length,6,'six label inventory entries');
 for(const id of bank.blockIds){
  const terminal=c.get(id);
  assert(terminal,'missing '+id);
  assert.equal(terminal.terminalLevels.length,2);
  assert.deepEqual(terminal.terminalLevels.map(t=>t.role),['L','N']);
  assert.equal(terminal.pins.length,4);
  assert.deepEqual(terminal.pins,c.get('TB01').pins);
  assert.equal(terminal.w,c.get('TB01').w);
  assert.equal(terminal.h,c.get('TB01').h);
 }
}
assert.equal(a.labels.length,12);
assert(a.labels.every(l=>l.physicalTerminalId===null),'do not invent wire-to-slot mappings');
assert(a.links.some(l=>l.from==='TBAC-L'&&l.to==='PSU-02'));
assert(a.links.some(l=>l.from==='K1'&&l.to==='TBAC-R'));
assert(a.links.some(l=>l.from==='TBAC-R'&&l.to==='QF1'));
assert(a.links.some(l=>l.from==='TBAC-R'&&l.to==='QF2/QF3'));
for(const w of p.connections){
 for(const ep of [w.from,w.to])assert(c.get(ep.component)?.pins.some(pin=>pin.id===ep.pin),'dangling '+w.id);
 assert(!/^R1-AC-/.test(w.id),'no fabricated physical AC wire endpoints');
}
const html=fs.readFileSync(path.join(root,'index.html'),'utf8');
const embedded=JSON.parse(html.match(/<script id="seed" type="application\/json">([\s\S]*?)<\/script>/)[1]);
assert.deepEqual(embedded.rail1AsBuilt,a,'portable HTML seed current');
const expected=fs.readFileSync(path.join(root,'docs/rail1-functional.svg'),'utf8');
const proc=spawnSync(process.execPath,[path.join(root,'scripts/render-rail1.cjs')],{encoding:'utf8'});
assert.equal(proc.status,0,proc.stderr);
assert.equal(fs.readFileSync(path.join(root,'docs/rail1-functional.svg'),'utf8'),expected,'SVG generation reproducible');
console.log('Rail 1 groups, twelve labels, functional paths, embedded seed and SVG generator passed');
