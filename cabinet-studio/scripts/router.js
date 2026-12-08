/* Shared orthogonal routing and mechanical projection. */
(function(root){
'use strict';
const sf=c=>c?.surface||'backplate';
function remoteSurface(p,w,sid){const a=sf(p.components.find(c=>c.id===w.from.component)),b=sf(p.components.find(c=>c.id===w.to.component));return a===b?null:a===sid?b:b===sid?a:null}
function harnessPort(p,sid,remote){return p.harnessPorts?.[sid]?.[remote]||null}
function bottomPort(p,sid,w){if(sid!=='backplate'||w.surfaceRoutes?.[sid]?.length&&!w.bottomRoutePortal)return null;const e=[w.from,w.to].find(e=>p.bottomConnectorPorts?.[e.component]);const a=e&&p.bottomConnectorPorts[e.component];if(!a||!Number.isFinite(a.fraction)||a.fraction<0||a.fraction>1)return null;return {key:e.component,x:p.cabinet.width*a.fraction,y:p.cabinet.height-2,label:a.label,verified:false}}
function wirePortal(p,sid,w){return bottomPort(p,sid,w)||harnessPort(p,sid,remoteSurface(p,w,sid))}
function harnessKey(p,sid,w){return bottomPort(p,sid,w)?.key||remoteSurface(p,w,sid)}
function harnessGroups(p,sid,wires){const groups=new Map();for(const w of wires){const remote=remoteSurface(p,w,sid);if(!remote)continue;const key=harnessKey(p,sid,w);if(!groups.has(key))groups.set(key,{key,remote,port:wirePortal(p,sid,w),wires:[]});groups.get(key).wires.push(w)}return [...groups.values()]}
function migrateHarness(p,seed){if((p.harnessRevision||0)>=1)return p;p.harnessPorts=JSON.parse(JSON.stringify(seed.harnessPorts||{}));p.harnessRevision=1;return p}

function pos(p,c,v){const a=v==='planned'&&c.plannedPosition?c.plannedPosition:c;if(c.attachedTo){const parent=p.components.find(x=>x.id===c.attachedTo);if(parent&&parent!==c){const q=v==='planned'&&parent.plannedPosition?parent.plannedPosition:parent;return {x:q.x+c.attachmentOffset.x,y:q.y+c.attachmentOffset.y}}}if(!c.mirrorOf)return a;const src=p.components.find(x=>x.id===c.mirrorOf),door=p.surfaces?.find(s=>s.id===sf(c));if(!src)return a;const q=v==='planned'&&src.plannedPosition?src.plannedPosition:src;return {x:(door?.width||p.cabinet.width)-q.x-(src.w+c.w)/2,y:q.y+(src.h-c.h)/2}}
const same=(a,b)=>a&&b&&a[0]===b[0]&&a[1]===b[1];
const inside=(a,r)=>a[0]>r.x+1e-7&&a[0]<r.r-1e-7&&a[1]>r.y+1e-7&&a[1]<r.b-1e-7;
function hits(a,b,r){if(same(a,b))return false;if(a[0]===b[0])return a[0]>r.x+1e-7&&a[0]<r.r-1e-7&&Math.max(a[1],b[1])>r.y+1e-7&&Math.min(a[1],b[1])<r.b-1e-7;if(a[1]===b[1])return a[1]>r.y+1e-7&&a[1]<r.b-1e-7&&Math.max(a[0],b[0])>r.x+1e-7&&Math.min(a[0],b[0])<r.r-1e-7;return true}
function simplify(a){const out=[];for(const q of a){if(same(out[out.length-1],q))continue;while(out.length>=2){const x=out[out.length-2],y=out[out.length-1];if(x[0]===y[0]&&y[0]===q[0]&&(y[1]-x[1])*(q[1]-y[1])>=0||x[1]===y[1]&&y[1]===q[1]&&(y[0]-x[0])*(q[0]-y[0])>=0)out.pop();else break}out.push(q)}return out}
// Reject actual self-overlap, not merely repeated vertices.
function overlap(a,b,c,d){if(a[0]===b[0]&&c[0]===d[0]&&Math.abs(a[0]-c[0])<1e-7)return Math.max(0,Math.min(Math.max(a[1],b[1]),Math.max(c[1],d[1]))-Math.max(Math.min(a[1],b[1]),Math.min(c[1],d[1])));if(a[1]===b[1]&&c[1]===d[1]&&Math.abs(a[1]-c[1])<1e-7)return Math.max(0,Math.min(Math.max(a[0],b[0]),Math.max(c[0],d[0]))-Math.max(Math.min(a[0],b[0]),Math.min(c[0],d[0])));return 0}
function clean(a){const q=simplify(a);for(let i=1;i<q.length;i++)for(let j=1;j<i;j++)if(overlap(q[i-1],q[i],q[j-1],q[j])>1e-6)return null;return q}
function batch(p,sid,v='planned',showPlanned=v==='planned'){
 const by=new Map(p.components.map(c=>[c.id,c])),visible=c=>c&&c.status!=='removed'&&(v==='planned'||c.status!=='planned');
 const parts=p.components.filter(c=>visible(c)&&sf(c)===sid),b=sid==='backplate'?p.cabinet:p.surfaces.find(s=>s.id===sid),W=b.width,H=b.height;
 const gap=1.05,obs=parts.filter(c=>!['rail','duct','label'].includes(c.kind)).map(c=>{const o=pos(p,c,v);return {id:c.id,x:o.x-gap,y:o.y-gap,r:o.x+c.w+gap,b:o.y+c.h+gap}});
 const ducts=parts.filter(c=>c.kind==='duct').map(c=>{const o=pos(p,c,v);return {x:o.x,y:o.y,r:o.x+c.w,b:o.y+c.h}});
 const ep=e=>{const c=by.get(e.component),t=c?.pins.find(t=>t.id===e.pin);if(!t)return null;const o=pos(p,c,v);return [o.x+t.x,o.y+t.y]};
 const bound=q=>q[0]>=0&&q[0]<=W&&q[1]>=0&&q[1]<=H,clear=(a,b,ignore=[])=>bound(a)&&bound(b)&&!obs.some(r=>!ignore.includes(r.id)&&hits(a,b,r));
 function exits(e){const c=by.get(e.component),t=c.pins.find(t=>t.id===e.pin),a=ep(e),o=pos(p,c,v);if(!a)return [];const own=obs.filter(r=>r.id===c.id||(inside(a,r)&&o.x>=r.x&&o.y>=r.y&&o.x+c.w<=r.r&&o.y+c.h<=r.b));const ids=own.map(r=>r.id),r={x:Math.min(o.x,...own.map(r=>r.x)),y:Math.min(o.y,...own.map(r=>r.y)),r:Math.max(o.x+c.w,...own.map(r=>r.r)),b:Math.max(o.y+c.h,...own.map(r=>r.b))};const opts=[[t.y,[a[0],r.y-.05]],[c.h-t.y,[a[0],r.b+.05]],[t.x,[r.x-.05,a[1]]],[c.w-t.x,[r.r+.05,a[1]]]].sort((x,y)=>x[0]-y[0]);return opts.filter(z=>z[0]<=opts[0][0]+1e-6).map(z=>z[1]).filter(q=>clear(a,q,ids)&&!obs.some(r=>inside(q,r)))}
 const ws=p.connections.filter(w=>!w.acCandidate&&w.status!=='removed'&&(showPlanned||w.status!=='planned')&&visible(by.get(w.from.component))&&visible(by.get(w.to.component))&&[w.from,w.to].some(e=>sf(by.get(e.component))===sid));
 const exCache=new Map(),ex=e=>{const k=e.component+':'+e.pin;if(!exCache.has(k))exCache.set(k,exits(e));return exCache.get(k)};
 // Layout-relative, separated lanes. These are drawing preferences, not verified physical routing.
 const preferred=new Map(),reserve=[];
 const register=(w,q)=>{const a=ep(w.from),z=ep(w.to),aa=ex(w.from),bb=ex(w.to);if(!aa.length||!bb.length)return;for(const u of aa)for(const v of bb){const path=[a,u,...q,v,z],mid=path.slice(1,-1),ok=mid.slice(1).every((x,i)=>clear(mid[i],x));const c=ok&&clean(path);if(c){preferred.set(w.id,c);reserve.push(...c.slice(1).map((b,i)=>[c[i],b]));return}}};
 if(sid==='backplate'){
 const fs=parts.filter(c=>/^F0[1-7]$/.test(c.id)),ts=parts.filter(c=>/^TB0[1-5]$/.test(c.id));
 if(fs.length===7&&ts.length===5){const right=Math.max(...fs.map(c=>pos(p,c,v).x+c.w)),left=Math.min(...ts.map(c=>pos(p,c,v).x)),bottom=Math.max(...[...fs,...ts].map(c=>pos(p,c,v).y+c.h)),top=Math.min(...[...fs,...ts].map(c=>pos(p,c,v).y));
 for(const w of ws.filter(w=>w.kind==='wire'&&!w.route?.length&&/^F0[1-5]$/.test(w.from.component)&&w.from.pin==='OUT'&&w.to.component==='TB'+w.from.component.slice(1)&&w.to.pin==='U.in')){
 const i=Number(w.from.component.slice(1))-1,a=ep(w.from),z=ep(w.to),x=left-1.3-i*(left-right-2.6)/4,lo=bottom+14-i*2.5,hi=top-3-i*2.5;
 if(left-right>=6)register(w,[[a[0],lo],[x,lo],[x,hi],[z[0],hi]]);
 }}
 const duct=parts.find(c=>c.id==='DUCT1');
 if(duct){const d=pos(p,duct,v);
 for(const w of ws.filter(w=>w.kind==='wire'&&!w.route?.length&&/^TB0[1-3]$/.test(w.from.component)&&/^DRV-[XYZ]$/.test(w.to.component)&&/^V[+-]$/.test(w.to.pin))){
 const i='XYZ'.indexOf(w.to.component.slice(-1)),neg=w.to.pin==='V-',c=by.get(w.to.component),o=pos(p,c,v),a=ep(w.from),z=ep(w.to),x=o.x+c.w+(neg?1.5:3.1),y=d.y+8+i*9+(neg?0:3),bot=o.y+c.h+(neg?4:7);
 register(w,[[a[0],y],[x,y],[x,bot],[z[0],bot]]);
 }}
 }
 // Control station jumpers: choose a deliberate loop beyond the enclosure, not a tight edge-hugging U.
 if(sid==='door'){for(const w of ws.filter(w=>w.kind==='wire'&&!w.route?.length&&['W107','W108'].includes(w.id))){const a=ep(w.from),z=ep(w.to),c=by.get('START'),d=by.get('ESTOP'),o=pos(p,c,v),q=pos(p,d,v),lo=Math.max(o.y+c.h,q.y+d.h)+10,hi=Math.min(o.y,q.y)-10,x=w.id==='W108'?o.x+c.w+9:(q.x+d.w+o.x)/2;register(w,[[a[0],lo],[x,lo],[x,hi],[z[0],hi]]);}}
 if(sid==='backplate'){
 for(const w of ws.filter(w=>w.kind==='wire'&&!w.route?.length&&w.id==='W109')){const a=ep(w.from),z=ep(w.to),fs=parts.filter(c=>/^F0[1-7]$/.test(c.id)),ts=parts.filter(c=>/^TB0[1-5]$/.test(c.id)),k=by.get('K1'),ko=pos(p,k,v),x=(Math.max(...fs.map(c=>pos(p,c,v).x+c.w))+Math.min(...ts.map(c=>pos(p,c,v).x)))/2;register(w,[[a[0],a[1]+8],[x,a[1]+8],[x,ko.y+k.h+9],[ko.x+k.w+1.4,ko.y+k.h+9],[ko.x+k.w+1.4,z[1]-8],[z[0],z[1]-8]]);}
 for(const w of ws.filter(w=>w.kind==='wire'&&!w.route?.length&&w.id==='W112')){const a=ep(w.from),z=ep(w.to),k=by.get('K1'),ko=pos(p,k,v),x=ko.x-4,y=z[1]-10;register(w,[[x,a[1]],[x,y],[z[0],y]]);}
 }
 const xs=new Set([0,W,2,W-2]),ys=new Set([0,H,2,H-2]);for(const portal of [...Object.values(p.harnessPorts?.[sid]||{}),...ws.map(w=>bottomPort(p,sid,w)).filter(Boolean)]){if(Number.isFinite(portal.x)&&Number.isFinite(portal.y)){xs.add(portal.x);ys.add(portal.y);}}for(const r of obs){for(const x of [r.x,r.r,r.x-2,r.r+2])if(x>=0&&x<=W)xs.add(x);for(const y of [r.y,r.b,r.y-2,r.b+2])if(y>=0&&y<=H)ys.add(y)}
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
 while(heap.length){const [s,f]=pop(),n=Math.floor(s/3),dir=s%3;if(f>dist[s]+h(n)+1e-7)continue;if(n===B){end=s;break}const opts=[];if(edges[n]&1)opts.push([n+1,1]);if(edges[n]&2)opts.push([n+nx,2]);if(n%nx&&edges[n-1]&1)opts.push([n-1,1]);if(n>=nx&&edges[n-nx]&2)opts.push([n-nx,2]);for(const [m,d] of opts){const a=point(n),b=point(m);if(n===A&&((b[0]-a[0])*(start[0]-source[0])+(b[1]-a[1])*(start[1]-source[1])<0)||m===B&&((b[0]-a[0])*(target[0]-goal[0])+(b[1]-a[1])*(target[1]-goal[1])<0))continue;const len=Math.abs(a[0]-b[0])+Math.abs(a[1]-b[1]),mid=[(a[0]+b[0])/2,(a[1]+b[1])/2],duct=ducts.some(r=>inside(mid,r)),u=used.get(ek(n,m))||[],cost=len*(duct?.7:1)+len*(obs.some(r=>{const dx=Math.max(r.x-mid[0],0,mid[0]-r.r),dy=Math.max(r.y-mid[1],0,mid[1]-r.b);return dx+dy<1.8})?.32:0)+len*u.reduce((a,x)=>a+(x===domain?4:9),0)+reserve.reduce((s,q)=>s+overlap(a,b,q[0],q[1])*12,0)+(dir&&dir!==d?12:0),z=m*3+d,g=dist[s]+cost;if(g+1e-7<dist[z]){dist[z]=g;prev[z]=s;push(z,g+h(m))}}}
 if(end<0)return null;const chain=[];for(let s=end;s>=0;s=prev[s])chain.push(Math.floor(s/3));chain.reverse();return {chain,cost:dist[end],points:chain.map(point)}}
 const result={};
 for(const w of [...ws].sort((a,b)=>Number(!!a.acCandidate)-Number(!!b.acCandidate))){const a=ep(w.from),z=ep(w.to),cross=sf(by.get(w.from.component))!==sf(by.get(w.to.component)),local=sf(by.get(w.from.component))===sid?w.from:w.to;if(!a||!z){result[w.id]={paths:[],unrouted:true};continue}if(cross){
 const remote=remoteSurface(p,w,sid),portal=wirePortal(p,sid,w),q=ep(local),goal=portal&&Number.isFinite(portal.x)&&Number.isFinite(portal.y)?[portal.x,portal.y]:null,manual=w.surfaceRoutes?.[sid]||[];
 if(!goal||!bound(goal)){result[w.id]={paths:[[q]],cross:true,unrouted:true,reason:'Cross-surface transition port is missing or outside surface bounds'};continue}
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
}if(w.kind!=='wire'){result[w.id]={paths:[[a,z]],internal:true,unrouted:false};continue}
 if(preferred.has(w.id)){result[w.id]={paths:[preferred.get(w.id)],lane:true};continue}
 const aa=ex(w.from),bb=ex(w.to);if(w.route?.length){let best=null;for(const u of aa)for(const v of bb){const q=[u,...w.route,v];if(q.slice(1).every((x,i)=>clear(q[i],x)))best=clean([a,...q,z])}result[w.id]=best?{paths:[best]}:{paths:[[a],[z]],unrouted:true,reason:'Manual waypoints obstructed or non-orthogonal'};continue}
 let best=null;for(const u of aa)for(const v of bb){const r=search(u,v,w.domain,a,z);if(!r)continue;const cost=r.cost+Math.abs(a[0]-u[0])+Math.abs(a[1]-u[1])+Math.abs(z[0]-v[0])+Math.abs(z[1]-v[1]);if(!best||cost<best.cost)best={...r,cost}}
 if(best){for(let i=1;i<best.chain.length;i++){const k=ek(best.chain[i-1],best.chain[i]);if(!used.has(k))used.set(k,[]);used.get(k).push(w.domain)}const pts=clean([a,...best.points,z]);if(pts&&new Set(pts.map(q=>q.join(','))).size===pts.length){result[w.id]={paths:[pts]};continue}}
 result[w.id]={paths:[[a],[z]],unrouted:true,reason:'No unobstructed route from terminal exits'};
 }return result;
}
const api={pos,batch,hits,overlap,clean,remoteSurface,harnessPort,harnessGroups,migrateHarness,wirePortal,harnessKey};if(typeof module==='object'&&module.exports)module.exports=api;else root.CabinetRouting=api;
})(typeof globalThis!=='undefined'?globalThis:this);
