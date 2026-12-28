'use strict';
/** Owner-reported DC terminal separation. Never certify electrically unverified wiring. */
const test=require('node:test'),assert=require('node:assert/strict'),fs=require('node:fs'),path=require('node:path');
const root=path.resolve(__dirname,'..'),p=require('../projects/cnc-6040.json'),get=id=>p.components.find(c=>c.id===id);
const byId=id=>p.connections.find(w=>w.id===id),pin=(c,id)=>get(c).pins.find(t=>t.id===id);
test('integrated K1 NO is independent of attached F8-11 NO and NC contacts',()=>{
 assert(pin('K1','13NO')&&pin('K1','14NO'));
 for(const id of ['NO?1','NO?2','NC?1','NC?2'])assert(pin('K1-AUX',id),id);
 assert.equal(get('K1-AUX').attachedTo,'K1');
 assert.notEqual(get('K1').id,get('K1-AUX').id);
 assert(!p.connections.some(w=>[w.from,w.to].some(e=>e.component==='K1'&&e.pin==='14NO')),'K1 integrated 14NO must remain unused');
});
test('separate proposed PSU negative and positive landings carry no verified claims',()=>{
 const neg=byId('R1-DC-01'),pos=byId('R1-DC-02');
 assert.deepEqual(neg.from,{component:'PSU-02',pin:'-V2'});
 assert.deepEqual(neg.to,{component:'K1',pin:'13NO'});
 assert.deepEqual(pos.from,{component:'PSU-02',pin:'+V2'});
 assert.deepEqual(pos.to,{component:'K1-AUX',pin:'NO?1'});
 for(const w of [neg,pos]){assert.equal(w.status,'planned');assert.equal(w.verificationRequired,true);assert.equal(w.conductorColorStatus,'unknown');assert.deepEqual(w.route,[]);assert(p.diagramRouting.routes[w.id].length>2);}
 assert.equal(byId('W111').from.component,'K1-AUX');
 assert.deepEqual(byId('W111').from.pin,'NO?2');
 assert.equal(byId('W109').status,'planned');
 assert.equal(p.rail1DcContactsRevision,1);
 assert.match(p.rail1DcContacts.status,/NOT ELECTRICALLY VERIFIED/);
});
test('portable Cabinet Studio preserves evidence and supports non-destructive DC migration',()=>{
 const html=fs.readFileSync(path.join(root,'index.html'),'utf8');
 const seed=JSON.parse(html.match(/<script id="seed" type="application\\/json">([\\s\\S]*?)<\\/script>/)[1]);
 const photos=JSON.parse(html.match(/<script id="photos" type="application\\/json">([\\s\\S]*?)<\\/script>/)[1]);
 assert.deepEqual(seed.rail1DcContacts,p.rail1DcContacts);
 assert(photos&&Object.keys(photos).length>=26);
 assert.match(html,/function migrateRail1DcContacts\\(q\\)/);
 assert.match(html,/missing terminal for /);
});
