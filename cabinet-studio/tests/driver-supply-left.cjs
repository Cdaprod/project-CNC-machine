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
 assert(path.every((pt,i)=>i===0||pt[0]===path[i-1][0]||pt[1]===path[i-1][1]),'nonorthogonal: '+id);
 assert.deepEqual(w.route,[],'no hard-coded conductor waypoints: '+id);
}
console.log('All six TB01–03 to DRV-X/Y/Z supply paths use shared left-side policy.');
