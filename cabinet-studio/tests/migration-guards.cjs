'use strict';
const test=require('node:test'),assert=require('node:assert/strict'),fs=require('node:fs'),vm=require('node:vm');
const seed=require('../projects/cnc-6040.json'),source=fs.readFileSync(require.resolve('../index.template.html'),'utf8');
const body=source.slice(source.indexOf('function migrateCtrlRelay(q)'),source.indexOf('// Additive port inventory upgrade'));
function fixture(){
 const q=structuredClone(seed),m=body.match(/const baseline=(\{[^\n]+\});/),base=JSON.parse(m[1]);
 for(const [id,w] of Object.entries(base)){const i=q.connections.findIndex(x=>x.id===id);if(i>=0)q.connections[i]=w;else q.connections.push(w);}
 q.connections=q.connections.filter(w=>!/^W-KR0[1-3]-(NO|NC)$/.test(w.id));
 q.components=q.components.filter(c=>!/^KR0[1-3]$/.test(c.id));
 q.components.find(c=>c.id==='K2').status='planned';
 q.ctrlSpatialRevision=0;q.relayTraceRevision=0;return q;
}
function migrate(q){return vm.runInNewContext(body+';migrateCtrlRelay(q)',{q,seed,copy:x=>structuredClone(x)});}
test('verified W103 remains untouched during legacy migration',()=>{
 const q=fixture();q.connections.find(w=>w.id==='W103').status='verified';
 migrate(q);assert.equal(q.connections.find(w=>w.id==='W103').from.component,'SIG4');
 assert.equal(q.connections.find(w=>w.id==='W103').status,'verified');assert(q.ctrlRelayMigrationConflict);
});
test('existing custom KR01 never receives redirected K2 endpoints',()=>{
 const q=fixture();q.components.push({id:'KR01',status:'installed',pins:[{id:'custom',x:0,y:0}]});
 migrate(q);assert.equal(q.connections.find(w=>w.id==='W-VFD-03').to.component,'K2');assert(q.ctrlRelayMigrationConflict);
});
test('untouched baseline migrates without dangling endpoints',()=>{
 const q=fixture();migrate(q);assert.equal(q.connections.find(w=>w.id==='W103').from.component,'SIG3');
 assert.equal(q.connections.find(w=>w.id==='W-VFD-03').to.component,'KR01');
 for(const w of q.connections)for(const e of [w.from,w.to])assert(q.components.some(c=>c.id===e.component&&c.pins.some(t=>t.id===e.pin)),w.id);
});
