/* Regression coverage for physical observed ends and independent cross-surface routes. */
'use strict';
const assert=require('node:assert/strict');
const test=require('node:test');
const fs=require('node:fs');
const path=require('node:path');
const R=require('../scripts/router.js');
const p=JSON.parse(fs.readFileSync(path.join(__dirname,'../projects/cnc-6040.json'),'utf8'));
const copy=x=>JSON.parse(JSON.stringify(x));
test('as-built evidence is distinct from conducting electrical graph edges',()=>{
 assert.ok(p.asBuiltObservations.length>=10);
 assert.ok(p.asBuiltObservations.some(o=>o.surface==='door'&&o.start));
 assert.ok(p.asBuiltWalkthrough[0].title.toLowerCase().includes('incoming'));
 assert.ok(p.asBuiltWalkthrough.some(s=>s.focus==='METER1'));
 const ids=new Set(p.connections.map(w=>w.id));
 for(const o of p.asBuiltObservations)assert.ok(!ids.has(o.id),'observational record must not impersonate a netlist connection');
});
test('door and cabinet have independent page-local ports and the same global connection IDs',()=>{
 const a=R.batch(p,'door','planned',true),b=R.batch(p,'backplate','planned',true);
 const w=p.connections.find(w=>w.id==='W106');
 assert.ok(w,'known control reference link');
 assert.notEqual(p.components.find(c=>c.id===w.from.component).surface,p.components.find(c=>c.id===w.to.component).surface);
 assert.ok(a[w.id]?.cross);
 assert.ok(b[w.id]?.cross);
 assert.deepEqual(a[w.id].portal,[p.harnessPorts.door.backplate.x,p.harnessPorts.door.backplate.y]);
 assert.deepEqual(b[w.id].portal,[p.harnessPorts.backplate.door.x,p.harnessPorts.backplate.door.y]);
 for(const r of [a[w.id],b[w.id]])if(!r.unrouted){assert.ok(r.paths[0].length>=2);for(let i=1;i<r.paths[0].length;i++){const [x,y]=r.paths[0][i-1],[z,v]=r.paths[0][i];assert.ok(x===z||y===v,'orthogonal segment required')}}
});
test('a malformed cross-page manual route remains unresolved instead of drawing over hardware',()=>{
 const q=copy(p),w=q.connections.find(x=>x.id==='W106');w.surfaceRoutes={door:[[24,22],[31,37]]};
 const r=R.batch(q,'door','planned',true)[w.id];
 assert.ok(r?.cross);
 assert.equal(r.unrouted,true);
});
test('observed segment ends never appear as invented electrical endpoints',()=>{
 const componentPins=new Set(p.components.flatMap(c=>c.pins.map(t=>c.id+'::'+t.id)));
 for(const w of p.connections)for(const e of [w.from,w.to])assert.ok(componentPins.has(e.component+'::'+e.pin));
 for(const o of p.asBuiltObservations){assert.ok(o.component||o.surface);if(o.drawnPath)for(const point of o.drawnPath){assert.equal(point.length,2);assert.ok(point.every(Number.isFinite))}}
});

test('destination groups are distinct and migration never changes netlist',()=>{const groups=R.harnessGroups(p,'backplate',p.connections.filter(w=>w.status!=='removed'));assert.deepEqual(Object.fromEntries(groups.map(g=>[g.key,g.wires.length])),{'J-LIM-X':2,'J-MOT-X':4,'J-LIM-Y':2,'J-MOT-Y':4,'J-LIM-Z':2,'J-MOT-Z':4,door:4,'panel-b':2,'panel-a':1,'J-SPINDLE':5,'H-VFD-HMI-01':10});assert.equal(new Set(groups.map(g=>[g.port.x,g.port.y].join(','))).size,11);const q=copy(p);delete q.harnessPorts;delete q.harnessRevision;const before=JSON.stringify(q.connections);R.migrateHarness(q,p);assert.equal(JSON.stringify(q.connections),before);assert.deepEqual(q.harnessPorts,p.harnessPorts);});
test('every cross-page route uses its destination-specific local port',()=>{for(const s of p.surfaces){const routes=R.batch(p,s.id,'planned',true);for(const group of R.harnessGroups(p,s.id,p.connections.filter(w=>w.status!=='removed'))){for(const w of group.wires){const r=routes[w.id];assert.ok(r?.cross,w.id);assert.deepEqual(r.portal,[group.port.x,group.port.y],w.id);assert.equal(r.unrouted,false,w.id);}}}});

test('bottom aviator portals and spindle safety remain explicit proposals',()=>{const groups=R.harnessGroups(p,'backplate',p.connections);for(const g of groups.filter(g=>p.bottomConnectorPorts[g.key]))assert.equal(g.port.y,p.cabinet.height-2);const spin=p.connections.filter(w=>w.id.startsWith('W-SP-'));assert.equal(spin.length,11);assert.ok(spin.every(w=>w.status==='planned'&&w.conductorColor==='unknown'));assert.equal(spin.find(w=>w.id==='W-SP-4B').domain,'PE');assert.equal(spin.find(w=>w.id==='W-SP-5A').domain,'shield');assert.equal(spin.find(w=>w.id==='W-SP-5B').domain,'shield');assert.equal(p.components.find(c=>c.id==='J-SPINDLE').pins.find(t=>t.id==='4').verified,false);});

test('manual bottom route retains its connector portal; older manual routes retain their page portal',()=>{const q=copy(p),w=q.connections.find(w=>w.id==='W054');const route=R.batch(q,'backplate','planned',true)[w.id];w.surfaceRoutes={backplate:route.paths[0].slice(1,-1)};w.bottomRoutePortal=true;const manual=R.batch(q,'backplate','planned',true)[w.id];assert.deepEqual(manual.portal,route.portal);assert.equal(manual.unrouted,false);delete w.bottomRoutePortal;assert.deepEqual(R.wirePortal(q,'backplate',w),q.harnessPorts.backplate['panel-a']);});
