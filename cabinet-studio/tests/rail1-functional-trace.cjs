'use strict';
/** Equipment-level Rail 1 simulation: explicitly NOT a physical conductor trace. */
const assert=require('node:assert/strict');
const p=require('../projects/cnc-6040.json'),T=require('../scripts/rail1-trace.js');
const off=T.trace(p);
assert.equal(off.pinTraceVerified,false);
assert.equal(off.kind,'OWNER_CONFIRMED_FUNCTIONAL_ONLY');
assert.deepEqual(off.reachable,['Cabinet AC bulkhead L/N','S0']);
const q0Open=T.trace(p,{S0_CLOSED:true,Q0_CLOSED:false,K1_ENGAGED:false});
assert(q0Open.reachable.includes('Q0')&&!q0Open.reachable.includes('TBAC-L'),'open Q0 blocks proposed supply');
const pre=T.trace(p,{S0_CLOSED:true,Q0_CLOSED:true,K1_ENGAGED:false});
for(const id of ['Q0','TBAC-L','PSU-02','K1'])assert(pre.reachable.includes(id),'upstream path: '+id);
for(const id of ['TBAC-R','QF1','QF2/QF3','PSU-01','VFD1'])assert(!pre.reachable.includes(id),'K1-open should not include: '+id);
assert(pre.blocked.some(e=>e.from==='K1'&&e.to==='TBAC-R'));
const engaged=T.trace(p,{S0_CLOSED:true,Q0_CLOSED:true,K1_ENGAGED:true});
for(const id of ['TBAC-R','QF1','QF2/QF3','PSU-01','VFD1'])assert(engaged.reachable.includes(id),'K1 assumed engaged: '+id);
assert(!engaged.reachable.includes('K1-AUX'),'24 V control path must stay separate from AC circuit');
const pe=T.trace(p,{domain:'PE'});
assert.deepEqual(pe.reachable,['Cabinet AC bulkhead PE','PE1']);
const controlOff=T.trace(p,{domain:'CONTROL_24V'});
assert.deepEqual(controlOff.reachable,['PSU-02']);
const controlOn=T.trace(p,{domain:'CONTROL_24V',S0_CLOSED:true});
assert(controlOn.reachable.includes('K1-AUX'));
assert.equal(p.rail1AsBuilt.bridgeGroups.length,4);
for(const bank of p.rail1AsBuilt.banks)for(const level of ['upper','lower']){
 const b=p.rail1AsBuilt.bridgeGroups.find(q=>q.bank===bank.id&&q.level===level);
 assert(b&&b.memberBlocks.length===bank.blockIds.length);
 assert.equal(b.electricalPortMappings,null,'must not infer bridge pins');
}
for(const l of p.rail1AsBuilt.labels){
 assert(l.candidateText&&l.candidateText.length<=6,'compact candidate label');
 assert.equal(l.physicalTerminalId,null,'do not assign unverified slot');
}
console.log('Rail 1 conditional functional tracing, circuit isolation, bridge inventory and label proposals passed');
