'use strict';
const test=require('node:test'),assert=require('node:assert/strict');
const R=require('../scripts/router'),p=require('../projects/cnc-6040.json');
const clone=x=>JSON.parse(JSON.stringify(x)),by=(q,id)=>q.components.find(c=>c.id===id);
test('compact proposed symbols retain recorded dimensions and terminals',()=>{
 const before=JSON.stringify(p),q=R.projectSchematic(p,'planned');
 assert.equal(by(q,'F01').h,by(p,'F01').h*.6);
 assert.equal(by(q,'F01').pins[1].y,by(p,'F01').pins[1].y*.6);
 assert.equal(R.projectSchematic(q,'planned'),q);
 assert.equal(R.projectSchematic(p,'recorded'),p);
 assert.equal(JSON.stringify(p),before);
 const ctrl=by(q,'CTRL1'),m=by(q,'MCU1');
 assert.equal(m.attachmentOffset.y,by(p,'MCU1').attachmentOffset.y*by(p,'CTRL1').plannedSchematicScaleY);
 assert.equal(R.pos(q,m,'planned').y,R.pos(q,ctrl,'planned').y+m.attachmentOffset.y);
});
test('migration preserves custom placements and electrical graph',()=>{
 const q=clone(p);delete q.schematicLayoutRevision;delete q.schematicRouting;
 for(const c of q.components)delete c.plannedSchematicScaleY;
 by(q,'F01').plannedPosition={x:25,y:116};
 by(q,'F02').plannedPosition={x:37,y:116};
 by(q,'F03').plannedPosition={x:49,y:116};
 const custom=clone(q);by(custom,'F01').plannedPosition.x+=1;
 R.migrateSchematicLayout(custom,p);assert(custom.schematicLayoutConflict);
 assert.equal(by(custom,'F01').plannedPosition.x,26);
 const graph=JSON.stringify(q.connections);R.migrateSchematicLayout(q,p);
 assert.equal(q.schematicLayoutRevision,1);assert.equal(JSON.stringify(q.connections),graph);
});
