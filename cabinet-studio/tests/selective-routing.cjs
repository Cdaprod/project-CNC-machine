'use strict';
const assert=require('node:assert/strict'),R=require('../scripts/router'),G=require('../scripts/guide-renderer'),p=require('../projects/cnc-6040.json');
const live=['W015','W117','W123','W106','W009','W008','W-SP-4A'];
const retired=['W011','W043','W045','W051','W062','W064','W070','W081','W083','W087','W098','W099','W102','W103','W129','W130'];
assert.deepEqual(Object.keys(p.diagramRouting.routes).sort(),live.slice().sort());
assert.deepEqual(Object.keys(p.diagramRouting.supersededRoutes).sort(),retired.slice().sort());
assert.deepEqual(Object.keys(p.diagramRouting.endpoints).sort(),live.slice().sort());
const planned=R.batch(p,'backplate','planned',true);
for(const id of live){const r=planned[id];assert(r,id);assert(!r.unrouted,id);assert(R.clean(r.paths[0]),id);}
for(const id of retired){const history=p.diagramRouting.supersededRoutes[id];assert(history.route?.length>=2&&history.endpoints?.length===2,id);assert(!p.diagramRouting.routes[id],id+' old route still live');}
for(const id of ['W043','W062','W081','W103','W-VFD-03','W-VFD-04'])assert(planned[id]&&!planned[id].unrouted,id+' must retain visible route');
assert.deepEqual(planned,R.batch(p,'backplate','planned',true),'route generation deterministic');
const moved=JSON.parse(JSON.stringify(p));moved.components.find(c=>c.id==='SIG1').plannedPosition={x:181,y:397};
assert(!R.batch(moved,'backplate','planned',true).W043.selective);
const svg=G.render(p,'backplate','planned');for(const id of ['W043','W062','W081','W103'])assert(svg.includes(id),id+' missing guide label');
const example={A:{selective:true,paths:[[[0,5],[10,5]]]},B:{paths:[[[5,0],[5,10]]]}};
assert.equal(R.displayPath('A',example),'M0 5 L3.6 5 M6.4 5 L10 5');
assert.equal(R.displayPath('B',example),'M5 0 L5 10');
console.log('Active/manual route authority, archived overrides, automatic fallback and labels passed');
