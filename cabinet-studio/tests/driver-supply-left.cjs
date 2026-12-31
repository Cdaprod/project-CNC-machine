'use strict';
/** Driver supply route geometry: user-review left-side corridor, never contactor wiring. */
const assert=require('node:assert/strict');
const R=require('../scripts/router'),source=require('../projects/cnc-6040.json');
const p=R.projectSchematic(source,'planned'),routes=R.batch(p,'backplate','planned',true);
const by=id=>p.components.find(c=>c.id===id);
const pos=id=>R.pos(p,by(id),'planned');
const ids=['W002','W003','W005','W006','W008','W009'];
assert.equal(source.diagramRouting.driverSupplyCorridor.side,'left');
assert.deepEqual(source.diagramRouting.driverSupplyCorridor.wireIds,ids);
for(const id of ['W008','W009']){
 assert(!source.diagramRouting.routes[id],'old right-side route retired: '+id);
 assert(source.diagramRouting.supersededRoutes[id]?.route?.length>1,'historical route retained: '+id);
}
for(const id of ids){
 const w=p.connections.find(x=>x.id===id),r=routes[id];
 assert(w&&r&&!r.unrouted,'route missing or unrouted: '+id);
 assert(r.driverSupplyLeft,'routing policy not applied: '+id);
 assert.equal(r.routeAuthority,'proposed shared left-side driver supply corridor');
 const driver=by(w.to.component),d=pos(driver.id),path=r.paths[0];
 const horizontalEnd=path.findIndex((q,i)=>i>0&&q[0]>d.x&&q[1]===d.y+driver.h);
 assert(path.length>=4,'short lane: '+id);
 const vertical=path.slice(1).some((pt,i)=>path[i][0]===pt[0]&&pt[0]<d.x&&Math.max(path[i][1],pt[1])>d.y);
 assert(vertical,'wire did not approach left side of '+driver.id+': '+id);

 const fl=by('FL1'),f=pos('FL1'),clearance=1.05;
 const passedLeft=path.slice(1).some((point,i)=>{
  const previous=path[i];
  return Math.abs(previous[0]-point[0])<1e-7&&previous[0]<f.x-clearance&&
   Math.min(previous[1],point[1])<f.y-clearance&&
   Math.max(previous[1],point[1])>f.y+fl.h+clearance;
 });
 assert(passedLeft,'supply conductor must bypass the LEFT of FL1, not its right: '+id);
 assert(!path.slice(1).some((point,i)=>R.hits(path[i],point,{
  x:f.x-clearance,y:f.y-clearance,r:f.x+fl.w+clearance,b:f.y+fl.h+clearance
 })),'supply conductor intersects the FL1 clearance rectangle: '+id);

 assert(path.every((pt,i)=>i===0||pt[0]===path[i-1][0]||pt[1]===path[i-1][1]),'nonorthogonal: '+id);
 assert.deepEqual(w.route,[],'no hard-coded conductor waypoints: '+id);
}
console.log('All six TB01–03 to DRV-X/Y/Z supply paths use shared left-side policy.');

/** Previously saved portable Studio state may be newer than the Rail 1 migration guard. */
const saved=JSON.parse(JSON.stringify(source));
for(const id of ['W008','W009']){
 saved.diagramRouting.routes[id]=JSON.parse(JSON.stringify(source.diagramRouting.supersededRoutes[id].route));
 saved.diagramRouting.endpoints[id]=JSON.parse(JSON.stringify(source.diagramRouting.supersededRoutes[id].endpoints));
}
const netlistBefore=JSON.stringify(saved.connections);
R.migrateDriverSupplyCorridor(saved,source);
for(const id of ['W008','W009']){
 assert(!saved.diagramRouting.routes[id],'archived right-side overlay must be retired: '+id);
 assert(!saved.diagramRouting.endpoints[id],'archived endpoint override must be retired: '+id);
}
assert.equal(saved.driverSupplyCorridorRevision,2);
assert.equal(JSON.stringify(saved.connections),netlistBefore,'migration cannot alter electrical endpoints');
R.migrateDriverSupplyCorridor(saved,source);
assert.equal(JSON.stringify(saved.connections),netlistBefore,'migration remains idempotent');
const savedRoutes=R.batch(R.projectSchematic(saved,'planned'),'backplate','planned',true);
for(const id of ids)assert(savedRoutes[id]?.driverSupplyLeft,'saved Studio state must use left corridor: '+id);
const customized=JSON.parse(JSON.stringify(source));
customized.diagramRouting.routes.W008=[[5,5],[5,6]];
customized.diagramRouting.endpoints.W008=source.diagramRouting.supersededRoutes.W008.endpoints;
R.migrateDriverSupplyCorridor(customized,source);
assert.deepEqual(customized.diagramRouting.routes.W008,[[5,5],[5,6]],'custom route remains untouched');
assert(customized.driverSupplyCorridorConflict,'custom route requires manual review');
