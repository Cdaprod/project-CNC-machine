/* Shared orthogonal routing and mechanical projection. */
(function(root){
'use strict';
const sf=c=>c.surface||'backplate';
function pos(p,c,v){const a=v==='planned'&&c.plannedPosition?c.plannedPosition:c;if(!c.mirrorOf)return a;const src=p.components.find(x=>x.id===c.mirrorOf),door=p.surfaces?.find(s=>s.id===sf(c));if(!src)return a;const q=v==='planned'&&src.plannedPosition?src.plannedPosition:src;return {x:(door?.width||p.cabinet.width)-q.x-(src.w+c.w)/2,y:q.y+(src.h-c.h)/2}}
const same=(a,b)=>a&&b&&a[0]===b[0]&&a[1]===b[1];
const inside=(a,r)=>a[0]>r.x+1e-7&&a[0]<r.r-1e-7&&a[1]>r.y+1e-7&&a[1]<r.b-1e-7;
function hits(a,b,r){if(same(a,b))return false;if(a[0]===b[0])return a[0]>r.x+1e-7&&a[0]<r.r-1e-7&&Math.max(a[1],b[1])>r.y+1e-7&&Math.min(a[1],b[1])<r.b-1e-7;if(a[1]===b[1])return a[1]>r.y+1e-7&&a[1]<r.b-1e-7&&Math.max(a[0],b[0])>r.x+1e-7&&Math.min(a[0],b[0])<r.r-1e-7;return true}
function simplify(a){const out=[];for(const q of a){if(same(out[out.length-1],q))continue;while(out.length>=2){const x=out[out.length-2],y=out[out.length-1];if(x[0]===y[0]&&y[0]===q[0]&&(y[1]-x[1])*(q[1]-y[1])>=0||x[1]===y[1]&&y[1]===q[1]&&(y[0]-x[0])*(q[0]-y[0])>=0)out.pop();else break}out.push(q)}return out}
function batch(p,sid,v='planned',showPlanned=v==='planned'){
 const by=new Map(p.components.map(c=>[c.id,c])),visible=c=>c&&c.status!=='removed'&&(v==='planned'||c.status!=='planned');
 const parts=p.components.filter(c=>visible(c)&&sf(c)===sid),b=sid==='backplate'?p.cabinet:p.surfaces.find(s=>s.id===sid),W=b.width,H=b.height;
 const gap=.65,obs=parts.filter(c=>!['rail','duct','label'].includes(c.kind)).map(c=>{const o=pos(p,c,v);return {id:c.id,x:o.x-gap,y:o.y-gap,r:o.x+c.w+gap,b:o.y+c.h+gap}});
 const ducts=parts.filter(c=>c.kind==='duct').map(c=>{const o=pos(p,c,v);return {x:o.x,y:o.y,r:o.x+c.w,b:o.y+c.h}});
 const ep=e=>{const c=by.get(e.component),t=c?.pins.find(t=>t.id===e.pin);if(!t)return null;const o=pos(p,c,v);return [o.x+t.x,o.y+t.y]};
 const bound=q=>q[0]>=0&&q[0]<=W&&q[1]>=0&&q[1]<=H,clear=(a,b,ignore=[])=>bound(a)&&bound(b)&&!obs.some(r=>!ignore.includes(r.id)&&hits(a,b,r));
 function exits(e){const c=by.get(e.component),t=c.pins.find(t=>t.id===e.pin),a=ep(e),o=pos(p,c,v);if(!a)return [];const own=obs.filter(r=>r.id===c.id||(inside(a,r)&&o.x>=r.x&&o.y>=r.y&&o.x+c.w<=r.r&&o.y+c.h<=r.b));const ids=own.map(r=>r.id),r={x:Math.min(o.x,...own.map(r=>r.x)),y:Math.min(o.y,...own.map(r=>r.y)),r:Math.max(o.x+c.w,...own.map(r=>r.r)),b:Math.max(o.y+c.h,...own.map(r=>r.b))};const opts=[[t.y,[a[0],r.y-.05]],[c.h-t.y,[a[0],r.b+.05]],[t.x,[r.x-.05,a[1]]],[c.w-t.x,[r.r+.05,a[1]]]].sort((x,y)=>x[0]-y[0]);return opts.filter(z=>z[0]<=opts[0][0]+1e-6).map(z=>z[1]).filter(q=>clear(a,q,ids)&&!obs.some(r=>inside(q,r)))}
 const ws=p.connections.filter(w=>w.status!=='removed'&&(showPlanned||w.status!=='planned')&&visible(by.get(w.from.component))&&visible(by.get(w.to.component))&&[w.from,w.to].some(e=>sf(by.get(e.component))===sid));
 const exCache=new Map(),ex=e=>{const k=e.component+':'+e.pin;if(!exCache.has(k))exCache.set(k,exits(e));return exCache.get(k)};
 const xs=new Set([0,W,2,W-2]),ys=new Set([0,H,2,H-2]);for(const r of obs){for(const x of [r.x,r.r,r.x-.05,r.r+.05])if(x>=0&&x<=W)xs.add(x);for(const y of [r.y,r.b,r.y-.05,r.b+.05])if(y>=0&&y<=H)ys.add(y)}
 for(const d of ducts){ys.add((d.y+d.b)/2);xs.add(d.x);xs.add(d.r)}
 for(const w of ws.filter(w=>w.kind==='wire'))for(const e of [w.from,w.to])if(sf(by.get(e.component))===sid)for(const q of ex(e)){xs.add(q[0]);ys.add(q[1])}
 const X=[...xs].sort((a,b)=>a-b),Y=[...ys].sort((a,b)=>a-b),nx=X.length,N=nx*Y.length,ix=new Map(X.map((x,i)=>[x,i])),iy=new Map(Y.map((y,i)=>[y,i])),node=q=>iy.get(q[1])*nx+ix.get(q[0]),point=i=>[X[i%nx],Y[Math.floor(i/nx)]],blocked=new Uint8Array(N),edges=new Uint8Array(N),used=new Map();
 for(let i=0;i<N;i++)blocked[i]=obs.some(r=>inside(point(i),r))?1:0;
 for(let i=0;i<N;i++){if(blocked[i])continue;const a=point(i);if(i%nx+1<nx&&!blocked[i+1]&&clear(a,point(i+1)))edges[i]|=1;if(i+nx<N&&!blocked[i+nx]&&clear(a,point(i+nx)))edges[i]|=2}
 const ek=(a,b)=>Math.min(a,b)*N+Math.max(a,b);
 function search(start,goal,domain){const A=node(start),B=node(goal);if(!Number.isFinite(A)||!Number.isFinite(B)||blocked[A]||blocked[B])return null;const dist=new Float64Array(N*3);dist.fill(Infinity);const prev=new Int32Array(N*3);prev.fill(-1);const heap=[];
 const push=(n,f)=>{let i=heap.length;heap.push([n,f]);while(i){const k=(i-1)>>1;if(heap[k][1]<=f)break;heap[i]=heap[k];i=k}heap[i]=[n,f]};
 const pop=()=>{const r=heap[0],q=heap.pop();if(heap.length){let i=0;while(i*2+1<heap.length){let k=i*2+1;if(k+1<heap.length&&heap[k+1][1]<heap[k][1])k++;if(heap[k][1]>=q[1])break;heap[i]=heap[k];i=k}heap[i]=q}return r};
 const h=n=>{const a=point(n);return (Math.abs(a[0]-goal[0])+Math.abs(a[1]-goal[1]))*.7};dist[A*3]=0;push(A*3,h(A));let end=-1;
 while(heap.length){const [s,f]=pop(),n=Math.floor(s/3),dir=s%3;if(f>dist[s]+h(n)+1e-7)continue;if(n===B){end=s;break}const opts=[];if(edges[n]&1)opts.push([n+1,1]);if(edges[n]&2)opts.push([n+nx,2]);if(n%nx&&edges[n-1]&1)opts.push([n-1,1]);if(n>=nx&&edges[n-nx]&2)opts.push([n-nx,2]);for(const [m,d] of opts){const a=point(n),b=point(m),len=Math.abs(a[0]-b[0])+Math.abs(a[1]-b[1]),mid=[(a[0]+b[0])/2,(a[1]+b[1])/2],duct=ducts.some(r=>inside(mid,r)),u=used.get(ek(n,m))||[],cost=len*(duct?.7:1)+len*u.reduce((a,x)=>a+(x===domain?.16:.65),0)+(dir&&dir!==d?9:0),z=m*3+d,g=dist[s]+cost;if(g+1e-7<dist[z]){dist[z]=g;prev[z]=s;push(z,g+h(m))}}}
 if(end<0)return null;const chain=[];for(let s=end;s>=0;s=prev[s])chain.push(Math.floor(s/3));chain.reverse();return {chain,cost:dist[end],points:chain.map(point)}}
 const result={};
 for(const w of ws){const a=ep(w.from),z=ep(w.to),cross=sf(by.get(w.from.component))!==sf(by.get(w.to.component)),local=sf(by.get(w.from.component))===sid?w.from:w.to;if(!a||!z){result[w.id]={paths:[],unrouted:true};continue}if(cross){const q=ep(local),e=ex(local)[0];result[w.id]={paths:[e?[q,e]:[q]],cross:true,unrouted:!e};continue}if(w.kind!=='wire'){result[w.id]={paths:[[a,z]],internal:true,unrouted:false};continue}
 const aa=ex(w.from),bb=ex(w.to);if(w.route?.length){let best=null;for(const u of aa)for(const v of bb){const q=[u,...w.route,v];if(q.slice(1).every((x,i)=>clear(q[i],x)))best=simplify([a,...q,z])}result[w.id]=best?{paths:[best]}:{paths:[[a],[z]],unrouted:true,reason:'Manual waypoints obstructed or non-orthogonal'};continue}
 let best=null;for(const u of aa)for(const v of bb){const r=search(u,v,w.domain);if(!r)continue;const cost=r.cost+Math.abs(a[0]-u[0])+Math.abs(a[1]-u[1])+Math.abs(z[0]-v[0])+Math.abs(z[1]-v[1]);if(!best||cost<best.cost)best={...r,cost}}
 if(best){for(let i=1;i<best.chain.length;i++){const k=ek(best.chain[i-1],best.chain[i]);if(!used.has(k))used.set(k,[]);used.get(k).push(w.domain)}const pts=simplify([a,...best.points,z]);if(new Set(pts.map(q=>q.join(','))).size===pts.length){result[w.id]={paths:[pts]};continue}}
 result[w.id]={paths:[[a],[z]],unrouted:true,reason:'No unobstructed route from terminal exits'};
 }return result;
}
const api={pos,batch,hits};if(typeof module==='object'&&module.exports)module.exports=api;else root.CabinetRouting=api;
})(typeof globalThis!=='undefined'?globalThis:this);
