'use strict';
const assert=require('node:assert/strict'),R=require('../scripts/router'),source=require('../projects/cnc-6040.json'),p=R.projectSchematic(source,'planned');
const clone=x=>JSON.parse(JSON.stringify(x)),by=(q,id)=>q.components.find(c=>c.id===id);
const pos=(q,id)=>R.pos(q,by(q,id),'planned');
const f=Array.from({length:7},(_,i)=>'F0'+(i+1)),tb=Array.from({length:6},(_,i)=>'TB0'+(i+1));
const rail3=['DRV-X','DRV-Y','DRV-Z','PE-SIG',...Array.from({length:6},(_,i)=>'SIG'+(i+1)),'CTRL1','KR01','KR02','KR03'];
function gaps(ids,min){for(let i=1;i<ids.length;i++){const a=by(p,ids[i-1]),b=pos(p,ids[i]),x=pos(p,ids[i-1]);assert(b.x-x.x-a.w>=min-1e-6,ids[i-1]+' / '+ids[i]+' gap');}}
gaps(f,4);gaps(tb,4);gaps(rail3,3);
for(const id of f)assert.equal(pos(p,id).y,138,id);
for(const id of tb)assert.equal(pos(p,id).y,210,id);
assert.equal(pos(p,'RAIL2A').y+by(p,'RAIL2A').h/2,138+by(p,'F01').h/2);
assert.equal(pos(p,'RAIL2').y+by(p,'RAIL2').h/2,210+by(p,'TB01').h/2);
assert.equal(by(p,'F01').y,184,'recorded position retained');
assert.equal(by(p,'CTRL1').x,172,'recorded controller position retained');
assert.equal(p.connections.filter(w=>[w.from,w.to].some(e=>e.component==='TB06')).length,0);
const routes=R.batch(p,'backplate','planned',true);
for(const id of ['W001','W004','W007','W010','W013'])assert((routes[id]?.lane||routes[id]?.selective)&&!routes[id].unrouted,id+' stacked lane');
const bodies=p.components.filter(c=>(c.surface||'backplate')==='backplate'&&!['rail','duct','label'].includes(c.kind)&&c.status!=='removed'&&c.placementState!=='unplaced');
for(const id of [...f,...tb,...rail3]){const c=by(p,id),a=pos(p,id);for(const d of bodies){
 if(c===d||c.attachedTo===d.id||d.attachedTo===c.id)continue;
 const b=R.pos(p,d,'planned');
 assert(!(a.x<b.x+d.w&&a.x+c.w>b.x&&a.y<b.y+d.h&&a.y+c.h>b.y),id+' overlaps '+d.id);
}}
const selected=[...f,...tb,'PE-SIG','SIG1','SIG2','SIG3','SIG4','SIG5','SIG6'];
const parts=selected.map(id=>by(p,id)),requests=parts.flatMap(c=>c.pins.map(t=>({c,t})));
const labels=R.terminalLabels(parts,c=>R.pos(p,c,'planned'),requests,{x:-15,y:-15,r:465,b:565});
assert.equal(labels.length,requests.length,'all terminal labels placed');
for(let i=0;i<labels.length;i++)for(let j=0;j<i;j++){const a=labels[i].box,b=labels[j].box;assert(!(a.x<b.r&&a.r>b.x&&a.y<b.b&&a.b>b.y),'label collision');}
const prior=clone(source);delete prior.stackedRailRevision;prior.components=prior.components.filter(c=>!['RAIL2A','TB06'].includes(c.id));
const old={RAIL2:[18,215],'DRV-X':[23,377],'DRV-Y':[70,377],'DRV-Z':[117,377],'PE-SIG':[162,397],CTRL1:[245,376],KR01:[342,378],KR02:[358,378],KR03:[374,378]};
for(let n=1;n<=6;n++)old['SIG'+n]=[180+(n-1)*10,397];
for(let n=1;n<=7;n++)old['F0'+n]=[n<=3?25+(n-1)*9:52+(n-4)*7,184];
for(let n=1;n<=5;n++)old['TB0'+n]=[86+(n-1)*8,184];
for(const [id,[x,y]] of Object.entries(old))by(prior,id).plannedPosition={x,y};
const custom=clone(prior);by(custom,'F01').plannedPosition.x=30;R.migrateStackedLayout(custom,p);
assert.equal(by(custom,'F01').plannedPosition.x,30);assert(custom.stackedLayoutConflict);assert(!by(custom,'RAIL2A'));
const connections=JSON.stringify(prior.connections);R.migrateStackedLayout(prior,p);
assert.equal(prior.stackedRailRevision,1);assert(by(prior,'RAIL2A'));assert.equal(JSON.stringify(prior.connections),connections);
assert.deepEqual(pos(prior,'CTRL1'),pos(p,'CTRL1'));
console.log('Stacked rail spacing, terminal labels, routes and migration guards passed');
