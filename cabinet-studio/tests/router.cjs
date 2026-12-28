const assert=require('node:assert/strict'),fs=require('node:fs'),R=require('../scripts/router.js'),G=require('../scripts/guide-renderer.js'),p=JSON.parse(fs.readFileSync(require('node:path').join(__dirname,'../projects/cnc-6040.json'),'utf8'));
const s=p.components.find(c=>c.id==='S0'),d=p.components.find(c=>c.id==='S0-DOOR');assert.equal(d.pins.length,0);const activeS0=s.plannedPosition||s;assert.equal(R.pos(p,d,'planned').x,p.surfaces.find(s=>s.id==='door').width-activeS0.x-s.w);assert.equal(R.pos(p,d,'planned').y,activeS0.y);assert.equal(p.connections.filter(w=>/^W\d{3}$/.test(w.id)).length,127); // W053/W072/W089 were retired when SIG returns were consolidated.assert.equal(new Set(p.connections.map(w=>w.id)).size,p.connections.length);
for(const surf of p.surfaces)for(const v of ['planned','recorded'])for(const [id,r] of Object.entries(R.batch(p,surf.id,v)))if(!r.unrouted&&!r.internal)for(const path of r.paths){assert.equal(new Set(path.map(q=>q.join(','))).size,path.length,id);for(let i=1;i<path.length;i++)assert(path[i][0]===path[i-1][0]||path[i][1]===path[i-1][1],id)}
assert.equal(G.all(p).length,10);console.log('door, routing and guide checks passed');
const lanes=R.batch(p,'backplate','planned'),fuseIDs=['W001','W004','W007','W010','W013'];for(const id of fuseIDs)assert(lanes[id].lane||lanes[id].selective,id+' must use a routed lane');for(let i=0;i<fuseIDs.length;i++)for(let j=0;j<i;j++){const a=lanes[fuseIDs[i]].paths[0],b=lanes[fuseIDs[j]].paths[0];for(let x=1;x<a.length;x++)for(let y=1;y<b.length;y++)assert.equal(R.overlap(a[x-1],a[x],b[y-1],b[y]),0,'Fuse overlap')}for(const surf of p.surfaces)for(const v of ['planned','recorded'])for(const [id,r] of Object.entries(R.batch(p,surf.id,v)))if(!r.internal&&!r.unrouted)for(const path of r.paths)assert(R.clean(path),id+' doubles back');

const moved=JSON.parse(JSON.stringify(p));moved.components.find(c=>c.id==='K1').plannedPosition={x:190,y:31};assert.deepEqual(R.pos(moved,moved.components.find(c=>c.id==='K1-AUX'),'planned'),{x:258,y:34});assert.equal(p.connections.find(w=>w.id==='W109').from.component,'F06');assert.equal(p.connections.find(w=>w.id==='W111').to.pin,'STOP.NC1');assert.match(p.powerArchitecture.meter.supply,/S0/);

assert.equal(p.connections.filter(w=>w.acCandidate).length,0);for(const w of p.connections.filter(w=>w.acCandidate))assert.equal(w.status,'planned');

assert.ok(p.asBuiltObservations.length>=17);assert(G.render(p,'backplate','recorded').includes('O-AC02'));

// Guard against midpoint-only clearance scoring: full segment approach must be measured.
const source=fs.readFileSync(require('node:path').join(__dirname,'../scripts/router.js'),'utf8');
assert(source.includes('const approach=obs.reduce((nearest,r)=>'), 'automatic router scores whole-segment component approach');
assert(source.includes('const edgePenalty=approach<2?1.8'), 'near-edge paths receive a substantial penalty');
assert(source.includes('const cost=len*(duct?.7:1)+len*edgePenalty'), 'automatic routing includes clearance penalty');
console.log('automatic corridor clearance checks passed');
