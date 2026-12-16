'use strict';
const assert=require('node:assert/strict'),R=require('../scripts/router'),G=require('../scripts/guide-renderer'),p=require('../projects/cnc-6040.json');
const ids='W015 W011 W117 W123 W106 W130 W129 W009 W008 W043 W062 W103 W081 W098 W-SP-4A W051 W045 W064 W083 W070 W099 W087 W102'.split(' '),old=JSON.parse(JSON.stringify(p));delete old.diagramRouting;
assert.deepEqual(Object.keys(p.diagramRouting.routes).sort(),ids.sort());
const before=R.batch(old,'backplate'),after=R.batch(p,'backplate');
for(const [id,r] of Object.entries(before)){
 if(!ids.includes(id)){assert.deepEqual(after[id],r,id+' changed outside selection');continue;}
 const a=after[id];assert.equal(a.selective,true,id);assert(!a.unrouted,id);assert.deepEqual(a.paths[0][0],r.paths[0][0]);assert.deepEqual(a.paths[0].at(-1),r.paths[0].at(-1));assert(R.clean(a.paths[0]),id);
 for(let i=1;i<a.paths[0].length;i++){const x=a.paths[0][i-1],y=a.paths[0][i];assert(x[0]===y[0]||x[1]===y[1],id);}
}
for(const id of ids)for(const [key,r] of Object.entries(after)){
 if(key===id||r.internal||r.unrouted)continue;const q=after[id].paths[0];
 for(const path of r.paths)for(let i=1;i<q.length;i++)for(let j=1;j<path.length;j++){
  const n=R.overlap(q[i-1],q[i],path[j-1],path[j]);if(n>1e-7){assert(n<=3,id+' overlaps '+key);assert([q[0],q.at(-1)].some(e=>[path[0],path.at(-1)].some(f=>e[0]===f[0]&&e[1]===f[1])),id+' non-endpoint overlap '+key);}
 }
}
assert.deepEqual(after,R.batch(p,'backplate'));
for(const s of p.surfaces)for(const v of ['recorded','planned'])if(s.id!=='backplate'||v==='recorded')assert.deepEqual(R.batch(p,s.id,v),R.batch(old,s.id,v),s.id+' '+v);
const manual=JSON.parse(JSON.stringify(p));manual.connections.find(w=>w.id==='W043').route=[[1,1]];assert(!R.batch(manual,'backplate').W043.selective);
const moved=JSON.parse(JSON.stringify(p));moved.components.find(c=>c.id==='SIG1').plannedPosition={x:190,y:397};assert(!R.batch(moved,'backplate').W043.selective);
const svg=G.render(p,'backplate','planned');for(const id of ids)assert(new RegExp('font-size="13"[^>]*>'+id+'</text>').test(svg),id+' missing label');
const example={A:{selective:true,paths:[[[0,5],[10,5]]]},B:{paths:[[[5,0],[5,10]]]}};
assert.equal(R.displayPath('A',example),'M0 5 L3.6 5 M6.4 5 L10 5');assert.equal(R.displayPath('B',example),'M5 0 L5 10');
const boxes=[{x:0,y:0,r:1,b:1}];const path={A:{paths:[[[10,20],[100,20]]]}};const label=R.labelBox(path,'A','W043',boxes,{x:0,y:0,r:120,b:100},.4);assert(label);assert.equal(boxes.length,2);assert(!R.hits([10,20],[100,20],boxes[1]));
console.log('23 scoped routes, all untouched surfaces, manual/moved fallback, crossovers and label checks passed');
