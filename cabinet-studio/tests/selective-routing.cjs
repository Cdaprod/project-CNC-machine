'use strict';
const assert=require('node:assert/strict'),R=require('../scripts/router'),G=require('../scripts/guide-renderer'),p=require('../projects/cnc-6040.json');
const clone=x=>JSON.parse(JSON.stringify(x));
const live=Object.keys(p.diagramRouting.routes),retired=Object.keys(p.diagramRouting.supersededRoutes);
assert.deepEqual(Object.keys(p.diagramRouting.endpoints).sort(),live.slice().sort());
for(const id of retired){const h=p.diagramRouting.supersededRoutes[id];assert(h.route.length>=2&&h.endpoints.length===2,id);assert(!p.diagramRouting.routes[id],id);}
const planned=R.batch(p,'backplate','planned',true);
for(const id of ['W011','W015','W043','W062','W081','W045','W051','W064','W070','W083','W087','W129','W130']){
 const r=planned[id];assert(r?.selective,id+' lost reviewed authority');assert(!r.unrouted,id);assert(R.clean(r.paths[0]),id);
}
for(const id of ['W098','W099','W102'])assert(!planned[id],id+' removed probe must stay inactive');
for(const id of ['W043','W062','W081']){
 const a=planned[id].paths[0];for(const other of ['W043','W062','W081'].filter(x=>x<id)){
  const b=planned[other].paths[0];for(let i=1;i<a.length;i++)for(let j=1;j<b.length;j++)assert(R.overlap(a[i-1],a[i],b[j-1],b[j])<1e-6,id+' shares lane with '+other);
 }
}
assert.deepEqual(planned,R.batch(p,'backplate','planned',true));
const moved=clone(p);moved.components.find(c=>c.id==='SIG1').plannedPosition={x:181,y:397};
const mr=R.batch(moved,'backplate','planned',true);assert(!mr.W043.unrouted);const m=R.projectSchematic(moved,'planned'),c=m.components.find(c=>c.id==='SIG1'),z=R.pos(m,c,'planned'),pin=c.pins.find(t=>t.id===m.connections.find(w=>w.id==='W043').to.pin);assert.deepEqual(mr.W043.paths[0].at(-1),[z.x+pin.x,z.y+pin.y]);
const changed=clone(p);changed.connections.find(w=>w.id==='W043').to.component='SIG2';
assert(!/reviewed/.test(R.batch(changed,'backplate','planned',true).W043?.routeAuthority||''),'changed circuit must not reuse reviewed path');
const prior=clone(p);prior.diagramRouting.routeRevision=2;
prior.diagramRouting.supersededRoutes={};for(const id of ['W043','W011']){
 prior.diagramRouting.supersededRoutes[id]={route:prior.diagramRouting.routes[id],endpoints:prior.diagramRouting.endpoints[id]};
 delete prior.diagramRouting.routes[id];delete prior.diagramRouting.endpoints[id];
}
prior.diagramRouting.supersededRoutes.W011.route[1][1]+=1;
R.migrateReviewedRoutes(prior,p);assert(prior.diagramRouting.routes.W043);assert(!prior.diagramRouting.routes.W011,'custom archived path preserved');
const parts=p.components.filter(c=>/^(F0[1-7]|TB0[1-5]|SIG[1-6])$/.test(c.id)),requests=parts.flatMap(c=>c.pins.map(t=>({c,t})));
const labels=R.terminalLabels(parts,c=>R.pos(p,c,'planned'),requests,{x:-15,y:-15,r:465,b:565},1);
assert.equal(labels.length,requests.length,'all fuse, terminal and signal labels must be available');
for(let i=0;i<labels.length;i++)for(let j=0;j<i;j++){const a=labels[i].box,b=labels[j].box;assert(!(a.x<b.r&&a.r>b.x&&a.y<b.b&&a.b>b.y),'terminal labels overlap');}
const svg=G.render(p,'backplate','planned');for(const id of ['W043','W062','W081','W011'])assert(svg.includes(id),id+' missing guide label');
const example={A:{selective:true,paths:[[[0,5],[10,5]]]},B:{paths:[[[5,0],[5,10]]]}};
assert.equal(R.displayPath('A',example),'M0 5 L3.6 5 M6.4 5 L10 5');
console.log('Reviewed routes, moved endpoints, migration guards and terminal labels passed');
