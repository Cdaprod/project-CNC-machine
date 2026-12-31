#!/usr/bin/env node
'use strict';
const fs=require('node:fs'),path=require('node:path');
const render=function render(p){
 const esc=s=>String(s??"").replace(/[&<>"']/g,x=>({"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;","'":"&apos;"}[x]));
 const r=n=>Math.round(Number(n)||0),t=(x,y,v,size=13,c="#dce9f4")=>`<text x="${r(x)}" y="${r(y)}" font-family="Arial,sans-serif" font-size="${size}" fill="${c}">${esc(v)}</text>`;
 const box=(x,y,w,h,c="#172937",s="#547188")=>`<rect x="${r(x)}" y="${r(y)}" width="${r(w)}" height="${r(h)}" rx="5" fill="${c}" stroke="${s}"/>`;
 const color=d=>({PE:"#62dca2",shield:"#f2bf60",AC:"#f09a81",motion:"#b998f6",signal:"#7bc2f0",control:"#eac37e",return:"#b3c4cf"})[d]||"#8197ae";
 const surface=[["backplate","Main cabinet backplate",35,170,810,760],["door","Cabinet door",865,170,500,760],["panel-a","Bottom panel A / motors + limits",1385,170,500,280],["panel-b","Bottom panel B / spindle + auxiliary",1385,475,500,280],["machine","Machine / field",1385,780,500,360]];
 const by=new Map(p.components.map(c=>[c.id,c])),a=[];
 for(const [id,name,x,y,w,h] of surface){
  a.push(box(x,y,w,h));a.push(t(x+15,y+29,name,20,"#fff"));
  const bounds=id==="backplate"?p.cabinet:p.surfaces.find(s=>s.id===id),sw=+bounds?.width||450,sh=+bounds?.height||550,scale=Math.min((w-34)/sw,(h-65)/sh);
  const ox=x+(w-sw*scale)/2,oy=y+45+(h-65-sh*scale)/2;
  const xy=(c,pin)=>{const pos=c.plannedPosition||c;return [ox+(+pos.x+(+pin?.x||0))*scale,oy+(+pos.y+(+pin?.y||0))*scale]};
  for(const wire of p.connections){
   if(wire.kind==="internal"||wire.status==="removed")continue;
   const c=by.get(wire.from.component),d=by.get(wire.to.component);
   if(!c||!d)continue;
   const cs=c.surface||"backplate",ds=d.surface||"backplate";
   if(cs!==id&&ds!==id)continue;
   const ep=cs===id?xy(c,c.pins.find(z=>z.id===wire.from.pin)):null;
   const fp=ds===id?xy(d,d.pins.find(z=>z.id===wire.to.pin)):null;
   const v=ep||fp; if(!v)continue;
   let path;if(ep&&fp){const mid=(ep[0]+fp[0])/2;path=`M${r(ep[0])} ${r(ep[1])} H${r(mid)} V${r(fp[1])} H${r(fp[0])}`;}
   else {const edge=v[0]<x+w/2?x+11:x+w-11;path=`M${r(v[0])} ${r(v[1])} H${r(edge)}`;}
   a.push(`<path d="${path}" stroke="${color(wire.domain)}" stroke-width="${wire.domain==="shield"?2.8:1.3}" stroke-dasharray="${wire.status==="planned"?"5 4":"none"}" fill="none" opacity=".8"><title>${esc(wire.id+" "+wire.from.component+"."+wire.from.pin+" to "+wire.to.component+"."+wire.to.pin)}</title></path>`);
  }
  const cs=p.components.filter(c=>(c.surface||"backplate")===id&&c.status!=="removed"&&c.placementState!=="unplaced");
  for(const c of cs){const [cx,cy]=xy(c),cw=(+c.w||1)*scale,ch=(+c.h||1)*scale;
   a.push(box(cx,cy,Math.max(2,cw),Math.max(2,ch),c.id==="J-SPINDLE"?"#7d5e2f":["rail","duct"].includes(c.kind)?"#344756":"#354e62",c.id==="J-SPINDLE"?"#ffd681":"#728ba1"));
   if(!["rail","duct"].includes(c.kind)&&cw>18&&ch>9)a.push(t(cx+3,cy+Math.max(11,ch/2),c.id,Math.min(12,Math.max(7,cw/(c.id.length*.67))),"#fff"));
   for(const pt of c.pins||[]){const [px,py]=xy(c,pt);a.push(`<circle cx="${r(px)}" cy="${r(py)}" r="${c.id==="J-SPINDLE"&&pt.id==="5"?4:1.8}" fill="${c.id==="J-SPINDLE"&&pt.id==="5"?"#ffd681":"#bed5df"}"><title>${esc(c.id+"."+pt.id)}</title></circle>`)}
  }
  a.push(t(x+12,y+h-12,`${cs.length} components; geometry not verified`,12,"#a7bfd0"));
 }
 a.push(box(35,955,1330,280,"#172937","#d3a95a"));a.push(t(57,990,"SPINDLE BULKHEAD: FIVE SEPARATE CONTACTS (PROPOSED)",23,"#ffd582"));
 const pins=[["1","U","#eb9b7b"],["2","V","#c1d4dc"],["3","W","#b99ff2"],["4","PE · dedicated protective earth","#62dca2"],["5","SHIELD DRAIN · no shared PE pin","#f2bf60"]];
 pins.forEach(([n,label,col],i)=>{const yy=1015+42*i;a.push(`<path d="M65 ${yy} H625" stroke="${col}" stroke-width="4"/>`);a.push(`<circle cx="350" cy="${yy}" r="12" fill="#182533" stroke="${col}" stroke-width="2"/>`);a.push(t(345,yy+5,n,15,"#fff"));a.push(t(670,yy+5,label,16,col));});
 a.push(t(57,1220,"Field shield endpoint is modeled unbonded to spindle chassis; verify contact/EMC bond in actual hardware.",13,"#ffd582"));
 const cols=3,rows=Math.ceil(p.connections.length/cols),top=1340,line=20,height=top+rows*line+90;
 a.push(t(35,1300,`COMPLETE PROPOSED PROJECT CONNECTION SCHEDULE · ${p.connections.length} records`,24,"#fff"));
 const ordered=[...p.connections].sort((u,v)=>u.id.localeCompare(v.id));
 ordered.forEach((w,i)=>{const col=Math.floor(i/rows),row=i%rows,x=35+col*627,y=top+row*line;
  a.push(box(x,y-15,614,20,row%2?"#172937":"#22384a","#22384a"));
  a.push(`<rect x="${x}" y="${y-15}" width="4" height="20" fill="${color(w.domain)}"/>`);
  const label=`${w.id}  ${w.from.component}.${w.from.pin} → ${w.to.component}.${w.to.pin} [${w.status}]`;
  a.push(t(x+10,y,label.length>88?label.slice(0,85)+"...":label,11,"#e4edf5"));
 });
 a.push(t(35,height-35,"REFERENCE ONLY · Model endpoints are proposals and schematic paths are not measured wiring routes.",17,"#ffd582"));
 a.push(t(35,height-12,"Check PE continuity, connector specifications, chassis bonding and 360-degree shielding options before energization.",13,"#b9cbd9"));
 return `<svg xmlns="http://www.w3.org/2000/svg" width="1920" height="${height}" viewBox="0 0 1920 ${height}" role="img" aria-labelledby="title desc"><title id="title">Cabinet Studio proposed wiring with five-contact spindle bulkhead</title><desc id="desc">Five cabinet surfaces and every connection from the current source model. Proposed fifth pin is shield drain separate from fourth protective earth.</desc><rect width="1920" height="${height}" fill="#0d1925"/>${t(35,58,"CABINET STUDIO · COMPLETE PROPOSED WIRING",32,"#fff")}${t(35,89,`CNC-6040 · ${p.components.length} components · ${p.connections.length} connections · 5-contact proposed spindle connector`,17,"#b7cadb")}${t(35,113,"Latest project topology; route geometry conceptual. Not an electrical commissioning approval.",15,"#ffd582")}${a.join("\n")}</svg>\n`;
};
if(require.main===module){const root=path.resolve(__dirname,'..');const input=process.argv[2]||path.join(root,'projects/cnc-6040.json'),output=process.argv[3]||path.join(root,'docs/cabinet-proposed-wiring-5pin.svg');fs.mkdirSync(path.dirname(output),{recursive:true});fs.writeFileSync(output,render(JSON.parse(fs.readFileSync(input,'utf8'))));console.log(output)}
module.exports=render;
