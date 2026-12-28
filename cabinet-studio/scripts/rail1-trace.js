/* Rail 1 owner-confirmed FUNCTIONAL circuit reachability; not terminal-to-terminal wiring. */
(function(root){
'use strict';
const sources={AC_LN:'Cabinet AC bulkhead L/N',PE:'Cabinet AC bulkhead PE',CONTROL_24V:'PSU-02'};
function trace(project,{domain='AC_LN',S0_CLOSED=false,Q0_CLOSED=false,K1_ENGAGED=false}={}){
 const a=project?.rail1AsBuilt;
 if(!a||!Array.isArray(a.links)||!sources[domain])throw Error('Unknown Rail 1 functional trace domain');
 const start=sources[domain],reachable=new Set([start]),active=[],blocked=[];
 const edges=a.links.filter(e=>e.domain===domain);
 let changed=true;
 while(changed){
  changed=false;
  for(const e of edges){
   if(!reachable.has(e.from)||reachable.has(e.to))continue;
   if(e.condition==='S0_CLOSED'&&!S0_CLOSED||e.condition==='Q0_CLOSED'&&!Q0_CLOSED||e.condition==='K1_ENGAGED'&&!K1_ENGAGED){
    if(!blocked.some(x=>x.from===e.from&&x.to===e.to))blocked.push(e);
    continue;
   }
   reachable.add(e.to);active.push(e);changed=true;
  }
 }
 return {domain,start,reachable:[...reachable],active,blocked,kind:'OWNER_CONFIRMED_FUNCTIONAL_ONLY',pinTraceVerified:false,
  state:{S0_CLOSED:!!S0_CLOSED,Q0_CLOSED:!!Q0_CLOSED,K1_ENGAGED:!!K1_ENGAGED}};
}
const api={trace};
if(typeof module==='object'&&module.exports)module.exports=api;else root.CabinetRail1Trace=api;
})(typeof globalThis!=='undefined'?globalThis:this);
