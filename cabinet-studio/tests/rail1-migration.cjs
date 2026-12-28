'use strict';
/** Legacy local AC layout upgrades only when owner edits and wiring are untouched. */
const assert=require('node:assert/strict'),R=require('../scripts/router');
const seed=require('../projects/cnc-6040.json'),clone=x=>JSON.parse(JSON.stringify(x));
function oldProject(){
 const q=clone(seed);
 for(const k of ['rail1AsBuilt','rail1Revision','driverSupplyCorridorRevision'])delete q[k];
 q.components=q.components.filter(c=>!['TBAC-L3','TBAC-R4','TBAC-R5'].includes(c.id));
 const old={ 'TBAC-L1':[151,49,9,65],'TBAC-L2':[161,49,9,65],
  'TBAC-R1':[277,49,9,65],'TBAC-R2':[287,49,9,65],'TBAC-R3':[297,49,9,65],
  'QF1':[309,27,43,91],'QF2':[355,27,22,91],'QF3':[379,27,22,91]};
 for(const [id,[x,y,w,h]]of Object.entries(old)){
  const c=q.components.find(c=>c.id===id);
  c.x=x;c.y=y;c.w=w;c.h=h;
  if(id.startsWith('TBAC-')){
   c.pins=[{id:'IN?',x:w/2,y:0,verified:false},{id:'OUT?',x:w/2,y:h,verified:false}];
   delete c.terminalLevels;delete c.hardwareFamily;
  }
 }
 q.diagramRouting.routes.W008=clone(seed.diagramRouting.supersededRoutes.W008.route);
 q.diagramRouting.routes.W009=clone(seed.diagramRouting.supersededRoutes.W009.route);
 q.diagramRouting.endpoints.W008=clone(seed.diagramRouting.supersededRoutes.W008.endpoints);
 q.diagramRouting.endpoints.W009=clone(seed.diagramRouting.supersededRoutes.W009.endpoints);
 delete q.diagramRouting.driverSupplyCorridor;
 return q;
}
const legacy=oldProject(),wires=JSON.stringify(legacy.connections);
R.migrateRail1(legacy,seed);
assert.equal(legacy.rail1Revision,2);
assert.equal(legacy.driverSupplyCorridorRevision,1);
assert(legacy.rail1AsBuilt?.functionalGraphRevision>=1);
assert.equal(legacy.components.filter(c=>/^TBAC-L[1-5]$/.test(c.id)).length,3);
assert.equal(legacy.components.filter(c=>/^TBAC-R[1-5]$/.test(c.id)).length,5);
assert.equal(legacy.components.find(c=>c.id==='TBAC-L1').pins.length,4);
assert.equal(legacy.components.find(c=>c.id==='QF1').x,seed.components.find(c=>c.id==='QF1').x);
assert(!legacy.diagramRouting.routes.W008&&!legacy.diagramRouting.routes.W009);
assert(legacy.diagramRouting.supersededRoutes.W008&&legacy.diagramRouting.supersededRoutes.W009);
assert.equal(JSON.stringify(legacy.connections),wires,'do not change prior pin-level wires');
const once=JSON.stringify(legacy);R.migrateRail1(legacy,seed);assert.equal(JSON.stringify(legacy),once,'idempotent');
const custom=oldProject();custom.components.find(c=>c.id==='TBAC-L1').x=150;
const original=JSON.stringify(custom.components);R.migrateRail1(custom,seed);
assert(custom.rail1MigrationConflict);
assert.equal(JSON.stringify(custom.components),original,'owner-edited layout retained');
const wired=oldProject();wired.connections.push({id:'OWNER-AC',from:{component:'TBAC-L1',pin:'IN?'},to:{component:'Q0',pin:'LINE?'},kind:'wire',status:'wired'});
R.migrateRail1(wired,seed);assert(wired.rail1MigrationConflict);
assert.equal(wired.components.filter(c=>/^TBAC-L/.test(c.id)).length,2,'do not overwrite owner-installed wires');
console.log('Rail 1 legacy migration, conflict guard, no-wire rewrite and idempotence passed');
