/* Shared orthogonal routing and mechanical projection. */
(function(root){
'use strict';
const sf=c=>c?.surface||'backplate';
function remoteSurface(p,w,sid){const a=sf(p.components.find(c=>c.id===w.from.component)),b=sf(p.components.find(c=>c.id===w.to.component));return a===b?null:a===sid?b:b===sid?a:null}
function harnessPort(p,sid,remote){return p.harnessPorts?.[sid]?.[remote]||null}
function bottomPort(p,sid,w){if(sid!=='backplate'||w.surfaceRoutes?.[sid]?.length&&!w.bottomRoutePortal)return null;const e=[w.from,w.to].find(e=>p.bottomConnectorPorts?.[e.component]);const a=e&&p.bottomConnectorPorts[e.component];if(!a||!Number.isFinite(a.fraction)||a.fraction<0||a.fraction>1)return null;return {key:e.component,x:p.cabinet.width*a.fraction,y:p.cabinet.height-2,label:a.label,verified:false}}
function hmiPort(p,sid,w){if(w.harnessId!=='H-VFD-HMI-01'||!remoteSurface(p,w,sid))return null;const a=p.hmiHarnessPorts?.[sid];return a?{...a,key:w.harnessId}:null}
function wirePortal(p,sid,w){return hmiPort(p,sid,w)||bottomPort(p,sid,w)||harnessPort(p,sid,remoteSurface(p,w,sid))}
function harnessKey(p,sid,w){return hmiPort(p,sid,w)?.key||bottomPort(p,sid,w)?.key||remoteSurface(p,w,sid)}
function harnessGroups(p,sid,wires){const groups=new Map();for(const w of wires){if(w.kind==='internal')continue;const remote=remoteSurface(p,w,sid);if(!remote)continue;const key=harnessKey(p,sid,w);if(!groups.has(key))groups.set(key,{key,remote,port:wirePortal(p,sid,w),wires:[]});groups.get(key).wires.push(w)}return [...groups.values()]}
function migrateHarness(p,seed){if((p.harnessRevision||0)>=1)return p;p.harnessPorts=JSON.parse(JSON.stringify(seed.harnessPorts||{}));p.harnessRevision=1;return p}

// Restore only archived paths whose identity and geometry match the shipped
// baseline. User-edited paths and changed electrical endpoints are retained.
function migrateReviewedRoutes(q,seed){
 const d=q.diagramRouting,src=seed.diagramRouting;
 if(!d||!src||(d.routeRevision||0)>=3)return q;
 d.routes=d.routes||{};d.endpoints=d.endpoints||{};
 for(const [id,h] of Object.entries(d.supersededRoutes||{})){
  const path=src.routes[id],ends=src.endpoints[id],w=q.connections.find(w=>w.id===id);
  if(!path||!ends||!w||w.status==='removed'||d.routes[id]||
     JSON.stringify(h.route)!==JSON.stringify(path)||JSON.stringify(h.endpoints)!==JSON.stringify(ends)||
     JSON.stringify([w.from,w.to])!==JSON.stringify(ends))continue;
  d.routes[id]=JSON.parse(JSON.stringify(path));d.endpoints[id]=JSON.parse(JSON.stringify(ends));
  delete d.supersededRoutes[id];
 }
 d.routeRevision=3;return q;
}


/**
 * Retire exact historical Z-driver detours even when a previously saved Studio
 * project already has current Rail 1 revisions. Never replace an edited route,
 * explicit wire waypoint, or changed electrical endpoint.
 */
function migrateDriverSupplyCorridor(q,seed){
 const d=q.diagramRouting,s=seed.diagramRouting;
 if(!d||!s?.driverSupplyCorridor?.enabled)return q;
 const equal=(a,b)=>a?.component===b?.component&&a?.pin===b?.pin;
 for(const id of s.driverSupplyCorridor.wireIds){
  const w=q.connections.find(w=>w.id===id),original=seed.connections.find(w=>w.id===id);
  if(!w||!original||!equal(w.from,original.from)||!equal(w.to,original.to)){
   q.driverSupplyCorridorConflict='Driver supply endpoints changed; preserve custom routing for manual review.';return q;
  }
 }
 for(const id of ['W008','W009']){
  const route=d.routes?.[id],archived=s.supersededRoutes?.[id];
  if(!route)continue;
  if(!archived||JSON.stringify(route)!==JSON.stringify(archived.route)||
    JSON.stringify(d.endpoints?.[id])!==JSON.stringify(archived.endpoints)){
   q.driverSupplyCorridorConflict='Custom Z-driver supply overlay preserved; manual corridor review required.';return q;
  }
 }
 d.routes=d.routes||{};d.endpoints=d.endpoints||{};d.supersededRoutes=d.supersededRoutes||{};
 for(const id of ['W008','W009'])if(d.routes[id]){
  d.supersededRoutes[id]=JSON.parse(JSON.stringify(s.supersededRoutes[id]));
  delete d.routes[id];delete d.endpoints[id];
 }
 if(!d.driverSupplyCorridor)d.driverSupplyCorridor=JSON.parse(JSON.stringify(s.driverSupplyCorridor));
 q.driverSupplyCorridorRevision=Math.max(2,q.driverSupplyCorridorRevision||0);
 delete q.driverSupplyCorridorConflict;
 return q;
}

// Add Rail 1 revisions to an untouched older local project without discarding user placements.
// Custom or wired legacy AC layouts require manual reconciliation: no forced mutation.
/** Adopt new Rail 1 AC proposal only when old S0/Q0 contacts are untouched. */
function migrateRail1Pinout(q,seed){
 if((q.rail1PinoutRevision||0)>=1)return q;
 const own=id=>q.components.find(c=>c.id===id),fresh=id=>seed.components.find(c=>c.id===id),clone=x=>JSON.parse(JSON.stringify(x));
 const s0=own('S0'),q0=own('Q0'),pe=own('PE1');
 const original=(c,ids)=>c&&!c.pins.some(t=>t.verified)&&JSON.stringify(c.pins.map(t=>t.id))===JSON.stringify(ids);
 const baseline=original(s0,['LINE?','LOAD?'])&&original(q0,['LINE?','LOAD?'])&&pe?.pins.some(t=>t.id==='IN'&&t.y===0&&!t.verified);
 const occupied=q.connections.some(w=>[w.from,w.to].some(e=>['S0','Q0'].includes(e.component)))||(q.asBuiltObservations||[]).some(o=>['S0','Q0'].includes(o.component)&&o.pin);
 const duplicate=q.connections.some(w=>/^R1-(AC|SW|CB|BLK|BRG|PE)-/.test(w.id))||!!own('J-AC-IN');
 if(!baseline||occupied||duplicate){
  q.rail1PinoutMigrationConflict='Existing customized S0/Q0/PE1 contacts or AC wires preserved; import the new proposed pinout manually.';
  return q;
 }
 for(const id of ['S0','Q0']){const c=own(id);c.pins=clone(fresh(id).pins);c.notes=(c.notes||'')+'\nOwner-proposed Rail 1 upstream AC pinout (not electrically verified).';}
 pe.pins.find(t=>t.id==='IN').y=pe.h;
 q.components.push(clone(fresh('J-AC-IN')));
 for(const w of seed.connections.filter(w=>/^R1-(AC|SW|CB|BLK|BRG|PE)-/.test(w.id)))q.connections.push(clone(w));
 if(!q.rail1AsBuilt)q.rail1AsBuilt=clone(seed.rail1AsBuilt);
 else if(!q.rail1AsBuilt.pinoutPlan)q.rail1AsBuilt.pinoutPlan=clone(seed.rail1AsBuilt.pinoutPlan);
 q.rail1PinoutRevision=1;delete q.rail1PinoutMigrationConflict;
 return q;
}

function migrateRail1(q,seed){
 if((q.rail1Revision||0)>=2&&q.rail1AsBuilt?.functionalGraphRevision>=1&&q.driverSupplyCorridorRevision>=1)return q;
 const own=id=>q.components.find(c=>c.id===id),ref=id=>seed.components.find(c=>c.id===id),clone=x=>JSON.parse(JSON.stringify(x));
 const old={ 'TBAC-L1':[151,49,9,65],'TBAC-L2':[161,49,9,65],
  'TBAC-R1':[277,49,9,65],'TBAC-R2':[287,49,9,65],'TBAC-R3':[297,49,9,65],
  'QF1':[309,27,43,91],'QF2':[355,27,22,91],'QF3':[379,27,22,91]};
 const left=q.components.filter(c=>/^TBAC-L[1-5]$/.test(c.id)),right=q.components.filter(c=>/^TBAC-R[1-5]$/.test(c.id));
 const legacy=left.length===2&&right.length===3;
 const current=left.length===3&&right.length===5;
 if(!legacy&&!current){q.rail1MigrationConflict='Unrecognized Rail 1 block inventory; existing project retained.';return q;}
 if(legacy){
  for(const [id,shape]of Object.entries(old)){
   const c=own(id),s=ref(id);
   if(!c||!s||c.placementVerified||c.dimensionsVerified||c.plannedPosition||
     [c.x,c.y,c.w,c.h].some((n,i)=>n!==shape[i])||
     (/^TBAC-/.test(id)&&(c.pins.length!==2||q.connections.some(w=>[w.from,w.to].some(e=>e.component===id))))){
    q.rail1MigrationConflict='Customized or wired Rail 1 layout preserved; import/reconcile latest physical AC inventory manually.';
    return q;
   }
  }
  // Old W008/009 right-hand overlays can only be superseded if unchanged.
  const d=q.diagramRouting,expected=seed.diagramRouting?.supersededRoutes||{};
  if(!d||!d.routes||!d.endpoints||
    ['W008','W009'].some(id=>{
      const prior=expected[id];
      return !prior||!d.routes[id]||!d.endpoints[id]||
        JSON.stringify(d.routes[id])!==JSON.stringify(prior.route)||
        JSON.stringify(d.endpoints[id])!==JSON.stringify(prior.endpoints);
    })){
   q.rail1MigrationConflict='Custom driver supply route preserved; manual corridor review required.';return q;
  }
  for(const id of Object.keys(old)){const c=own(id),r=ref(id);c.x=r.x;c.y=r.y;if(/^TBAC-/.test(id)){c.w=r.w;c.h=r.h;c.pins=clone(r.pins);c.terminalLevels=clone(r.terminalLevels);c.hardwareFamily=r.hardwareFamily;c.notes=(c.notes||'')+' · Migrated to owner-confirmed Phoenix Contact four-terminal model.';}}
  for(const id of ['TBAC-L3','TBAC-R4','TBAC-R5'])q.components.push(clone(ref(id)));
  d.supersededRoutes={...(d.supersededRoutes||{})};
  for(const id of ['W008','W009']){d.supersededRoutes[id]=clone(expected[id]);delete d.routes[id];delete d.endpoints[id];}
 }
 if(!q.rail1AsBuilt)q.rail1AsBuilt=clone(seed.rail1AsBuilt);
 if(!q.diagramRouting)q.diagramRouting=clone(seed.diagramRouting);
 if(!q.diagramRouting.driverSupplyCorridor)q.diagramRouting.driverSupplyCorridor=clone(seed.diagramRouting.driverSupplyCorridor);
 if((q.rail1Revision||0)<2)q.rail1Revision=2;
 if(!q.driverSupplyCorridorRevision)q.driverSupplyCorridorRevision=1;
 delete q.rail1MigrationConflict;
 return q;
}

// Upgrade the untouched proposed layout without replacing local edits.
function migrateStackedLayout(q,seed){
 if((q.stackedRailRevision||0)>=1)return q;
 const old={"RAIL2":[18,215],"DRV-X":[23,377],"DRV-Y":[70,377],"DRV-Z":[117,377],"PE-SIG":[162,397],"SIG1":[180,397],"SIG2":[190,397],"SIG3":[200,397],"SIG4":[210,397],"SIG5":[220,397],"SIG6":[230,397],"CTRL1":[245,376],"KR01":[342,378],"KR02":[358,378],"KR03":[374,378],"F01":[25,184],"F02":[34,184],"F03":[43,184],"F04":[52,184],"F05":[59,184],"F06":[66,184],"F07":[73,184],"TB01":[86,184],"TB02":[94,184],"TB03":[102,184],"TB04":[110,184],"TB05":[118,184]};
 const by=id=>q.components.find(c=>c.id===id),src=id=>seed.components.find(c=>c.id===id);
 for(const [id,xy] of Object.entries(old)){
  const c=by(id),n=src(id),p=c&&(c.plannedPosition||c),target=n&&(n.plannedPosition||n);
  if(!c||!n||c.placementVerified||!((p.x===xy[0]&&p.y===xy[1])||(p.x===target.x&&p.y===target.y))){
   q.stackedLayoutConflict='Custom placement retained. Apply the proposed stacked layout manually after reviewing clearance.';return q;
  }
 }
 for(const id of ['RAIL2A','TB06'])if(by(id)){
  q.stackedLayoutConflict='Existing '+id+' retained. Review stacked layout manually.';return q;
 }
 for(const id of Object.keys(old))by(id).plannedPosition=JSON.parse(JSON.stringify(src(id).plannedPosition));
 for(const id of ['RAIL2A','TB06'])q.components.push(JSON.parse(JSON.stringify(src(id))));
 q.stackedRailRevision=1;delete q.stackedLayoutConflict;return q;
}

function pos(p,c,v){const a=v==='planned'&&c.plannedPosition?c.plannedPosition:c;if(c.attachedTo){const parent=p.components.find(x=>x.id===c.attachedTo);if(parent&&parent!==c){const q=v==='planned'&&parent.plannedPosition?parent.plannedPosition:parent;return {x:q.x+c.attachmentOffset.x,y:q.y+c.attachmentOffset.y}}}if(!c.mirrorOf)return a;const src=p.components.find(x=>x.id===c.mirrorOf),door=p.surfaces?.find(s=>s.id===sf(c));if(!src)return a;const q=v==='planned'&&src.plannedPosition?src.plannedPosition:src;return {x:(door?.width||p.cabinet.width)-q.x-(src.w+c.w)/2,y:q.y+(src.h-c.h)/2}}
const same=(a,b)=>a&&b&&a[0]===b[0]&&a[1]===b[1];
const inside=(a,r)=>a[0]>r.x+1e-7&&a[0]<r.r-1e-7&&a[1]>r.y+1e-7&&a[1]<r.b-1e-7;
function hits(a,b,r){if(same(a,b))return false;if(a[0]===b[0])return a[0]>r.x+1e-7&&a[0]<r.r-1e-7&&Math.max(a[1],b[1])>r.y+1e-7&&Math.min(a[1],b[1])<r.b-1e-7;if(a[1]===b[1])return a[1]>r.y+1e-7&&a[1]<r.b-1e-7&&Math.max(a[0],b[0])>r.x+1e-7&&Math.min(a[0],b[0])<r.r-1e-7;return true}
function simplify(a){const out=[];for(const q of a){if(same(out[out.length-1],q))continue;while(out.length>=2){const x=out[out.length-2],y=out[out.length-1];if(x[0]===y[0]&&y[0]===q[0]&&(y[1]-x[1])*(q[1]-y[1])>=0||x[1]===y[1]&&y[1]===q[1]&&(y[0]-x[0])*(q[0]-y[0])>=0)out.pop();else break}out.push(q)}return out}
// Reject actual self-overlap, not merely repeated vertices.
function overlap(a,b,c,d){if(a[0]===b[0]&&c[0]===d[0]&&Math.abs(a[0]-c[0])<1e-7)return Math.max(0,Math.min(Math.max(a[1],b[1]),Math.max(c[1],d[1]))-Math.max(Math.min(a[1],b[1]),Math.min(c[1],d[1])));if(a[1]===b[1]&&c[1]===d[1]&&Math.abs(a[1]-c[1])<1e-7)return Math.max(0,Math.min(Math.max(a[0],b[0]),Math.max(c[0],d[0]))-Math.max(Math.min(a[0],b[0]),Math.min(c[0],d[0])));return 0}
function clean(a){const q=simplify(a);for(let i=1;i<q.length;i++)for(let j=1;j<i;j++)if(overlap(q[i-1],q[i],q[j-1],q[j])>1e-6)return null;return q}
function baseBatch(p,sid,v='planned',showPlanned=v==='planned'){
 const by=new Map(p.components.map(c=>[c.id,c])),visible=c=>c&&c.status!=='removed'&&c.placementState!=='unplaced'&&(v==='planned'||c.status!=='planned');
 const parts=p.components.filter(c=>visible(c)&&sf(c)===sid),b=sid==='backplate'?p.cabinet:p.surfaces.find(s=>s.id===sid),W=b.width,H=b.height;
 const gap=1.05,obs=parts.filter(c=>!['rail','duct','label'].includes(c.kind)).map(c=>{const o=pos(p,c,v);return {id:c.id,x:o.x-gap,y:o.y-gap,r:o.x+c.w+gap,b:o.y+c.h+gap}});
 const ducts=parts.filter(c=>c.kind==='duct').map(c=>{const o=pos(p,c,v);return {x:o.x,y:o.y,r:o.x+c.w,b:o.y+c.h}});
 const ep=e=>{const c=by.get(e.component),t=c?.pins.find(t=>t.id===e.pin);if(!t)return null;const o=pos(p,c,v);return [o.x+t.x,o.y+t.y]};
 const bound=q=>q[0]>=0&&q[0]<=W&&q[1]>=0&&q[1]<=H,clear=(a,b,ignore=[])=>bound(a)&&bound(b)&&!obs.some(r=>!ignore.includes(r.id)&&hits(a,b,r));
 function exits(e){const c=by.get(e.component),t=c.pins.find(t=>t.id===e.pin),a=ep(e),o=pos(p,c,v);if(!a)return [];const own=obs.filter(r=>r.id===c.id||(inside(a,r)&&o.x>=r.x&&o.y>=r.y&&o.x+c.w<=r.r&&o.y+c.h<=r.b));const ids=own.map(r=>r.id),r={x:Math.min(o.x,...own.map(r=>r.x)),y:Math.min(o.y,...own.map(r=>r.y)),r:Math.max(o.x+c.w,...own.map(r=>r.r)),b:Math.max(o.y+c.h,...own.map(r=>r.b))};const opts=[[t.y,[a[0],r.y-.05]],[c.h-t.y,[a[0],r.b+.05]],[t.x,[r.x-.05,a[1]]],[c.w-t.x,[r.r+.05,a[1]]]].sort((x,y)=>x[0]-y[0]);return opts.filter(z=>t.id.startsWith('HMI.')&&c.id==='VFD1'||t.id.startsWith('J1.')&&c.id==='HMI1'||z[0]<=opts[0][0]+1e-6).map(z=>z[1]).filter(q=>clear(a,q,ids)&&!obs.some(r=>inside(q,r)))}
 const ws=p.connections.filter(w=>!w.acCandidate&&w.status!=='removed'&&(showPlanned||w.status!=='planned')&&visible(by.get(w.from.component))&&visible(by.get(w.to.component))&&[w.from,w.to].some(e=>sf(by.get(e.component))===sid));
 const exCache=new Map(),ex=e=>{const k=e.component+':'+e.pin;if(!exCache.has(k))exCache.set(k,exits(e));return exCache.get(k)};
 // Layout-relative, separated lanes. These are drawing preferences, not verified physical routing.
 const preferred=new Map(),reserve=[];
 const register=(w,q)=>{if(preferred.has(w.id))return;const a=ep(w.from),z=ep(w.to),aa=ex(w.from),bb=ex(w.to);if(!aa.length||!bb.length)return;for(const u of aa)for(const v of bb){const path=[a,u,...q,v,z],mid=path.slice(1,-1),ok=mid.slice(1).every((x,i)=>clear(mid[i],x));const c=ok&&clean(path);if(c){preferred.set(w.id,c);reserve.push(...c.slice(1).map((b,i)=>[c[i],b]));return}}};
 // Reviewed routes take priority over automatic and circuit-specific lanes.
 // Reattach only the ends that moved, while keeping the reviewed middle.
 const reviewed=new Set();
 if(p.diagramRouting?.surface===sid&&p.diagramRouting.view===v&&showPlanned){
  const sameEndpoint=(a,b)=>a&&b&&a.component===b.component&&a.pin===b.pin;
  const on=(a,b,c)=>(a[0]===b[0]&&c[0]===a[0]&&c[1]>=Math.min(a[1],b[1])&&c[1]<=Math.max(a[1],b[1]))||(a[1]===b[1]&&c[1]===a[1]&&c[0]>=Math.min(a[0],b[0])&&c[0]<=Math.max(a[0],b[0]));
  for(const w of [...ws].sort((a,b)=>a.id.localeCompare(b.id))){
   const q=p.diagramRouting.routes?.[w.id],ids=p.diagramRouting.endpoints?.[w.id];
   if(w.kind!=='wire'||w.route?.length||w.surfaceRoutes?.[sid]?.length||!Array.isArray(q)||q.length<2||!Array.isArray(ids)||!sameEndpoint(w.from,ids[0])||!sameEndpoint(w.to,ids[1])||!q.every(a=>Array.isArray(a)&&a.length===2&&a.every(Number.isFinite)&&bound(a)))continue;
   const cross=remoteSurface(p,w,sid),local=sf(by.get(w.from.component))===sid?w.from:w.to;
   const portal=cross&&wirePortal(p,sid,w),goal=portal&&Number.isFinite(portal.x)&&Number.isFinite(portal.y)?[portal.x,portal.y]:null;
   const a=cross?ep(local):ep(w.from),z=cross?goal:ep(w.to),start=ex(cross?local:w.from),end=cross?(goal?[goal]:[]):ex(w.to);
   if(!a||!z||!start.length||!end.length)continue;
   const laneClear=path=>!path.slice(1).some((b,i)=>reserve.some(([c,d])=>{
    const n=overlap(path[i],b,c,d);if(n<=1e-6)return false;
    const common=[path[0],path.at(-1)].find(e=>[...preferred.values()].some(q=>(same(e,q[0])||same(e,q.at(-1)))&&q.some((v,j)=>j&&same(q[j-1],c)&&same(v,d))));
    const near=v=>common&&Math.abs(v[0]-common[0])+Math.abs(v[1]-common[1])<=3;
    return !(n<=3&&common&&[path[i],b].some(near)&&[c,d].some(near));
   }));
   const valid=path=>path&&laneClear(path)&&path.length>=2&&path.every(bound)&&path.every((b,i)=>!i||b[0]===path[i-1][0]||b[1]===path[i-1][1])&&start.some(u=>end.some(t=>on(a,path[1],u)&&on(path.at(-2),z,t)&&[u,...path.slice(1,-1),t].every((b,i,pts)=>!i||clear(pts[i-1],b))));
   let chosen=null;
   if(same(a,q[0])&&same(z,q.at(-1))&&valid(q))chosen=q;
   if(!chosen&&q.length>=3){
    const candidates=[],joins=(u,v)=>[[u,[u[0],v[1]],v],[u,[v[0],u[1]],v]];
    for(let left=1;left<=Math.min(3,q.length-2);left++)
     for(let right=q.length-2;right>=Math.max(left,q.length-4);right--)
      for(const u of start)for(const t of end)
       for(const first of joins(u,q[left]))for(const last of joins(q[right],t)){
        const path=clean([a,...first,...q.slice(left+1,right+1),...last,z]);
        if(!valid(path))continue;
        const length=path.slice(1).reduce((n,b,i)=>n+Math.abs(b[0]-path[i][0])+Math.abs(b[1]-path[i][1]),0);
        candidates.push({path,score:(left+q.length-1-right)*100+length+path.length*2});
       }
    candidates.sort((a,b)=>a.score-b.score);chosen=candidates[0]?.path||null;
   }
   // When a moved enclosure blocks the old lane, retain a reviewed bend
   // and reconnect around the current obstacle boundaries.
   if(!chosen&&q.length>=3){
    const link=(u,t)=>{
     const options=[[u,[u[0],t[1]],t],[u,[t[0],u[1]],t]];
     for(const delta of [-3,-2,-1,1,2,3]){
      for(const y of [u[1]+delta,t[1]+delta])options.push([u,[u[0],y],[t[0],y],t]);
      for(const x of [u[0]+delta,t[0]+delta])options.push([u,[x,u[1]],[x,t[1]],t]);
     }
     for(const r of obs){
      for(const x of [r.x-.05,r.x-2,r.x-4,r.r+.05,r.r+2,r.r+4])options.push([u,[x,u[1]],[x,t[1]],t]);
      for(const y of [r.y-.05,r.y-2,r.y-4,r.b+.05,r.b+2,r.b+4])options.push([u,[u[0],y],[t[0],y],t]);
     }
     let best=null,cost=Infinity;
     for(const raw of options){
      const path=clean(raw);
      if(!path||!laneClear(path)||!path.every(bound)||!path.slice(1).every((b,i)=>clear(path[i],b)))continue;
      const n=path.slice(1).reduce((sum,b,i)=>sum+Math.abs(b[0]-path[i][0])+Math.abs(b[1]-path[i][1]),0)+path.length*4;
      if(n<cost){best=path;cost=n;}
     }
     return best;
    };
    let score=Infinity;
    for(let k=1;k<q.length-1;k++)for(const u of start)for(const t of end){
     const first=link(u,q[k]),last=link(q[k],t);
     if(!first||!last)continue;
     const path=clean([a,...first,...last,z]);
     if(!valid(path))continue;
     const n=path.slice(1).reduce((sum,b,i)=>sum+Math.abs(b[0]-path[i][0])+Math.abs(b[1]-path[i][1]),0)+path.length*4;
     if(n<score){chosen=path;score=n;}
    }
    if(!chosen)for(const u of start)for(const t of end){
     const middle=link(u,t),path=middle&&clean([a,...middle,z]);
     if(valid(path)){chosen=path;break;}
    }
   }
   if(chosen){preferred.set(w.id,chosen);reviewed.add(w.id);reserve.push(...chosen.slice(1).map((b,i)=>[chosen[i],b]));}
  }
 }
 if(sid==='backplate'){
 const fs=parts.filter(c=>/^F0[1-7]$/.test(c.id)),ts=parts.filter(c=>/^TB0[1-5]$/.test(c.id));
 // In the stacked proposal, fuse outputs face the terminal row.
 // Keep each branch in the gap between the two rails.
 for(const w of ws.filter(w=>w.kind==='wire'&&!w.route?.length&&/^F0[1-5]$/.test(w.from.component)&&w.from.pin==='OUT'&&w.to.component==='TB'+w.from.component.slice(1)&&w.to.pin==='U.in')){
  const a=ep(w.from),z=ep(w.to),i=Number(w.from.component.slice(1))-1;
  if(a&&z&&z[1]-a[1]>=6&&z[1]-a[1]<=25){
   const y=a[1]+(z[1]-a[1])*(i+1)/6;
   register(w,[[a[0],y],[z[0],y]]);
  }
 }
 if(fs.length===7&&ts.length===5){const right=Math.max(...fs.map(c=>pos(p,c,v).x+c.w)),left=Math.min(...ts.map(c=>pos(p,c,v).x)),bottom=Math.max(...[...fs,...ts].map(c=>pos(p,c,v).y+c.h)),top=Math.min(...[...fs,...ts].map(c=>pos(p,c,v).y));
 for(const w of ws.filter(w=>w.kind==='wire'&&!w.route?.length&&/^F0[1-5]$/.test(w.from.component)&&w.from.pin==='OUT'&&w.to.component==='TB'+w.from.component.slice(1)&&w.to.pin==='U.in')){
 const i=Number(w.from.component.slice(1))-1,a=ep(w.from),z=ep(w.to),x=left-1.3-i*(left-right-2.6)/4,lo=bottom+14-i*2.5,hi=top-3-i*2.5;
 if(left-right>=6)register(w,[[a[0],lo],[x,lo],[x,hi],[z[0],hi]]);
 }}
 // Separate the three limit traces through the controller's left clearance.
 // These preferences apply only to the matching layout and fall back when
 // any corridor is obstructed or a user has supplied waypoints.
 const ctrl=by.get('CTRL1'),co=ctrl&&pos(p,ctrl,v);
 if(co&&sid==='backplate'&&v==='planned'&&co.y===376){
  for(const [id,pin,sig,lane,level] of [
   ['W043','Xlim','SIG1',co.x-1.9,380],
   ['W062','Ylim','SIG2',co.x-4.2,384],
   ['W081','Zlim','SIG3',co.x-6.5,388]
  ]){
   const w=ws.find(w=>w.id===id&&w.kind==='wire'&&!w.route?.length&&!w.surfaceRoutes?.[sid]?.length);
   if(!w||w.from.component!=='CTRL1'||w.from.pin!==pin||w.to.component!==sig||w.to.pin!=='SIG.out')continue;
   const a=ep(w.from),z=ep(w.to);
   if(a&&z&&a[0]===co.x&&z[1]===397)register(w,[[lane,a[1]],[lane,level],[z[0],level]]);
  }
 }
 const duct=parts.find(c=>c.id==='DUCT1'),driverGroup=p.diagramRouting?.driverSupplyCorridor;
 if(duct&&v==='planned'&&driverGroup?.side==='left'&&driverGroup.enabled){
  const d=pos(p,duct,v),fl=by.get('FL1'),f=fl&&pos(p,fl,v),driverX=by.get('DRV-X'),first=driverX&&pos(p,driverX,v);
  // The owner-reviewed driver supply pairs all approach the LEFT side of their
  // respective driver. All three pairs pass left of FL1 before branching in DUCT1.
  // Layout-relative positions move with the driver/duct; no live wire identities change.
  for(const w of ws.filter(w=>w.kind==='wire'&&!w.route?.length&&!w.surfaceRoutes?.[sid]?.length&&
    /^TB0[1-3]$/.test(w.from.component)&&/^DRV-[XYZ]$/.test(w.to.component)&&/^V[+-]$/.test(w.to.pin)&&
    w.from.component==='TB0'+('XYZ'.indexOf(w.to.component.slice(-1))+1))){
   const i='XYZ'.indexOf(w.to.component.slice(-1)),neg=w.to.pin==='V-',c=by.get(w.to.component),o=pos(p,c,v),a=ep(w.from),z=ep(w.to);
   if(!a||!z||!first||!f)continue;
   const near=o.x-(neg?1.5:3.1);
   // Six distinct schematic lanes pass left of FL1 before branching in DUCT1.
   const left=f.x-2-(i*2+(neg?0:1))*1.2;
   const lead=a[1]+(i===2?(neg?16:13):6+i*5+(neg?0:2));
   const branch=d.y+8+i*9+(neg?0:3);
   const bottom=o.y+c.h+(neg?4:7);
   const points=[[a[0],lead],[left,lead],[left,branch],[near,branch],[near,bottom],[z[0],bottom]];
   register(w,points);
  }
 }
 }
 // Control station jumpers: choose a deliberate loop beyond the enclosure, not a tight edge-hugging U.
 if(sid==='door'){for(const w of ws.filter(w=>w.kind==='wire'&&!w.route?.length&&['W107','W108'].includes(w.id))){const a=ep(w.from),z=ep(w.to),c=by.get('START'),d=by.get('ESTOP'),o=pos(p,c,v),q=pos(p,d,v),lo=Math.max(o.y+c.h,q.y+d.h)+10,hi=Math.min(o.y,q.y)-10,x=w.id==='W108'?o.x+c.w+9:(q.x+d.w+o.x)/2;register(w,[[a[0],lo],[x,lo],[x,hi],[z[0],hi]]);}}
 if(sid==='backplate'){
 for(const w of ws.filter(w=>w.kind==='wire'&&!w.route?.length&&w.id==='W109')){const a=ep(w.from),z=ep(w.to),fs=parts.filter(c=>/^F0[1-7]$/.test(c.id)),ts=parts.filter(c=>/^TB0[1-5]$/.test(c.id)),k=by.get('K1'),ko=pos(p,k,v),x=(Math.max(...fs.map(c=>pos(p,c,v).x+c.w))+Math.min(...ts.map(c=>pos(p,c,v).x)))/2;register(w,[[a[0],a[1]+8],[x,a[1]+8],[x,ko.y+k.h+9],[ko.x+k.w+1.4,ko.y+k.h+9],[ko.x+k.w+1.4,z[1]-8],[z[0],z[1]-8]]);}
 for(const w of ws.filter(w=>w.kind==='wire'&&!w.route?.length&&w.id==='W112')){const a=ep(w.from),z=ep(w.to),k=by.get('K1'),ko=pos(p,k,v),x=ko.x-4,y=z[1]-10;register(w,[[x,a[1]],[x,y],[z[0],y]]);}
 }
 const xs=new Set([0,W,2,W-2]),ys=new Set([0,H,2,H-2]);for(const portal of [...Object.values(p.harnessPorts?.[sid]||{}),...ws.map(w=>wirePortal(p,sid,w)).filter(Boolean)]){if(Number.isFinite(portal.x)&&Number.isFinite(portal.y)){xs.add(portal.x);ys.add(portal.y);}}for(const r of obs){for(const x of [r.x,r.r,r.x-2,r.r+2])if(x>=0&&x<=W)xs.add(x);for(const y of [r.y,r.b,r.y-2,r.b+2])if(y>=0&&y<=H)ys.add(y)}
 for(const path of preferred.values())for(const q of path){xs.add(q[0]);ys.add(q[1]);}
 for(const d of ducts){ys.add((d.y+d.b)/2);xs.add(d.x);xs.add(d.r)}
 for(const w of ws.filter(w=>w.kind==='wire'))for(const e of [w.from,w.to])if(sf(by.get(e.component))===sid)for(const q of ex(e)){xs.add(q[0]);ys.add(q[1])}
 const X=[...xs].sort((a,b)=>a-b),Y=[...ys].sort((a,b)=>a-b),nx=X.length,N=nx*Y.length,ix=new Map(X.map((x,i)=>[x,i])),iy=new Map(Y.map((y,i)=>[y,i])),node=q=>iy.get(q[1])*nx+ix.get(q[0]),point=i=>[X[i%nx],Y[Math.floor(i/nx)]],blocked=new Uint8Array(N),edges=new Uint8Array(N),used=new Map();
 for(let i=0;i<N;i++)blocked[i]=obs.some(r=>inside(point(i),r))?1:0;
 for(let i=0;i<N;i++){if(blocked[i])continue;const a=point(i);if(i%nx+1<nx&&!blocked[i+1]&&clear(a,point(i+1)))edges[i]|=1;if(i+nx<N&&!blocked[i+nx]&&clear(a,point(i+nx)))edges[i]|=2}
 const ek=(a,b)=>Math.min(a,b)*N+Math.max(a,b);
 function search(start,goal,domain,source,target){const A=node(start),B=node(goal);if(!Number.isFinite(A)||!Number.isFinite(B)||blocked[A]||blocked[B])return null;const dist=new Float64Array(N*3);dist.fill(Infinity);const prev=new Int32Array(N*3);prev.fill(-1);const heap=[];
 const push=(n,f)=>{let i=heap.length;heap.push([n,f]);while(i){const k=(i-1)>>1;if(heap[k][1]<=f)break;heap[i]=heap[k];i=k}heap[i]=[n,f]};
 const pop=()=>{const r=heap[0],q=heap.pop();if(heap.length){let i=0;while(i*2+1<heap.length){let k=i*2+1;if(k+1<heap.length&&heap[k+1][1]<heap[k][1])k++;if(heap[k][1]>=q[1])break;heap[i]=heap[k];i=k}heap[i]=q}return r};
 const h=n=>{const a=point(n);return (Math.abs(a[0]-goal[0])+Math.abs(a[1]-goal[1]))*.7};dist[A*3]=0;push(A*3,h(A));let end=-1;
 while(heap.length){const [s,f]=pop(),n=Math.floor(s/3),dir=s%3;if(f>dist[s]+h(n)+1e-7)continue;if(n===B){end=s;break}const opts=[];if(edges[n]&1)opts.push([n+1,1]);if(edges[n]&2)opts.push([n+nx,2]);if(n%nx&&edges[n-1]&1)opts.push([n-1,1]);if(n>=nx&&edges[n-nx]&2)opts.push([n-nx,2]);for(const [m,d] of opts){const a=point(n),b=point(m);if(n===A&&((b[0]-a[0])*(start[0]-source[0])+(b[1]-a[1])*(start[1]-source[1])<0)||m===B&&((b[0]-a[0])*(target[0]-goal[0])+(b[1]-a[1])*(target[1]-goal[1])<0))continue;const len=Math.abs(a[0]-b[0])+Math.abs(a[1]-b[1]),mid=[(a[0]+b[0])/2,(a[1]+b[1])/2],duct=ducts.some(r=>inside(mid,r)),u=used.get(ek(n,m))||[];
 // Penalize the closest approach anywhere on a segment, not just its midpoint.
 // This favors intentional corridors without changing terminal identities or reviewed routes.
 const approach=obs.reduce((nearest,r)=>{
  const dx=a[0]===b[0]?Math.max(r.x-a[0],0,a[0]-r.r):Math.max(r.x-Math.max(a[0],b[0]),0,Math.min(a[0],b[0])-r.r);
  const dy=a[1]===b[1]?Math.max(r.y-a[1],0,a[1]-r.b):Math.max(r.y-Math.max(a[1],b[1]),0,Math.min(a[1],b[1])-r.b);
  return Math.min(nearest,dx+dy);
 },Infinity);
 const edgePenalty=approach<2?1.8:approach<4?.65:approach<6?.18:0;
 const cost=len*(duct?.7:1)+len*edgePenalty+len*u.reduce((a,x)=>a+(x===domain?4:9),0)+reserve.reduce((s,q)=>s+overlap(a,b,q[0],q[1])*12,0)+(dir&&dir!==d?12:0),z=m*3+d,g=dist[s]+cost;if(g+1e-7<dist[z]){dist[z]=g;prev[z]=s;push(z,g+h(m))}}}
 if(end<0)return null;const chain=[];for(let s=end;s>=0;s=prev[s])chain.push(Math.floor(s/3));chain.reverse();return {chain,cost:dist[end],points:chain.map(point)}}
 const result={};
 for(const w of [...ws].sort((a,b)=>Number(!!a.acCandidate)-Number(!!b.acCandidate))){const a=ep(w.from),z=ep(w.to),cross=sf(by.get(w.from.component))!==sf(by.get(w.to.component)),local=sf(by.get(w.from.component))===sid?w.from:w.to;if(!a||!z){result[w.id]={paths:[],unrouted:true};continue}if(cross){
 if(reviewed.has(w.id)){
  const portal=wirePortal(p,sid,w),remote=remoteSurface(p,w,sid);
  result[w.id]={paths:[preferred.get(w.id)],cross:true,unrouted:false,portal:[portal.x,portal.y],remote,selective:true,routeAuthority:'diagram-only reviewed staircase'};continue;
 }
 const remote=remoteSurface(p,w,sid),portal=wirePortal(p,sid,w),q=ep(local),goal=portal&&Number.isFinite(portal.x)&&Number.isFinite(portal.y)?[portal.x,portal.y]:null,manual=w.surfaceRoutes?.[sid]||[];
 if(!goal||!bound(goal)){result[w.id]={paths:[[q]],cross:true,unrouted:true,reason:'Cross-surface transition port is missing or outside surface bounds'};continue}
 if(w.harnessId==='H-VFD-HMI-01'&&!manual.length){const u=ex(local).filter(a=>a[0]>q[0]&&a[1]===q[1])[0];if(u){const points=[u,[goal[0],u[1]],goal];const path=points.slice(1).every((z,i)=>clear(points[i],z))&&clean([q,...points]);if(path){result[w.id]={paths:[path],cross:true,unrouted:false,portal:goal,remote,routeAuthority:'diagram-only shared keypad cable corridor'};continue;}}}
 let best=null;const laneIndex=Math.abs([...w.id].reduce((n,c)=>n+c.charCodeAt(0),0))%7;
 const perimeter=[goal[1],...ducts.map(d=>(d.y+d.b)/2+laneIndex-3),Math.max(2,Math.min(16,4+laneIndex*1.5)),Math.max(2,H-4-laneIndex*1.5)];
 for(const u of ex(local)){
  const candidateX=[...new Set([2,W-2,...obs.flatMap(r=>[r.x-2,r.r+2])].filter(x=>x>=2&&x<=W-2))].sort((x,y)=>Math.abs(x-u[0])-Math.abs(y-u[0])).slice(0,32);
  const options=manual.length?[[u,...manual,goal]]:[
   [u,[goal[0],u[1]],goal],[u,[u[0],goal[1]],goal],
   ...perimeter.map(y=>[u,[u[0],y],[goal[0],y],goal]),
   ...candidateX.flatMap(x=>perimeter.map(y=>[u,[x,u[1]],[x,y],[goal[0],y],goal])),
   [u,[W-2,u[1]],[W-2,goal[1]],goal],
   [u,[2,u[1]],[2,goal[1]],[goal[0],goal[1]]]
  ];
  for(const points of options){if(!points.slice(1).every((point,i)=>clear(points[i],point)))continue;const path=clean([q,...points]);if(!path)continue;
   const cost=path.slice(1).reduce((n,z,i)=>n+Math.abs(z[0]-path[i][0])+Math.abs(z[1]-path[i][1])+reserve.reduce((s,q)=>s+overlap(path[i],z,q[0],q[1])*12,0),0)+path.length*8;
   if(!best||cost<best.cost)best={paths:[path],cost};
  }
 }
 if(!best&&!manual.length){for(const u of ex(local)){const qpath=search(u,goal,w.domain,q,goal);if(!qpath)continue;const path=clean([q,...qpath.points]);if(path&&(!best||qpath.cost<best.cost))best={paths:[path],cost:qpath.cost};}}
 if(best){reserve.push(...best.paths[0].slice(1).map((b,i)=>[best.paths[0][i],b]));result[w.id]={paths:best.paths,cross:true,unrouted:false,portal:goal,remote,routeAuthority:manual.length?'manual':'diagram-only bounded corridor'};continue}
 result[w.id]={paths:[[q],[goal]],cross:true,unrouted:true,portal:goal,remote,reason:manual.length?'Cross-surface waypoints obstructed or non-orthogonal':'No clear route to transition port'};continue
}if(w.kind!=='wire'){const sigBridge=w.kind==='bridge'&&w.id.startsWith('B-SIG-0V-')&&[w.from,w.to].every(e=>/^SIG[1-4]$/.test(e.component)&&e.pin==='0V.out');const pts=sigBridge&&a[1]===z[1]? [a,[a[0],a[1]+3],[z[0],z[1]+3],z]:[a,z];result[w.id]={paths:[pts],internal:true,unrouted:false};continue}
 if(preferred.has(w.id)){const driverSupplyLeft=!!(p.diagramRouting?.driverSupplyCorridor?.enabled&&p.diagramRouting.driverSupplyCorridor.side==='left'&&/^W00[235689]$/.test(w.id));result[w.id]={paths:[preferred.get(w.id)],lane:true,...(driverSupplyLeft?{driverSupplyLeft:true,routeAuthority:'proposed shared left-side driver supply corridor'}:{}),...(reviewed.has(w.id)?{selective:true,routeAuthority:'diagram-only reviewed staircase'}:{})};continue}
 const aa=ex(w.from),bb=ex(w.to);if(w.route?.length){let best=null;for(const u of aa)for(const v of bb){const q=[u,...w.route,v];if(q.slice(1).every((x,i)=>clear(q[i],x)))best=clean([a,...q,z])}result[w.id]=best?{paths:[best]}:{paths:[[a],[z]],unrouted:true,reason:'Manual waypoints obstructed or non-orthogonal'};continue}
 let best=null;for(const u of aa)for(const v of bb){const r=search(u,v,w.domain,a,z);if(!r)continue;const cost=r.cost+Math.abs(a[0]-u[0])+Math.abs(a[1]-u[1])+Math.abs(z[0]-v[0])+Math.abs(z[1]-v[1]);if(!best||cost<best.cost)best={...r,cost}}
 if(best){for(let i=1;i<best.chain.length;i++){const k=ek(best.chain[i-1],best.chain[i]);if(!used.has(k))used.set(k,[]);used.get(k).push(w.domain)}const pts=clean([a,...best.points,z]);if(pts&&new Set(pts.map(q=>q.join(','))).size===pts.length){result[w.id]={paths:[pts]};continue}}
 result[w.id]={paths:[[a],[z]],unrouted:true,reason:'No unobstructed route from terminal exits'};
 }
 // Only the proposed backplate profile is eligible. The original batch is a frozen
 // baseline: manual waypoints, other surfaces and unrelated wires cannot be rerouted.
 if(p.diagramRouting?.surface===sid&&p.diagramRouting.view===v&&showPlanned){
  const originalResults={...result};
  for(const w of ws){
   if(reviewed.has(w.id)||!remoteSurface(p,w,sid))continue;
   const q=p.diagramRouting.routes?.[w.id],old=result[w.id];
   if(![w.from,w.to].every((e,i)=>e.component===p.diagramRouting.endpoints?.[w.id]?.[i]?.component&&e.pin===p.diagramRouting.endpoints?.[w.id]?.[i]?.pin)||w.kind!=='wire'||w.route?.length||w.surfaceRoutes?.[sid]?.length||!old||old.unrouted||!Array.isArray(q)||q.length<2||!q.every(a=>Array.isArray(a)&&a.length===2&&a.every(Number.isFinite)&&bound(a)))continue;
   const original=old.paths[0],a=original[0],z=original.at(-1),cross=old.cross;
   const local=sf(by.get(w.from.component))===sid?w.from:w.to;
   const start=ex(local),end=cross?[z]:ex(w.to);
   const on=(a,b,c)=> (a[0]===b[0]&&c[0]===a[0]&&c[1]>=Math.min(a[1],b[1])&&c[1]<=Math.max(a[1],b[1]))||(a[1]===b[1]&&c[1]===a[1]&&c[0]>=Math.min(a[0],b[0])&&c[0]<=Math.max(a[0],b[0]));
   const valid=path=>{
    if(!path||path.length<2||!path.every(bound)||path.some((b,i)=>i&&b[0]!==path[i-1][0]&&b[1]!==path[i-1][1]))return false;
    return start.some(u=>end.some(t=>on(a,path[1],u)&&on(path.at(-2),z,t)&&[u,...path.slice(1,-1),t].every((b,i,pts)=>!i||clear(pts[i-1],b))));
   };
   let chosen=null;
   if(same(a,q[0])&&same(z,q.at(-1))&&valid(q))chosen=q;
   // Retain the middle of the reviewed path and reconnect moved ends through
   // their current terminal exits. Only short edits at either end are tried.
   if(!chosen&&q.length>=3){
    const candidates=[];
    const joins=(u,v)=>[[u,[u[0],v[1]],v],[u,[v[0],u[1]],v]];
    for(let left=1;left<=Math.min(3,q.length-2);left++)
     for(let right=q.length-2;right>=Math.max(left,q.length-4);right--)
      for(const u of start)for(const t of end)
       for(const first of joins(u,q[left]))for(const last of joins(q[right],t)){
        const path=clean([a,...first,...q.slice(left+1,right+1),...last,z]);
        if(!valid(path))continue;
        const length=path.slice(1).reduce((n,b,i)=>n+Math.abs(b[0]-path[i][0])+Math.abs(b[1]-path[i][1]),0);
        candidates.push({path,score:(left+q.length-1-right)*100+length+path.length*2});
       }
    candidates.sort((a,b)=>a.score-b.score);
    chosen=candidates[0]?.path||null;
   }
   if(!chosen)continue;
   result[w.id]={...old,paths:[chosen],selective:true,routeAuthority:'diagram-only reviewed staircase'};
  }
  // A later manual edit or fallback may occupy a reviewed lane. Reject only
  // the affected override; never displace the locked route. Tiny co-terminal
  // exit/portal stubs are tolerated within the existing endpoint marker.
  let changed=true;while(changed){changed=false;for(const [id,r] of Object.entries(result)){
   if(!r.selective||reviewed.has(id))continue;const q=r.paths[0];
   const conflict=Object.entries(result).some(([key,other])=>{
    if(key===id||other.internal||other.unrouted)return false;
    return other.paths.some(path=>q.slice(1).some((b,i)=>path.slice(1).some((d,j)=>{
     const a=q[i],c=path[j],n=overlap(a,b,c,d);if(n<1e-7)return false;
     const common=[q[0],q.at(-1)].find(e=>same(e,path[0])||same(e,path.at(-1)));
     const near=e=>Math.abs(e[0]-common[0])+Math.abs(e[1]-common[1])<=3;
     return !common||n>3||!([a,b].some(near)&&[c,d].some(near));
    })));
   });
   if(conflict){result[id]=originalResults[id];changed=true;}
  }}
 }return result;
}


// The proposed drawing can use compact symbols without modifying recorded
// dimensions, pin coordinates, or physical attachment offsets.
function projectSchematic(p,view='planned'){
 if(view!=='planned'||p._schematicProjected||!p.schematicRouting?.enabled)return p;
 const components=p.components.map(c=>{
  const scale=Number.isFinite(c.plannedSchematicScaleY)&&c.plannedSchematicScaleY>0?c.plannedSchematicScaleY:1;
  const parent=c.attachedTo&&p.components.find(a=>a.id===c.attachedTo);
  const parentScale=parent?.plannedSchematicScaleY||1;
  return {...c,h:c.h*scale,pins:c.pins.map(t=>({...t,y:t.y*scale})),
   ...(c.attachmentOffset?{attachmentOffset:{...c.attachmentOffset,y:c.attachmentOffset.y*parentScale}}:{})};
 });
 return {...p,components,_schematicProjected:true};
}
function migrateSchematicLayout(q,seed){
 if((q.schematicLayoutRevision||0)>=1)return q;
 const old={"F01":{"x":25,"y":116},"F02":{"x":37,"y":116},"F03":{"x":49,"y":116},"F04":{"x":61,"y":116},"F05":{"x":73,"y":116},"F06":{"x":85,"y":116},"F07":{"x":97,"y":116},"TB01":{"x":26.67,"y":196},"TB02":{"x":38.67,"y":196},"TB03":{"x":50.67,"y":196},"TB04":{"x":61.67,"y":196},"TB05":{"x":73.67,"y":196},"TB06":{"x":85.67,"y":196},"PE-SIG":{"x":167,"y":397},"SIG1":{"x":184,"y":397},"SIG2":{"x":195,"y":397},"SIG3":{"x":206,"y":397},"SIG4":{"x":217,"y":397},"SIG5":{"x":228,"y":397},"SIG6":{"x":239,"y":397},"CTRL1":{"x":253,"y":376},"KR01":{"x":350,"y":378},"KR02":{"x":369,"y":378},"KR03":{"x":388,"y":378},"RAIL2A":{"x":18,"y":133.5}};
 const by=(p,id)=>p.components.find(c=>c.id===id);
 for(const [id,prev] of Object.entries(old)){
  const c=by(q,id),s=by(seed,id),a=c&&(c.plannedPosition||c),z=s&&(s.plannedPosition||s);
  if(!c||!s||c.placementVerified||c.plannedSchematicScaleY||
    !((a.x===prev.x&&a.y===prev.y)||(a.x===z.x&&a.y===z.y))){
   q.schematicLayoutConflict='Custom placement retained; review compact schematic layout manually.';return q;
  }
 }
 for(const id of Object.keys(old)){
  const c=by(q,id),s=by(seed,id);
  c.plannedPosition={...(s.plannedPosition||{x:s.x,y:s.y})};
  if(s.plannedSchematicScaleY)c.plannedSchematicScaleY=s.plannedSchematicScaleY;
 }
 q.schematicRouting={...seed.schematicRouting};q.schematicLayoutRevision=1;
 delete q.schematicLayoutConflict;return q;
}
const fanout=(()=>{
 const R={pos,hits,overlap,clean};
const eq=(a,b)=>Math.abs(a[0]-b[0])<1e-6&&Math.abs(a[1]-b[1])<1e-6;
const dist=(a,b)=>Math.abs(a[0]-b[0])+Math.abs(a[1]-b[1]);

const direction=(a,b)=>[Math.sign(b[0]-a[0]),Math.sign(b[1]-a[1])];
const at=(a,d,n)=>[a[0]+d[0]*n,a[1]+d[1]*n];
function fanout(p,sid,view,show,base){
 const out={...base},by=new Map(p.components.map(c=>[c.id,c]));
 const b=sid==='backplate'?p.cabinet:p.surfaces.find(s=>s.id===sid);
 const obs=p.components.filter(c=>(c.surface||'backplate')===sid&&c.status!=='removed'&&c.placementState!=='unplaced'&&!['rail','duct','label'].includes(c.kind)).map(c=>{const o=R.pos(p,c,view);return {id:c.id,x:o.x-.7,y:o.y-.7,r:o.x+c.w+.7,b:o.y+c.h+.7}});
 const wires=p.connections.filter(w=>w.kind==='wire'&&!w.route?.length&&!w.surfaceRoutes?.[sid]?.length&&base[w.id]&&!base[w.id].driverSupplyLeft&&!/reviewed|manual/i.test(base[w.id].routeAuthority||'')&&!base[w.id].unrouted&&base[w.id].paths[0]?.length>=2);
 const reserved=[],stats={routed:0,retained:0};
 for(const w of p.connections){const b=base[w.id];if(!b||b.unrouted||(!w.route?.length&&!w.surfaceRoutes?.[sid]?.length&&!/reviewed|manual/i.test(b.routeAuthority||'')))continue;for(const q of b.paths)for(let i=1;i<q.length;i++)reserved.push([q[i-1],q[i]]);}
 const bounded=a=>a[0]>=0&&a[1]>=0&&a[0]<=b.width&&a[1]<=b.height;
 const hits=(a,z,r)=>R.hits(a,z,r);
 function owner(e){const c=by.get(e.component),ids=new Set([c.id]);let t=c;while(t.attachedTo&&by.has(t.attachedTo)){t=by.get(t.attachedTo);ids.add(t.id)}return ids}
 function leads(a,next,e,idx,tight=false){
  const d=direction(a,next),n=[-d[1],d[0]],own=owner(e);
  if(Math.abs(d[0])+Math.abs(d[1])!==1)return [];
  let exit=0;
  for(const r of obs.filter(r=>own.has(r.id))){
   if(d[0]&&a[1]>=r.y&&a[1]<=r.b)exit=Math.max(exit,d[0]>0?r.r-a[0]:a[0]-r.x);
   if(d[1]&&a[0]>=r.x&&a[0]<=r.r)exit=Math.max(exit,d[1]>0?r.b-a[1]:a[1]-r.y);
  }
  const options=[];
  for(const extra of (tight?[1.3,2,3]:[4+(idx%3)*1.5,8,11]))for(const sign of [idx%2?1:-1,idx%2?-1:1]){
   const u=at(a,d,exit+extra),v=at(u,n,sign*(tight?1.5:2.5+(idx%3)));
   if(!bounded(u)||!bounded(v)||obs.some(r=>!own.has(r.id)&&hits(a,u,r))||obs.some(r=>hits(u,v,r)))continue;
   options.push([a,u,v]);
  }
  return options;
 }
 function middle(u,v,q){
  const paths=[[u,[u[0],v[1]],v],[u,[v[0],u[1]],v]];
  const xs=new Set([(u[0]+v[0])/2,u[0]-5,u[0]+5,v[0]-5,v[0]+5,...q.map(a=>a[0])]);
  const ys=new Set([(u[1]+v[1])/2,u[1]-5,u[1]+5,v[1]-5,v[1]+5,...q.map(a=>a[1])]);
  const near=(x,y,r)=>Math.abs(x-r)-Math.abs(y-r);
  for(const r of obs){xs.add(r.x-1.5);xs.add(r.r+1.5);ys.add(r.y-1.5);ys.add(r.b+1.5)}
  const X=[...xs].filter(x=>x>=0&&x<=b.width).sort((x,y)=>near(x,y,(u[0]+v[0])/2)).slice(0,9);
  const Y=[...ys].filter(y=>y>=0&&y<=b.height).sort((x,y)=>near(x,y,(u[1]+v[1])/2)).slice(0,9);
  for(const x of X)paths.push([u,[x,u[1]],[x,v[1]],v]);
  for(const y of Y)paths.push([u,[u[0],y],[v[0],y],v]);
  return paths;
 }
 function distanceToPath(a,q){let best=Infinity;for(let i=1;i<q.length;i++){let u=q[i-1],v=q[i];if(u[0]===v[0])best=Math.min(best,Math.abs(a[0]-u[0])+Math.max(Math.min(u[1],v[1])-a[1],0,a[1]-Math.max(u[1],v[1])));else if(u[1]===v[1])best=Math.min(best,Math.abs(a[1]-u[1])+Math.max(Math.min(u[0],v[0])-a[0],0,a[0]-Math.max(u[0],v[0])))}return best}
 for(const [idx,w] of wires.sort((a,b)=>a.id.localeCompare(b.id)).entries()){
  const r=base[w.id],q=r.paths[0],a=q[0],z=q.at(-1),cross=!!r.cross;
  const local=cross?([w.from,w.to].find(e=>(by.get(e.component)?.surface||'backplate')===sid)):w.from;
  if(!local){stats.retained++;continue}
  let starts=leads(a,q[1],local,idx),ends=cross?[[z]]:leads(z,q.at(-2),w.to,idx+1);
  if(!starts.length)starts=leads(a,q[1],local,idx,true);
  if(!ends.length&&!cross)ends=leads(z,q.at(-2),w.to,idx+1,true);
  let best=null,cost=Infinity;
  for(const first of starts)for(const last of ends){
   const u=first.at(-1),v=last.at(-1);
   for(const mid of middle(u,v,q)){
    const raw=[...first,...mid.slice(1),...last.slice(0,-1).reverse()];
    const path=R.clean(raw);if(!path||path.length<4||!path.every(bounded))continue;
    const d1=direction(path[0],path[1]),d0=direction(a,q[1]);if(!eq(d1,d0)||dist(path[0],path[1])<dist(a,first[1])-1e-5)continue;
    if(!cross){const dl=direction(path.at(-1),path.at(-2)),dr=direction(z,q.at(-2));if(!eq(dl,dr)||dist(path.at(-1),path.at(-2))<dist(z,last[1])-1e-5)continue}
    let ok=true,score=(path.length-2)*4;
    for(let i=1;i<path.length;i++){
     const x=path[i-1],y=path[i],ignore=new Set();
     if(i===1)for(const id of owner(local))ignore.add(id);
     if(i===path.length-1&&!cross)for(const id of owner(w.to))ignore.add(id);
     if(obs.some(o=>!ignore.has(o.id)&&hits(x,y,o))){ok=false;break}
     const len=dist(x,y);score+=len+Math.min(30,distanceToPath([(x[0]+y[0])/2,(x[1]+y[1])/2],q))*.6;
     for(const [c,d] of reserved)score+=overlap(x,y,c,d)*35;
    }
    if(ok&&score<cost){best=path;cost=score}
   }
  }
  // Preserve the original obstacle-avoiding middle when the direct
  // channel candidates cannot get around a PSU, controller or driver.
  if(!best&&q.length>2){
   const elbow=(u,v)=>[[u,[u[0],v[1]],v],[u,[v[0],u[1]],v]];
   for(const first of starts)for(const last of ends){
    const u=first.at(-1),v=last.at(-1);
    for(let i=1;i<q.length-1;i++)for(let j=i;j<q.length-1;j++)
     for(const left of elbow(u,q[i]))for(const right of elbow(q[j],v)){
      const raw=[...first,...left.slice(1),...q.slice(i+1,j+1),...right.slice(1),...last.slice(0,-1).reverse()];
      const path=R.clean(raw);if(!path||path.length<4||!path.every(bounded))continue;
      if(!eq(direction(path[0],path[1]),direction(a,q[1]))||dist(path[0],path[1])<dist(a,first[1])-1e-5)continue;
      if(!cross&&(!eq(direction(path.at(-1),path.at(-2)),direction(z,q.at(-2)))||dist(path.at(-1),path.at(-2))<dist(z,last[1])-1e-5))continue;
      let ok=true,score=(path.length-2)*4;
      for(let k=1;k<path.length;k++){
       const x=path[k-1],y=path[k],ignore=new Set();
       if(k===1)for(const id of owner(local))ignore.add(id);
       if(k===path.length-1&&!cross)for(const id of owner(w.to))ignore.add(id);
       if(obs.some(o=>!ignore.has(o.id)&&hits(x,y,o))){ok=false;break}
       score+=dist(x,y);
       for(const [c,d] of reserved)score+=overlap(x,y,c,d)*35;
      }
      if(ok&&score<cost){best=path;cost=score}
     }
   }
  }
  if(best){out[w.id]={...r,paths:[best],selective:true,routeAuthority:'schematic fan-out preview'};stats.routed++;}
  else{stats.retained++;best=q;}
  for(let i=1;i<best.length;i++)reserved.push([best[i-1],best[i]]);
 }

 return out;
}

return fanout;})();

function batch(p,sid,v='planned',showPlanned=v==='planned'){
 const q=projectSchematic(p,v),base=baseBatch(q,sid,v,showPlanned);
 return v==='planned'&&showPlanned&&q.schematicRouting?.enabled?fanout(q,sid,v,showPlanned,base):base;
}

// Independent intersections are displayed as gaps in the selected conductor,
 // never as added electrical junctions. The underlying route and length stay intact.
function displayPath(id,routing,X=x=>x,Y=y=>y){
 const r=routing[id],q=r?.paths[0]||[],out=[];
 if(!q.length)return '';
 const M=a=>'M'+X(a[0])+' '+Y(a[1]),L=a=>'L'+X(a[0])+' '+Y(a[1]);
 out.push(M(q[0]));
 for(let i=1;i<q.length;i++){
  const a=q[i-1],b=q[i],h=a[1]===b[1],axis=h?0:1,other=1-axis,dir=Math.sign(b[axis]-a[axis]),len=Math.abs(b[axis]-a[axis]),cuts=[];
  if(r.selective&&len>4)for(const [key,v] of Object.entries(routing)){
   if(key===id||v.internal||v.unrouted||(v.selective&&key<id))continue;
   for(const p of v.paths)for(let j=1;j<p.length;j++){
    const c=p[j-1],d=p[j];if(c[axis]!==d[axis]||c[other]===d[other])continue;
    const t=(c[axis]-a[axis])*dir;
    if(t>2&&t<len-2&&a[other]>Math.min(c[other],d[other])+0.1&&a[other]<Math.max(c[other],d[other])-0.1)cuts.push(t);
   }
  }
  const at=t=>h?[a[0]+dir*t,a[1]]:[a[0],a[1]+dir*t];
  let last=0;for(const t of [...new Set(cuts)].sort((a,b)=>a-b)){const lo=Math.max(last,t-1.4),hi=Math.min(len,t+1.4);if(hi<=last)continue;if(lo>last)out.push(L(at(lo)));out.push(M(at(hi)));last=hi;}
  out.push(L(b));
 }return out.join(' ');
}
// Place a marker next to (not on) its route, with conservative rectangular
// collision tests against device footprints, terminal texts and visible paths.
// Place readable terminal labels outside device bodies. Every terminal remains
// selectable even when the current zoom cannot accommodate its text.
function terminalLabels(parts, position, requested, bounds, unit=1) {
 const boxes=parts.filter(c=>!['rail','duct','label'].includes(c.kind)).map(c=>{
  const o=position(c);return {x:o.x-1,y:o.y-1,r:o.x+c.w+1,b:o.y+c.h+1};
 });
 const placed=[],occupied=boxes.slice(),gap=1.2*unit,h=6.8*unit;
 const intersects=(a,b)=>a.x<b.r&&a.r>b.x&&a.y<b.b&&a.b>b.y;
 for(const {c,t} of requested){
  const o=position(c),x=o.x+t.x,y=o.y+t.y,w=Math.max(8,String(t.id).length*3.5+3)*unit;
  const sides=[['left',-1,0],['right',1,0],['top',0,-1],['bottom',0,1]];
  sides.sort((a,b)=>{
   const distance=d=>d[0]==='left'?t.x:d[0]==='right'?c.w-t.x:d[0]==='top'?t.y:c.h-t.y;
   return distance(a)-distance(b);
  });
  let found=null;
  for(const offset of [0,4,8,14,22,32,46,64,90]){
   placement: for(const [side,dx,dy] of sides)for(const shift of [0,-1,1,-2,2,-3,3]){
    const cx=x+dx*(w/2+gap+offset*unit)+(dy?shift*(w+gap):0);
    const cy=y+dy*(h/2+gap+offset*unit)+(dx?shift*(h+gap):0);
    const box={x:cx-w/2,y:cy-h/2,r:cx+w/2,b:cy+h/2};
    if(box.x<bounds.x||box.y<bounds.y||box.r>bounds.r||box.b>bounds.b||occupied.some(b=>intersects(b,box)))continue;
    found={component:c.id,pin:t.id,x:cx,y:cy,box,anchor:[x,y],leader:offset>0||shift!==0||side==='top'||side==='bottom'};
    occupied.push(box);placed.push(found);break placement;
   }
   if(found)break;
  }
 }
 return placed;
}
function labelBox(routing,id,marker,reserved,limits,unit=1){
 const r=routing[id],q=r?.paths[0]||[],w=Math.max(38,marker.length*8+12)*unit,h=18*unit;
 const lines=Object.values(routing).filter(v=>!v.internal&&!v.unrouted).flatMap(v=>v.paths.flatMap(p=>p.slice(1).map((b,i)=>[p[i],b])));
 const seg=q.slice(1).map((b,i)=>({a:q[i],b,len:Math.hypot(b[0]-q[i][0],b[1]-q[i][1])})).sort((a,b)=>b.len-a.len);
 const intersects=(a,b)=>a.x<b.r&&a.r>b.x&&a.y<b.b&&a.b>b.y;
 for(const offset of [1.5,3,5,8,12,18,25,35,48])for(const s of seg)for(const t of [.5,.25,.75,.15,.85,.35,.65,.05,.95])for(const side of [-1,1]){
  const hseg=s.a[1]===s.b[1],cx=s.a[0]+(s.b[0]-s.a[0])*t+(hseg?0:side*(w/2+offset)),cy=s.a[1]+(s.b[1]-s.a[1])*t+(hseg?side*(h/2+offset):0);
  const box={x:cx-w/2,y:cy-h/2,r:cx+w/2,b:cy+h/2};
  if(box.x<limits.x||box.r>limits.r||box.y<limits.y||box.b>limits.b||reserved.some(a=>intersects(a,box))||lines.some(([a,b])=>hits(a,b,{x:box.x-.4,y:box.y-.4,r:box.r+.4,b:box.b+.4})))continue;
  reserved.push(box);return {x:cx,y:cy,w,h,anchor:[s.a[0]+(s.b[0]-s.a[0])*t,s.a[1]+(s.b[1]-s.a[1])*t],leader:offset>3};
 }return null;
}

// Migrate only the untouched baseline. Never silently replace a user-edited return network.
function migrateSigGround(q){
 if((q.sigGroundRevision||0)>=1)return q;
 const baseline=[{"id":"W051","from":{"component":"J-LIM-X","pin":"2"},"to":{"component":"SIG1","pin":"0V.in"},"domain":"signal","kind":"wire","status":"planned","color":"#60a5fa","gauge":"","label":"W051","notes":"Proposed passive dry-contact NC topology; connector numbering, GRBL input configuration and wiring unverified.","route":[],"conductorColor":"unknown","conductorColorStatus":"unknown"},{"id":"W052","from":{"component":"SIG1","pin":"0V.in"},"to":{"component":"SIG1","pin":"0V.out"},"domain":"signal","kind":"internal","status":"planned","color":"#60a5fa","gauge":"","label":"W052","notes":"Expected through terminal; verify.","route":[],"conductorColor":"unknown","conductorColorStatus":"unknown"},{"id":"W053","from":{"component":"SIG1","pin":"0V.out"},"to":{"component":"CTRL1","pin":"SIG-GND"},"domain":"signal","kind":"wire","status":"planned","color":"#60a5fa","gauge":"","label":"W053","notes":"Proposed passive dry-contact NC topology; connector numbering, GRBL input configuration and wiring unverified.","route":[],"conductorColor":"unknown","conductorColorStatus":"unknown"},{"id":"W070","from":{"component":"J-LIM-Y","pin":"2"},"to":{"component":"SIG2","pin":"0V.in"},"domain":"signal","kind":"wire","status":"planned","color":"#60a5fa","gauge":"","label":"W070","notes":"Proposed passive dry-contact NC topology; connector numbering, GRBL input configuration and wiring unverified.","route":[],"conductorColor":"unknown","conductorColorStatus":"unknown"},{"id":"W071","from":{"component":"SIG2","pin":"0V.in"},"to":{"component":"SIG2","pin":"0V.out"},"domain":"signal","kind":"internal","status":"planned","color":"#60a5fa","gauge":"","label":"W071","notes":"Expected through terminal; verify.","route":[],"conductorColor":"unknown","conductorColorStatus":"unknown"},{"id":"W072","from":{"component":"SIG2","pin":"0V.out"},"to":{"component":"CTRL1","pin":"SIG-GND"},"domain":"signal","kind":"wire","status":"planned","color":"#60a5fa","gauge":"","label":"W072","notes":"Proposed passive dry-contact NC topology; connector numbering, GRBL input configuration and wiring unverified.","route":[],"conductorColor":"unknown","conductorColorStatus":"unknown"},{"id":"W087","from":{"component":"J-LIM-Z","pin":"2"},"to":{"component":"SIG3","pin":"0V.in"},"domain":"signal","kind":"wire","status":"planned","color":"#60a5fa","gauge":"","label":"W087","notes":"Proposed passive dry-contact NC topology; connector numbering, GRBL input configuration and wiring unverified.","route":[],"conductorColor":"unknown","conductorColorStatus":"unknown"},{"id":"W088","from":{"component":"SIG3","pin":"0V.in"},"to":{"component":"SIG3","pin":"0V.out"},"domain":"signal","kind":"internal","status":"planned","color":"#60a5fa","gauge":"","label":"W088","notes":"Expected through terminal; verify.","route":[],"conductorColor":"unknown","conductorColorStatus":"unknown"},{"id":"W089","from":{"component":"SIG3","pin":"0V.out"},"to":{"component":"CTRL1","pin":"SIG-GND"},"domain":"signal","kind":"wire","status":"planned","color":"#60a5fa","gauge":"","label":"W089","notes":"Proposed passive dry-contact NC topology; connector numbering, GRBL input configuration and wiring unverified.","route":[],"conductorColor":"unknown","conductorColorStatus":"unknown"},{"id":"W102","from":{"component":"J-PROBE","pin":"2"},"to":{"component":"SIG4","pin":"0V.in"},"domain":"signal","kind":"wire","status":"planned","color":"#60a5fa","gauge":"","label":"W102","notes":"Proposed probe path; verify actual interface.","route":[],"conductorColor":"unknown","conductorColorStatus":"unknown"},{"id":"W103","from":{"component":"SIG4","pin":"0V.out"},"to":{"component":"CTRL1","pin":"SIG-GND"},"domain":"signal","kind":"wire","status":"planned","color":"#60a5fa","gauge":"","label":"W103","notes":"Proposed probe path; verify actual interface.","route":[],"conductorColor":"unknown","conductorColorStatus":"unknown"},{"id":"W105","from":{"component":"SIG4","pin":"0V.in"},"to":{"component":"SIG4","pin":"0V.out"},"domain":"signal","kind":"internal","status":"planned","color":"#60a5fa","gauge":"","label":"W105","notes":"Expected through terminal; verify.","route":[],"conductorColor":"unknown","conductorColorStatus":"unknown"}];
 const baselineSignals=[{"id":"W043","from":{"component":"CTRL1","pin":"Xlim"},"to":{"component":"SIG1","pin":"SIG.out"},"domain":"signal","kind":"wire","status":"planned","color":"#60a5fa","gauge":"","label":"W043","notes":"Proposed passive dry-contact NC topology; connector numbering, GRBL input configuration and wiring unverified.","route":[],"conductorColor":"unknown","conductorColorStatus":"unknown"},{"id":"W062","from":{"component":"CTRL1","pin":"Ylim"},"to":{"component":"SIG2","pin":"SIG.out"},"domain":"signal","kind":"wire","status":"planned","color":"#60a5fa","gauge":"","label":"W062","notes":"Proposed passive dry-contact NC topology; connector numbering, GRBL input configuration and wiring unverified.","route":[],"conductorColor":"unknown","conductorColorStatus":"unknown"},{"id":"W081","from":{"component":"CTRL1","pin":"Zlim"},"to":{"component":"SIG3","pin":"SIG.out"},"domain":"signal","kind":"wire","status":"planned","color":"#60a5fa","gauge":"","label":"W081","notes":"Proposed passive dry-contact NC topology; connector numbering, GRBL input configuration and wiring unverified.","route":[],"conductorColor":"unknown","conductorColorStatus":"unknown"},{"id":"W098","from":{"component":"CTRL1","pin":"Probe"},"to":{"component":"SIG4","pin":"SIG.out"},"domain":"signal","kind":"wire","status":"planned","color":"#60a5fa","gauge":"","label":"W098","notes":"Proposed probe path; verify actual interface.","route":[],"conductorColor":"unknown","conductorColorStatus":"unknown"}];
 const replacement=[{"id":"W103","from":{"component":"SIG4","pin":"0V.out"},"to":{"component":"CTRL1","pin":"SIG-GND"},"domain":"signal","kind":"wire","status":"planned","color":"#94a3b8","gauge":"","label":"W103","notes":"Proposed common passive-input signal ground only; verify controller SIG-GND continuity, probe return compatibility, jumper fit and ratings before installation. Not PE, PSU return, isolated/differential return or VFD common. Single controller feed at SIG4; retain service slack.","route":[],"conductorColor":"black","conductorColorStatus":"proposed"},{"id":"B-SIG-0V-1","from":{"component":"SIG1","pin":"0V.out"},"to":{"component":"SIG2","pin":"0V.out"},"domain":"signal","kind":"bridge","status":"planned","color":"#94a3b8","gauge":"","label":"B-SIG-0V-1","notes":"Proposed common passive-input signal ground only; verify controller SIG-GND continuity, probe return compatibility, jumper fit and ratings before installation. Not PE, PSU return, isolated/differential return or VFD common.","route":[],"conductorColor":"unknown","conductorColorStatus":"unknown"},{"id":"B-SIG-0V-2","from":{"component":"SIG2","pin":"0V.out"},"to":{"component":"SIG3","pin":"0V.out"},"domain":"signal","kind":"bridge","status":"planned","color":"#94a3b8","gauge":"","label":"B-SIG-0V-2","notes":"Proposed common passive-input signal ground only; verify controller SIG-GND continuity, probe return compatibility, jumper fit and ratings before installation. Not PE, PSU return, isolated/differential return or VFD common.","route":[],"conductorColor":"unknown","conductorColorStatus":"unknown"},{"id":"B-SIG-0V-3","from":{"component":"SIG3","pin":"0V.out"},"to":{"component":"SIG4","pin":"0V.out"},"domain":"signal","kind":"bridge","status":"planned","color":"#94a3b8","gauge":"","label":"B-SIG-0V-3","notes":"Proposed common passive-input signal ground only; verify controller SIG-GND continuity, probe return compatibility, jumper fit and ratings before installation. Not PE, PSU return, isolated/differential return or VFD common.","route":[],"conductorColor":"unknown","conductorColorStatus":"unknown"}];
 const decision={"id":"D15-SIG-GND","status":"planned","text":"SIG1–SIG4 X/Y/Z/probe: three proposed 0V.out bridges and one SIG4-to-CTRL1 SIG-GND feed (W103). Four individual signal wires; SIG5/SIG6 remain unassigned. Proposed common passive-input signal ground only; verify controller SIG-GND continuity, probe return compatibility, jumper fit and ratings before installation. Not PE, PSU return, isolated/differential return or VFD common."};
 const relevant=w=>[w.from,w.to].some(e=>e.component==='CTRL1'&&e.pin==='SIG-GND'||/^SIG[1-4]$/.test(e.component)&&e.pin.startsWith('0V.'));
 const same=(a,b)=>a&&Object.keys(b).every(k=>JSON.stringify(a[k])===JSON.stringify(b[k]))&&Object.keys(a).length===Object.keys(b).length;
 const current=q.connections.filter(relevant);
 const endpoints=replacement.every(w=>[w.from,w.to].every(e=>q.components.some(c=>c.id===e.component&&c.status!=='removed'&&c.pins.some(t=>t.id===e.pin))));
 const ok=endpoints&&current.length===baseline.length&&baseline.every(w=>same(current.find(x=>x.id===w.id),w))&&!q.connections.some(w=>w.id.startsWith('B-SIG-0V-'));
 if(!ok){q.sigGroundMigrationConflict='SIG ground topology differs from repository baseline; existing wiring retained. Review the common-return proposal before applying.';return q;}
 q.connections=q.connections.filter(w=>!["W053","W072","W089","W103"].includes(w.id));
 q.connections.push(...JSON.parse(JSON.stringify(replacement)));
 for(const s of baselineSignals){const w=q.connections.find(x=>x.id===s.id);if(same(w,s)){w.conductorColor='blue';w.conductorColorStatus='proposed';}}
 q.decisions=q.decisions||[];if(!q.decisions.some(d=>d.id===decision.id))q.decisions.push(JSON.parse(JSON.stringify(decision)));
 delete q.sigGroundMigrationConflict;q.sigGroundRevision=1;return q;
}

function migrateHmi(q,seed){
 if((q.hmiRevision||0)>=1)return q;
 const v=q.components.find(c=>c.id==='VFD1'),sv=seed.components.find(c=>c.id==='VFD1'),h=seed.components.find(c=>c.id==='HMI1');
 const pins=sv.pins.filter(t=>t.id.startsWith('HMI.')),wires=seed.connections.filter(w=>w.harnessId==='H-VFD-HMI-01');
 if(!v||v.status==='removed'||v.pins.some(t=>t.id.startsWith('HMI.'))||q.components.some(c=>c.id==='HMI1')||q.connections.some(w=>w.id.startsWith('W-HMI-')||w.harnessId==='H-VFD-HMI-01')||q.hmiHarnessPorts||!q.surfaces?.some(s=>s.id==='door')){
  q.hmiMigrationConflict='Existing keypad components/ports or missing VFD/door; local configuration retained. Compare proposed HMI1 against the repository.';return q;
 }
 const clone=x=>JSON.parse(JSON.stringify(x));
 v.pins.push(...clone(pins));q.components.push(clone(h));q.connections.push(...clone(wires));q.hmiHarnessPorts=clone(seed.hmiHarnessPorts);q.decisions=q.decisions||[];if(!q.decisions.some(d=>d.id==='D16-HMI'))q.decisions.push(clone(seed.decisions.find(d=>d.id==='D16-HMI')));
 q.hmiRevision=1;delete q.hmiMigrationConflict;return q;
}
// Trace-only SPDT contact selection. This is not an electrical circuit solver.
function relayContactCondition(w,energized={}){
 const m=/^(KR0[1-3]) (energized|de-energized)$/.exec(w.condition||'');
 if(!m)return null;
 const on=!!energized[m[1]];
 return m[2]==='energized'?on:!on;
}
const api={projectSchematic,migrateSchematicLayout,migrateDriverSupplyCorridor,migrateRail1,migrateRail1Pinout,migrateStackedLayout,migrateReviewedRoutes,terminalLabels,displayPath,labelBox,migrateHmi,migrateSigGround,pos,batch,hits,overlap,clean,remoteSurface,harnessPort,harnessGroups,migrateHarness,wirePortal,harnessKey,relayContactCondition};if(typeof module==='object'&&module.exports)module.exports=api;else root.CabinetRouting=api;
})(typeof globalThis!=='undefined'?globalThis:this);
