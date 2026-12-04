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
 assert.deepEqual(a[w.id].portal,[p.crossSurfacePorts.door.x,p.crossSurfacePorts.door.y]);
 assert.deepEqual(b[w.id].portal,[p.crossSurfacePorts.backplate.x,p.crossSurfacePorts.backplate.y]);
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
