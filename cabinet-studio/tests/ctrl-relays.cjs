'use strict';
const test=require('node:test'),assert=require('node:assert/strict'),fs=require('node:fs'),path=require('node:path');
const R=require('../scripts/router'),G=require('../scripts/guide-renderer');
const root=path.resolve(__dirname,'..'),p=JSON.parse(fs.readFileSync(path.join(root,'projects/cnc-6040.json'),'utf8'));
const components=new Map(p.components.map(c=>[c.id,c]));
const wires=new Map(p.connections.map(w=>[w.id,w]));
test('USB-up spatial map and relative R04 UART HAT follow controller placement',()=>{
 const c=components.get('CTRL1'),m=components.get('MCU1');
 assert.equal(c.spatialOrientation,'USB-up');
 assert.deepEqual(c.spatialRegions.map(x=>x.id),Array.from({length:11},(_,i)=>'R'+String(i+1).padStart(2,'0')));
 assert.equal(c.spatialRegions.find(x=>x.id==='R04').label,'UART HAT / MCU1');
 assert.equal(m.attachedTo,'CTRL1');
 assert.deepEqual(m.attachmentOffset,{x:21,y:28});
 const a=R.pos(p,c,'planned'),b=R.pos(p,m,'planned');assert.equal(b.x,a.x+21);assert.equal(b.y,a.y+28);
 const q=JSON.parse(JSON.stringify(p));q.components.find(x=>x.id==='CTRL1').plannedPosition={x:252,y:370};
 assert.deepEqual(R.pos(q,q.components.find(x=>x.id==='MCU1'),'planned'),{x:273,y:398});
 assert(c.pins.every(x=>!x.verified),'conceptual anchor must not be claimed CAD measured');
});
test('relay bank is placed to the right without duplicating old K2',()=>{
 const c=components.get('CTRL1'),old=components.get('K2');assert.equal(old.status,'removed');
 const end=R.pos(p,c,'planned').x+c.w;
 for(const id of ['KR01','KR02','KR03']){const k=components.get(id);assert(R.pos(p,k,'planned').x>=end);assert(R.pos(p,k,'planned').x+k.w<=p.cabinet.width);assert.equal(k.status,'planned');assert.deepEqual(k.pins.map(x=>x.id),['A1','A2','11','12','14']);}
 const ks=['KR01','KR02','KR03'].map(id=>components.get(id));assert(R.pos(p,ks[0],'planned').x+ks[0].w<=R.pos(p,ks[1],'planned').x&&R.pos(p,ks[1],'planned').x+ks[1].w<=R.pos(p,ks[2],'planned').x);
});
test('existing VFD conductors retain stable identity and unknown insulation color',()=>{
 const ids=['W-VFD-01','W-VFD-02','W-VFD-03','W-VFD-04','W-VFD-05'];
 for(const id of ids){const w=wires.get(id);assert(w);assert.equal(w.label,id);assert.equal(w.conductorColor,'unknown');assert.equal(w.status,'planned');}
 assert.deepEqual(wires.get('W-VFD-03').to,{component:'KR01',pin:'11'});
 assert.deepEqual(wires.get('W-VFD-04').from,{component:'KR01',pin:'14'});
 assert.equal(wires.get('W-VFD-05').kind,'internal');
 assert.equal(wires.get('W-VFD-05').condition,'KR01 energized');
 assert(!p.connections.some(w=>w.status!=='removed'&&[w.from,w.to].some(e=>e.component==='K2')));
});
test('three SPDT NO and NC closures are hypothetical and exclusive',()=>{
 for(const id of ['KR01','KR02','KR03']){
  const edges=p.connections.filter(w=>w.kind==='internal'&&[w.from,w.to].every(e=>e.component===id)&&w.condition?.startsWith(id+' '));
  assert.equal(edges.length,2);
  for(const on of [true,false]){
   const active=edges.filter(w=>R.relayContactCondition(w,{[id]:on}));
   assert.equal(active.length,1);
   assert.equal(active[0].to.pin,on?'14':'12');
  }
  assert.equal(R.relayContactCondition(edges[0],{}),edges[0].condition.endsWith('de-energized'));
 }
});
test('spare field terminals and electrical segregation remain explicit',()=>{
 const active=p.connections.filter(w=>w.status!=='removed');
 for(const id of ['SIG4','SIG5','SIG6'])assert(!active.some(w=>w.kind!=='internal'&&[w.from,w.to].some(e=>e.component===id)));
 assert.equal(wires.get('W103').from.component,'SIG3');
 assert.equal(wires.get('B-SIG-0V-3').status,'removed');
 assert.equal(components.get('PE-SIG').domain,'unknown');
 assert(!active.some(w=>[w.from,w.to].some(e=>e.component==='PE-SIG')),'ground not inferred');
 assert.equal(p.connections.filter(w=>w.id.startsWith('W-KR0')&&w.kind==='wire').length,0);
});
test('routing authority retains matching paths and archives changed circuits',()=>{
 const route=p.diagramRouting;assert(route.routes.W043&&route.routes.W129&&route.supersededRoutes.W103);
 assert(!route.supersededRoutes.W043&&!route.routes.W103&&!route.supersededRoutes.W129);
 for(const id of Object.keys(route.routes))assert(route.endpoints[id],'missing active endpoint '+id);
 const batch=R.batch(p,'backplate','planned',true);
 for(const id of ['W043','W062','W081','W103','W-VFD-03','W-VFD-04'])assert(batch[id]&&!batch[id].unrouted,id);
 const svg=G.render(p,'backplate','planned');assert(svg.includes('KR01')&&svg.includes('W-VFD-03'));
 assert(!svg.includes('>W-VFD-05<'),'static wiring guide must not portray closed SPDT contact as a wire');
});
test('native output candidates are documented but not claimed verified',()=>{
 const ports=components.get('CTRL1').nativeInterfaces;
 assert(ports.some(x=>x.id==='24V FAN')&&ports.some(x=>x.id==='24V SPN')&&ports.some(x=>x.id==='1–10V VFD'));
 assert(ports.every(x=>x.behavior!=='verified'));
 assert(!components.has('DO1'),'no new external driver hardware assumed');
});
