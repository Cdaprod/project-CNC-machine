'use strict';
const test=require('node:test'),assert=require('node:assert/strict');
const R=require('../scripts/router'),p=R.projectSchematic(require('../projects/cnc-6040.json'),'planned');
const by=id=>p.components.find(c=>c.id===id);
test('unplaced parts do not occupy the proposed mounting plane',()=>{
 for(const id of ['SIG7','SIG8','TB-VFD01','TB-VFD02'])assert.equal(by(id).placementState,'unplaced');
 assert.equal(by('FAN01').possibleDuplicateOf,'FAN1');assert.equal(by('FAN01').placementState,'unplaced');
 const parts=p.components.filter(c=>(c.surface||'backplate')==='backplate'&&c.status!=='removed'&&c.placementState!=='unplaced'&&!['rail','duct','label'].includes(c.kind)&&!c.attachedTo);
 for(let i=0;i<parts.length;i++)for(let j=i+1;j<parts.length;j++){
  const a=parts[i],b=parts[j],u=R.pos(p,a,'planned'),v=R.pos(p,b,'planned');
  if(u.x<v.x+b.w&&u.x+a.w>v.x&&u.y<v.y+b.h&&u.y+a.h>v.y)assert.fail(a.id+' overlaps '+b.id);
 }
});
test('terminal labels avoid component bodies and one another',()=>{
 const parts=['CTRL1','KR01','KR02','KR03','SIG1','SIG2','SIG3'].map(by);
 const requested=parts.flatMap(c=>c.pins.map(t=>({c,t})));
 const labels=R.terminalLabels(parts,c=>R.pos(p,c,'planned'),requested,{x:-15,y:-15,r:465,b:565});
 assert(labels.length>0);assert.equal(new Set(labels.map(x=>x.component+'::'+x.pin)).size,labels.length);
 const hit=(a,b)=>a.x<b.r&&a.r>b.x&&a.y<b.b&&a.b>b.y;
 for(let i=0;i<labels.length;i++)for(let j=0;j<i;j++)assert(!hit(labels[i].box,labels[j].box));
 for(const l of labels)for(const c of parts){const q=R.pos(p,c,'planned');assert(!hit(l.box,{x:q.x,y:q.y,r:q.x+c.w,b:q.y+c.h}));}
});
test('VFD reference covers all documented terminals and is separate from electrical edges',()=>{
 assert.equal(p.vfdReference.terminals.length,16);
 assert.equal(p.vfdReference.parameters.find(x=>x.id==='Pn28').name,'Relay output condition');
 assert.equal(new Set(p.connections.map(w=>w.id)).size,p.connections.length);
});
