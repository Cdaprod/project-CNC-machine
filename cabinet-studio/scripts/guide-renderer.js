/* Cabinet Studio static guide renderer. Shared by browser and Node; no DOM or dependencies. */
(function(root){
'use strict';
const esc=s=>String(s??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&apos;'}[c]));
const key=e=>e.component+':'+e.pin;
const surfaceOf=c=>c.surface||'backplate';
const R=typeof module==='object'&&module.exports?require('./router.js'):root.CabinetRouting;
const pos=(p,c,v)=>R.pos(p,c,v);
const color=(w)=>{
 if(w.harnessId==='H-VFD-HMI-01')return '#7c3aed';
 if(w.domain==='signal'&&[w.from,w.to].some(e=>e.component==='CTRL1'&&e.pin==='SIG-GND'||/^SIG\d+$/.test(e.component)&&/^0V\./.test(e.pin)))return '#475569';
 if(w.domain==='signal'&&[w.from,w.to].some(e=>e.component==='VFD1'||e.component==='KR01')){if([w.from,w.to].some(e=>e.pin==='10V IN'))return '#0f766e';if([w.from,w.to].some(e=>e.component==='CTRL1'))return '#475569';return '#b45309';}
 if(w.domain==='PE')return '#15803d';
 if(w.domain==='AC'&&[w.from,w.to].some(e=>e.component==='J-SPINDLE'||e.component==='M-SPINDLE'))return ({U:'#b45309',V:'#be185d',W:'#7c3aed'})[[w.from,w.to].find(e=>['U','V','W'].includes(e.pin))?.pin]||'#b45309';
 if(w.domain==='AC')return w.acCandidate&&w.acRole==='L'?'#be185d':'#475569';
 if(w.domain==='return')return '#475569';
 if(w.domain==='motion')return [w.from,w.to].some(e=>/^(J-MOT-|MOT-)/.test(e.component))?'#7c3aed':'#b91c1c';
 if(w.domain==='control')return '#b45309';
 if(w.domain==='signal')return '#0369a1';
 return '#64748b';
};
const num=n=>Number.isFinite(Number(n))?Number(n):0;
const file=(s,v)=>s+'-'+v+'.svg';
function render(p,sid,view='planned'){
 p=R.projectSchematic(p,view);
 const surfaces=p.surfaces||[{id:'backplate',name:'Cabinet backplate'}],s=surfaces.find(a=>a.id===sid);
 if(!s||!['planned','recorded'].includes(view))throw Error('Unknown guide surface or layout');
 const bounds=sid==='backplate'?p.cabinet:s;
 const by=new Map(p.components.map(c=>[c.id,c]));
 const visible=c=>c&&c.status!=='removed'&&c.placementState!=='unplaced'&&(view==='planned'||c.status!=='planned');
 const parts=p.components.filter(c=>visible(c)&&surfaceOf(c)===sid);
 const wires=p.connections.filter(w=>!w.acCandidate&&w.status!=='removed'&&!(w.kind==='internal'&&/^KR0[1-3] (energized|de-energized)$/.test(w.condition||''))&&(view==='planned'||w.status!=='planned')&&visible(by.get(w.from.component))&&visible(by.get(w.to.component))&&[w.from,w.to].some(e=>surfaceOf(by.get(e.component))===sid));
 const W=1440,margin=48,body=[],font='Arial, Helvetica, sans-serif';
 const text=(x,y,v,size=18,fill='#172b42',anchor='start',weight='normal')=>body.push('<text x="'+x+'" y="'+y+'" font-size="'+size+'" fill="'+fill+'" text-anchor="'+anchor+'" font-weight="'+weight+'">'+esc(v)+'</text>');
 const rect=(x,y,w,h,fill,stroke='none',extra='')=>body.push('<rect x="'+x+'" y="'+y+'" width="'+w+'" height="'+h+'" rx="4" fill="'+fill+'" stroke="'+stroke+'" '+extra+'/>');
 const line=(x,y,x2,y2,c='#cbd5e1',sw=1)=>body.push('<path d="M'+x+' '+y+' L'+x2+' '+y2+'" stroke="'+c+'" stroke-width="'+sw+'" fill="none"/>');
 const wrap=(str,n)=>{const a=[];let q=String(str??'');while(q.length>n){let k=q.lastIndexOf(' ',n);if(k<n/2)k=n;a.push(q.slice(0,k));q=q.slice(k).trimStart()}a.push(q);return a};
 const block=(x,y,value,max,size=17,fill='#172b42')=>{const a=wrap(value,max);a.forEach((l,i)=>text(x,y+i*22,l,size,fill));return a.length};
 text(margin,51,'CABINET STUDIO / WIRING GUIDE',19,'#075985','start','bold');
 text(margin,92,s.name+' — '+(view==='planned'?'Proposed layout':'As recorded'),32,'#10243b','start','bold');
 text(margin,121,p.name+'  |  '+parts.length+' components  |  '+wires.length+' connection records',18,'#475569');
 rect(margin,139,W-2*margin,68,'#fff4db','#b45309');
 text(margin+16,164,'REFERENCE ONLY — not an electrical safety or energization approval.',19,'#92400e','start','bold');
 text(margin+16,189,'Geometry '+(bounds.verified?'marked measured':'provisional')+'; dashed = planned. Open blue rings = partial observed wires with unknown ends. Function colors ≠ insulation.',17,'#92400e');
 const legend=[['24V motion','#b91c1c'],['Control / latch','#b45309'],['Return','#475569'],['Signals','#0369a1'],['Motor phases','#7c3aed'],['PE','#15803d'],['AC','#334155']];
 legend.forEach(([label,c],i)=>{const x=margin+i*191;line(x,232,x+24,232,c,5);text(x+31,238,label,16)});
 if(view==='planned'&&wires.some(w=>w.id.startsWith('W-VFD-')))text(margin,255,'VFD: teal = speed; slate = signal common; amber = dry-contact run (proposed).',14,'#475569');
 text(margin,270,'01 / Physical overview — locate equipment and terminal dots; use indexed schedules below for exact endpoints.',19,'#172b42','start','bold');
 const bw=Math.max(1,num(bounds.width)),bh=Math.max(1,num(bounds.height));
 const allX=[0,bw],allY=[0,bh];
 for(const c of parts){const o=pos(p,c,view);allX.push(o.x,o.x+c.w);allY.push(o.y,o.y+c.h)}
 for(const w of wires)if(surfaceOf(by.get(w.from.component))===sid&&surfaceOf(by.get(w.to.component))===sid)for(const a of w.route||[]){allX.push(a[0]);allY.push(a[1])}
 const minX=Math.min(...allX)-25,maxX=Math.max(...allX)+25,minY=Math.min(...allY)-25,maxY=Math.max(...allY)+25;
 const scale=Math.min((W-2*margin)/(maxX-minX),1350/(maxY-minY));
 const mapH=(maxY-minY)*scale, ox=(W-(maxX-minX)*scale)/2-minX*scale,oy=294-minY*scale;
 const X=x=>ox+x*scale,Y=y=>oy+y*scale;
 rect(margin,294,W-2*margin,mapH,'#f1f5f9','#cbd5e1');
 rect(X(0),Y(0),bw*scale,bh*scale,'#e7edf3','#64748b');
 for(let x=0;x<=bw;x+=50)text(X(x),Y(0)-9,x,12,'#475569','middle');
 for(let y=0;y<=bh;y+=50)text(X(0)-7,Y(y)+4,y,12,'#475569','end');
 const fill={rail:'#b7c4d0',duct:'#a6b6c4',driver:'#35465b',controller:'#2d6550',module:'#466a80',psu:'#dbe5ef',vfd:'#35465b',hmi:'#475569',terminal:'#d4dce4',fuse:'#35465b',breaker:'#f8fafc',contactor:'#475569',aux:'#dbe5ef',switch:'#f1d5a0',connector:'#bac6d1',fan:'#475569',filter:'#d4dce4',converter:'#b8dbc9'};
 const light=new Set(['driver','controller','module','vfd','fuse','contactor','fan']);
 const order=[...parts].sort((a,b)=>Number(!['rail','duct'].includes(a.kind))-Number(!['rail','duct'].includes(b.kind)));
 for(const c of order){const o=pos(p,c,view);rect(X(o.x),Y(o.y),c.w*scale,c.h*scale,fill[c.kind]||'#dbe5ef','#64748b',c.status==='planned'?'stroke-dasharray="6 4"':'');}
 const routing=R.batch(p,sid,view,view==='planned');
 const labels=[],reserved=[],selectiveLabels=[];
 for(const c of parts){const o=pos(p,c,view);if(['rail','duct'].includes(c.kind))continue;const size=Math.min(17,Math.max(10,c.w*scale/Math.max(3,c.id.length)*1.5)),xx=X(o.x+c.w/2),yy=Y(o.y+c.h/2);reserved.push([xx-c.id.length*size*.3-4,yy-14,xx+c.id.length*size*.3+4,yy+7]);}
 // On the reviewed surface, reserve destination labels before any marker placement.
 if(Object.values(routing).some(r=>r.selective))for(const group of R.harnessGroups(p,sid,wires)){
  const q=group.port;if(!q)continue;const x=X(q.x),y=Y(q.y),bottom=sid==='backplate'&&p.bottomConnectorPorts?.[group.key],width=(bottom?q.label:q.label+' · '+group.wires.length).length*7;
  reserved.push(bottom?[x-width/2,y+5,x+width/2,y+22]:q.x>bw/2?[x-12-width,y-28,x-12,y-8]:[x+12,y-28,x+12+width,y-8]);
 }
 for(const w of wires){if(w.kind==='internal')continue;const r=routing[w.id];if(!r)continue;if(r.unrouted){for(const q of r.paths){if(!q[0])continue;body.push('<circle cx="'+X(q[0][0])+'" cy="'+Y(q[0][1])+'" r="6" fill="none" stroke="#b45309" stroke-width="2"><title>'+esc(w.id+' unresolved route')+'</title></circle>')}if(!r.cross)continue;}const a=r.paths[0];if(a.length<2)continue;const c=color(w),d=R.displayPath(w.id,routing,X,Y),dash=w.condition||w.kind==='internal'?'2 5':w.status==='planned'?'8 5':'none';body.push('<g><title>'+esc(w.id+' '+key(w.from)+' → '+key(w.to)+' | '+w.status)+'</title><path d="'+d+'" fill="none" stroke="#ffffff" stroke-width="'+(r.lane?2.4:3.1)+'" stroke-opacity=".95"/><path d="'+d+'" fill="none" stroke="'+c+'" stroke-width="'+(w.kind==='bridge'?2.2:r.lane?1.65:2.0)+'" stroke-dasharray="'+dash+'" stroke-linejoin="round"/>'+(w.domain==='PE'?'<path d="'+d+'" fill="none" stroke="#eab308" stroke-width=".85" stroke-dasharray="3 6"/>':'')+'</g>');
  if(w.kind==='internal')continue;
  const seg=a.slice(1).map((b,i)=>({a:a[i],b,len:Math.hypot(b[0]-a[i][0],b[1]-a[i][1])})).sort((a,b)=>b.len-a.len);
  const marker=w.label||w.id,ww=Math.max(38,marker.length*8+12);
  if(r.selective){selectiveLabels.push({w,marker,c});continue;}
  let found=false;for(const q of seg){if(q.len*scale<ww)continue;for(const frac of [.5,.27,.73]){const xx=X(q.a[0]+(q.b[0]-q.a[0])*frac),yy=Y(q.a[1]+(q.b[1]-q.a[1])*frac)-8,box=[xx-ww/2,yy-13,xx+ww/2,yy+5];if(box[0]<margin||box[2]>W-margin||box[1]<294||box[3]>294+mapH||reserved.some(r=>box[0]<r[2]&&box[2]>r[0]&&box[1]<r[3]&&box[3]>r[1]))continue;reserved.push(box);labels.push({xx,yy,ww,marker,c});found=true;break}if(found)break}
 }
 // Reserve existing labels, component bodies and transition markers in model mm.
 const boxes=reserved.map(a=>({x:(a[0]-ox)/scale,y:(a[1]-oy)/scale,r:(a[2]-ox)/scale,b:(a[3]-oy)/scale}));
 for(const c of parts.filter(c=>!['rail','duct'].includes(c.kind))){const o=pos(p,c,view);boxes.push({x:o.x-1,y:o.y-1,r:o.x+c.w+1,b:o.y+c.h+1});}
 for(const group of R.harnessGroups(p,sid,wires)){const q=group.port;if(q){boxes.push({x:q.x-9,y:q.y-5,r:q.x+9,b:q.y+10});if(!(sid==='backplate'&&p.bottomConnectorPorts?.[group.key])){const width=(q.label+' · '+group.wires.length).length*7/scale;boxes.push({x:q.x>bw/2?q.x-12/scale-width:q.x+12/scale,y:q.y-28/scale,r:q.x>bw/2?q.x-12/scale:q.x+12/scale+width,b:q.y-8/scale});}}}
 for(const {w,marker,c} of selectiveLabels){const l=R.labelBox(routing,w.id,marker,boxes,{x:0,y:0,r:bw,b:bh},1/scale);if(l){if(l.leader)line(X(l.anchor[0]),Y(l.anchor[1]),X(l.x),Y(l.y),c,.7);labels.push({xx:X(l.x),yy:Y(l.y)+4,ww:l.w*scale,marker,c});}}
 for(const c of parts){const o=pos(p,c,view);if(!['rail','duct'].includes(c.kind)){const xx=X(o.x+c.w/2),yy=Y(o.y+c.h/2),size=Math.min(17,Math.max(10,c.w*scale/Math.max(3,c.id.length)*1.5));const narrow=c.w*scale<36;if(narrow){body.push('<text transform="translate('+xx+' '+yy+') rotate(-90)" text-anchor="middle" font-size="12" font-weight="bold" fill="'+(light.has(c.kind)?'#fff':'#172b42')+'" stroke="'+(light.has(c.kind)?'#26384c':'#e7edf3')+'" stroke-width="2" paint-order="stroke">'+esc(c.id)+'</text>')}else text(xx,yy+5,c.id,size,light.has(c.kind)?'#fff':'#172b42','middle','bold');if(c.attachedTo){line(X(o.x)-3,Y(o.y+c.h*.35),X(o.x)+3,Y(o.y+c.h*.35),'#64748b',2);line(X(o.x)-3,Y(o.y+c.h*.65),X(o.x)+3,Y(o.y+c.h*.65),'#64748b',2);}if(c.mirrorOf){body.push('<circle cx="'+xx+'" cy="'+yy+'" r="'+Math.min(c.w,c.h)*scale*.22+'" fill="none" stroke="#475569" stroke-width="2"/>');text(xx,yy+Math.min(c.h*scale*.35,45),'Mirrored S0',14,'#172b42','middle','bold');}}
  if((c.id==='HMI1'||c.id==='VFD1'&&view==='planned')){const pp=c.pins.filter(t=>t.id.startsWith(c.id==='HMI1'?'J1.':'HMI.'));if(pp.length){const x=Math.min(...pp.map(t=>t.x)),y=Math.min(...pp.map(t=>t.y)),w=Math.max(...pp.map(t=>t.x))-x,h=Math.max(...pp.map(t=>t.y))-y;rect(X(o.x+x-3),Y(o.y+y-3),(w+6)*scale,(h+6)*scale,'#17212b','#7c3aed');}}for(const t of c.pins||[]){if(view==='recorded'&&c.id==='VFD1'&&t.id.startsWith('HMI.'))continue;body.push('<circle cx="'+X(o.x+t.x)+'" cy="'+Y(o.y+t.y)+'" r="3.3" fill="'+(t.verified?'#15803d':'#f59e0b')+'" stroke="#172b42" stroke-width=".7"><title>'+esc(c.id+':'+t.id)+'</title></circle>')}
 }
 for(const l of labels){rect(l.xx-l.ww/2,l.yy-13,l.ww,18,'#ffffff',l.c);text(l.xx,l.yy,l.marker,13,l.c,'middle','bold')}
 for(const o of p.asBuiltObservations||[]){
 const c=by.get(o.component),os=o.surface||(c?surfaceOf(c):'backplate');if(os!==sid||(c&&!parts.includes(c)))continue;
 let a=null;if(c&&o.pin){const t=c.pins.find(t=>t.id===o.pin);if(t){const q=pos(p,c,view);a=[q.x+t.x,q.y+t.y]}}
 if(!a&&c&&o.localAnchor){const q=pos(p,c,view);a=[q.x+o.localAnchor[0],q.y+o.localAnchor[1]]}
 if(!a&&Array.isArray(o.start))a=o.start;
 if(!a){if(c){const q=pos(p,c,view);text(X(q.x+c.w/2),Y(q.y)-11,o.id+' · UNTRACED',11,'#b45309','middle','bold')}continue}
 const pts=[a,...(o.drawnPath||[])],drawn=pts.length===1?[a,[a[0],a[1]-5]]:pts;
 const d=drawn.map((q,i)=>(i?'L':'M')+X(q[0])+' '+Y(q[1])).join(' ');
 const physical={red:'#dc2626',black:'#111827',white:'#fafafa',green:'#16a34a','green/yellow':'#16a34a',blue:'#2563eb',unknown:'#64748b'}[o.conductorColor]||'#64748b';
 body.push('<path d="'+d+'" fill="none" stroke="#94a3b8" stroke-width="6"/><path d="'+d+'" fill="none" stroke="'+physical+'" stroke-width="3"/>');
 const z=drawn[drawn.length-1],xx=X(z[0]),yy=Y(z[1]);body.push('<circle cx="'+xx+'" cy="'+yy+'" r="5.2" fill="#fff" stroke="#0369a1" stroke-width="2"><title>'+esc(o.id+' observed physical end, remote endpoint unknown')+'</title></circle>');
 text(xx+6,yy-9,o.id+' · OPEN',12,'#075985','start','bold');
 }
 for(const group of R.harnessGroups(p,sid,wires)){const port=group.port;if(!port)continue;const xx=X(port.x),yy=Y(port.y);body.push('<circle cx="'+xx+'" cy="'+yy+'" r="8" fill="#dbeafe" stroke="#0369a1" stroke-width="2"><title>'+esc('Destination '+group.remote+' · '+group.wires.length+' records; not an electrical junction')+'</title></circle>');if(sid==='backplate'&&p.bottomConnectorPorts?.[group.key])text(xx,yy+18,port.label,11,'#075985','middle','bold');else text(xx+(port.x>bw/2?-12:12),yy-12,port.label+' · '+group.wires.length,13,'#075985',port.x>bw/2?'end':'start','bold');}
 let y=294+mapH+28;
 text(margin,y,'Physical wires and bridges shown; internal links listed below. Orange rings = unresolved paths.',17,'#475569');
 y+=43;text(margin,y,'02 / Connection schedule — exact endpoints and evidence status',24,'#10243b','start','bold');y+=27;
 const cols=[margin+12,margin+145,margin+560,margin+975];
 rect(margin,y,W-2*margin,34,'#17344b');['Marker / kind','From component:terminal','To component:terminal','State / condition'].forEach((v,i)=>text(cols[i],y+23,v,17,'#ffffff','start','bold'));y+=34;
 if(!wires.length){text(margin+12,y+25,'No non-proposed connection records on this surface. This is not evidence of an unwired cabinet.',17,'#92400e');y+=52}
 for(const [i,w] of wires.entries()){
   const a=key(w.from),b=key(w.to),cross=surfaceOf(by.get(w.from.component))!==surfaceOf(by.get(w.to.component)),sf=e=>surfaces.find(s=>s.id===surfaceOf(by.get(e.component)))?.name||surfaceOf(by.get(e.component));
   const marker=w.label||w.id;
   const values=[marker+(marker!==w.id?' / '+w.id:''),a+(cross?' ['+sf(w.from)+']':''),b+(cross?' ['+sf(w.to)+']':''),(w.acCandidate?'BLOCKED AC CANDIDATE':w.status)+(w.condition?' / '+w.condition:'')+(routing[w.id]?.unrouted?' / ROUTE UNRESOLVED':'')];
   const lengths=values.map((v,j)=>wrap(v,[14,37,37,32][j]).length);
   const rh=Math.max(58,Math.max(...lengths)*22+30);
   rect(margin,y,W-2*margin,rh,i%2?'#f1f5f9':'#ffffff','#e2e8f0');rect(margin,y,5,rh,color(w));
   values.forEach((v,j)=>block(cols[j],y+22,v,[14,37,37,32][j],16,j===3&&w.status==='planned'?'#92400e':'#172b42'));
   text(cols[0],y+rh-10,w.kind,13,'#475569');text(cols[1],y+rh-10,'Insulation: '+(w.conductorColor||'unknown')+' / '+(w.conductorColorStatus||'unknown'),13,'#475569');text(cols[2],y+rh-10,cross?'Cross-surface link':'Same surface',13,'#475569');y+=rh;
 }
 y+=45;text(margin,y,'03 / Terminal locator — component ID, local terminal and attached markers',24,'#10243b','start','bold');y+=24;
 for(const c of parts.filter(c=>c.pins?.length)){
   const o=pos(p,c,view),name=c.id+' · '+c.name+'  |  '+c.status+'  |  X '+o.x+' / Y '+o.y+' mm';
   const lines=wrap(name,100),hh=lines.length*23+13;rect(margin,y,W-2*margin,hh,'#e0eaf1');lines.forEach((v,i)=>text(margin+10,y+23+i*23,v,17,'#17344b','start','bold'));y+=hh;
   for(const [i,t] of c.pins.filter(t=>!(view==='recorded'&&c.id==='VFD1'&&t.id.startsWith('HMI.'))).entries()){
    const attached=wires.filter(w=>[w.from,w.to].some(e=>e.component===c.id&&e.pin===t.id)).map(w=>w.label||w.id).join(', ')||'—';
    const vals=[c.id+':'+t.id,'Local X '+t.x+' / Y '+t.y+' mm',t.verified?'verified':'unverified',attached];
    const ns=[35,31,16,51],rh=Math.max(29,...vals.map((v,j)=>wrap(v,ns[j]).length*22+7));
    rect(margin,y,W-2*margin,rh,i%2?'#f8fafc':'#ffffff','#e2e8f0');
    vals.forEach((v,j)=>block([margin+12,margin+410,margin+740,margin+920][j],y+20,v,ns[j],15));y+=rh;
   }
   y+=8;
 }
 const observations=(p.asBuiltObservations||[]).filter(o=>{const c=by.get(o.component);return c&&surfaceOf(c)===sid;});if(observations.length){y+=34;text(margin,y,'04 / As-built observations — not complete electrical paths',24,'#10243b','start','bold');y+=24;for(const o of observations){const line1=o.id+' · '+o.component+' · '+o.state+' · '+o.evidence,ls=wrap(o.description,120),rh=44+ls.length*22;rect(margin,y,W-2*margin,rh,'#eff6ff','#bfdbfe');text(margin+12,y+22,line1,17,'#075985','start','bold');ls.forEach((l,i)=>text(margin+12,y+45+i*22,l,16));y+=rh+5}}
 y+=27;text(margin,y,'Generated from project JSON · compact symbols are schematic · '+view+' / '+sid+' · not a measured cable length or certified schematic.',17,'#475569');
 const H=y+35;
 return '<svg xmlns="http://www.w3.org/2000/svg" width="'+W+'" height="'+H+'" viewBox="0 0 '+W+' '+H+'" font-family="'+font+'"><title>'+esc(s.name+' '+view+' wiring guide')+'</title><desc>Static non-interactive guide with endpoint and terminal schedules. Proposed connections are not verified.</desc><rect width="'+W+'" height="'+H+'" fill="#ffffff"/>'+body.join('\n')+'</svg>\n';
}
function all(p){return (p.surfaces||[{id:'backplate'}]).flatMap(s=>['planned','recorded'].map(v=>({name:file(s.id,v),data:render(p,s.id,v)})))}
const api={render,all,file};if(typeof module==='object'&&module.exports)module.exports=api;else root.CabinetGuides=api;
})(typeof globalThis!=='undefined'?globalThis:this);
