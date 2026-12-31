'use strict';
const test=require('node:test'),assert=require('node:assert/strict'),fs=require('node:fs'),path=require('node:path');
const ROOT=path.resolve(__dirname,'..');
const p=JSON.parse(fs.readFileSync(path.join(ROOT,'projects/cnc-6040.json'),'utf8'));
const comps=new Map(p.components.map(c=>[c.id,c])),get=id=>comps.get(id),wires=new Map(p.connections.map(w=>[w.id,w]));
test('service bulkhead is modeled as installed 15 mm door component and distinct from native USB-B',()=>{
 const b=get('J-USB-MCU'),m=get('MCU1'),c=get('CTRL1');
 assert(b&&m&&c);assert.equal(b.status,'installed');assert.equal(b.surface,'door');
 assert.equal(b.holeDiameterMm,15);assert.equal(b.cutoutVerified,true);assert.equal(b.placementVerified,false);
 assert(c.pins.some(x=>x.id==='USB-B'));assert(m.pins.some(x=>x.id==='USB-C'));
 const h=p.harnessInventory.find(x=>x.id==='H-USB-MCU-01');
 assert.deepEqual(h.from,{component:'J-USB-MCU',pin:'USB-C'});assert.deepEqual(h.to,{component:'MCU1',pin:'USB-C'});
 assert(!p.connections.some(x=>[x.from,x.to].some(e=>e.component==='J-USB-MCU')),'no invented USB wire edges');
});
test('all native Doesbot logical ports exposed with unverified coordinates',()=>{
 const c=get('CTRL1');
 for(const id of ['USB-B','OFFLINE','RS','PB','RN','HD','X+','X-','Y+','Y-','Z+','Z-','FCES','PWM','FAN+','FAN-','SPN+','SPN-','48V-SPN+','48V-SPN-','LSR-2P','LSR-3P','LSR-4P'])
  assert(c.pins.some(t=>t.id===id&&!t.verified),id);
 assert(c.pins.some(t=>t.id==='Xlim'));assert(c.pins.some(t=>t.id==='VFD-10V?'));
 assert.equal(c.portInventoryRevision,1);
 assert.equal(p.interfaceInventoryRevision,1);
});
test('new field components preserve original IDs and planned versus installed meanings',()=>{
 for(const id of ['J-CTRL','J-DUST','SIG7','SIG8','TB-VFD01','TB-VFD02'])assert.equal(get(id).status,'planned',id);
 assert.equal(get('FAN01').status,'planned');assert.equal(get('FAN01').possibleDuplicateOf,'FAN1');assert.equal(get('FAN01').placementState,'unplaced');
 for(const id of ['SIG7','SIG8','TB-VFD01','TB-VFD02'])assert.equal(get(id).placementState,'unplaced');
 assert.equal(get('J-PROBE').status,'planned');
 assert.equal(get('J-PUMP').status,'planned');
 assert(get('J-PUMP').name.includes('J-COOL'));
 assert.deepEqual(get('J-PROBE').pins.map(t=>t.designatedContact),['TIP','SLEEVE']);
 for(const id of ['SIG4','SIG5','SIG6'])assert.equal(get(id).status,'installed');
 assert.equal(new Set(p.components.map(c=>c.id)).size,p.components.length);
});
test('all candidate labels reference existing terminal identities and never impersonate a wire',()=>{
 assert.equal(p.terminationCandidates.length,31);assert.equal(p.terminationScheduleRevision,1);
 assert.equal(new Set(p.terminationCandidates.map(c=>c.id)).size,p.terminationCandidates.length);
 const endpoint=e=>{const [id,pin]=e.split('::');return get(id)?.pins.some(t=>t.id===pin)};
 for(const r of p.terminationCandidates){
  assert(endpoint(r.from),r.id+': bad source');
  if(r.to)assert(endpoint(r.to),r.id+': bad destination');
  assert.equal(r.status,'candidate');
  assert(!wires.has(r.id),'candidate ID must not be electrical connection');
 }
 const usb=p.terminationCandidates.find(c=>c.id==='TC-USB');assert.equal(usb.marker,'MCU-SERVICE-USB');
});
test('original electrical endpoints preserved with additive Rail 1 DC and spindle-shield proposals',()=>{
 const original=p.connections.filter(w=>!/^R1-(AC|SW|CB|BLK|BRG|PE)-/.test(w.id));
 const proposal=p.connections.filter(w=>/^R1-(AC|SW|CB|BLK|BRG|PE)-/.test(w.id));
 assert.equal(original.length,169);
 assert.equal(proposal.length,25);assert.equal(original.filter(w=>w.domain==='shield'&&w.id.startsWith('W-SP-5')).length,2);
 assert(proposal.every(w=>w.status==='planned'));
 assert.equal(new Set(p.connections.map(w=>w.id)).size,p.connections.length);
 for(const w of p.connections)for(const e of [w.from,w.to])assert(get(e.component)?.pins.some(t=>t.id===e.pin),w.id);
 assert.equal(wires.get('W-VFD-03').to.component,'KR01');
 assert.equal(wires.get('W103').from.component,'SIG3');
 assert.equal(wires.get('B-SIG-0V-3').status,'removed');
});
test('offline template exposes clickable port inventory and separate CSV exports',()=>{
 const t=fs.readFileSync(path.join(ROOT,'index.template.html'),'utf8');
 for(const id of ['id="portSchedule"','id="portCsv"','id="candidateCsv"','id="pendingCsv"','id="expCandidate"'])assert(t.includes(id),id);
 assert(t.includes('function migrateInterfaceInventory'));
 assert(t.includes('p=migrateVisual(migrateInterfaceInventory(migrateCtrlRelay('));
 const html=fs.readFileSync(path.join(ROOT,'index.html'),'utf8');
 const seed=html.split('<script id="seed" type="application/json">')[1]?.split('</script>')[0];
 assert.deepEqual(JSON.parse(seed),p);
});
