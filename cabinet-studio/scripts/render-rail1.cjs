'use strict';
/** Render owner-confirmed functional Rail 1 topology and four-terminal Phoenix Contact inventory from project JSON. */
const fs=require('node:fs'),path=require('node:path');
const render=function render(p){
 const a=p.rail1AsBuilt,by=new Map(p.components.map(c=>[c.id,c])),out=[];
 if(a.banks[0].blockIds.length!==3||a.banks[1].blockIds.length!==5)throw Error('Rail 1 model no longer matches owner inventory');
 const esc=s=>String(s).replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&apos;'}[c]));
 const text=(x,y,s,size=15,color='#dce5f1',weight=400,anchor='start')=>out.push(`<text x="${x}" y="${y}" fill="${color}" font-size="${size}" font-weight="${weight}" text-anchor="${anchor}">${esc(s)}</text>`);
 const rect=(x,y,w,h,fill,stroke='#566a80',radius=5)=>out.push(`<rect x="${x}" y="${y}" width="${w}" height="${h}" rx="${radius}" fill="${fill}" stroke="${stroke}"/>`);
 const path=(d,color='#90a7bb',sw=2,dash='')=>out.push(`<path d="${d}" stroke="${color}" stroke-width="${sw}" ${dash?`stroke-dasharray="${dash}"`:''} fill="none" marker-end="url(#arr)"/>`);
 const box=(x,y,w,h,title,subtitle,tone='#7da8cc')=>{rect(x,y,w,h,'#27374b',tone);text(x+12,y+22,title,15,'#f2f8ff',700);if(subtitle)text(x+12,y+41,subtitle,11,'#b9c8d8')};
 out.push('<svg xmlns="http://www.w3.org/2000/svg" width="1200" height="820" viewBox="0 0 1200 820" role="img" aria-label="CNC cabinet Rail 1 owner-reported AC distribution, Phoenix Contact terminal inventory and functional traces"><title>Cabinet Studio · Rail 1 AC distribution</title><desc>Illustrative functional topology. Eight Phoenix Contact double-level blocks modeled with four terminals each. Not a physically verified or energized conductor wiring diagram.</desc><defs><marker id="arr" markerWidth="5" markerHeight="5" refX="4.4" refY="2.5" orient="auto"><path d="M0 0 L5 2.5 L0 5" fill="#90a7bb"/></marker></defs>');
 rect(0,0,1200,820,'#101a2b','#101a2b',0);
 text(40,43,'RAIL 1 / OWNER-CONFIRMED FUNCTIONAL TOPOLOGY',25,'#f4f8fd',700);
 text(40,69,'3 upstream + 5 downstream double-level blocks · 12 observed wire ends · proposed label text',15,'#b8c9da');
 rect(38,94,1124,256,'#17283d','#445970',9);rect(62,202,1076,19,'#5e6c7c','#a9b7c4',1);
 function terminal(x,id){
  const c=by.get(id);if(!c||c.pins.length!==4)throw Error('Expected Phoenix Contact four-pin block '+id);
  const top=138,height=143,width=26;
  rect(x,top,width,height,'#c3ccd4','#667586',3);
  rect(x+3,top+7,width-6,height-14,'#e1e5e9','#9ca7b0',1);
  // Two independent levels, each with an input and output terminal marker.
  for(let i=0;i<2;i++){
   const px=x+8+i*10,col=i===0?'#c95e6b':'#408cba';
   out.push(`<circle cx="${px}" cy="${top+12}" r="3.8" fill="${col}" stroke="#5b6978"/>`);
   out.push(`<circle cx="${px}" cy="${top+height-12}" r="3.8" fill="${col}" stroke="#5b6978"/>`);
   text(px,top+67,i===0?'L':'N',9,'#283c55',700,'middle');
  }
  const title=`${id}: ${c.w} x ${c.h} mm provisional; ${c.pins.map(q=>q.id).join(', ')}`;
  out.push(`<title>${esc(title)}</title>`);
  text(x+width/2,top+height+14,id.replace('TBAC-',''),10,'#e6f1ff',700,'middle');
 }
 const leftX=[277,310,343],rightX=[710,743,776,809,842];
 a.banks[0].blockIds.forEach((id,i)=>terminal(leftX[i],id));
 a.banks[1].blockIds.forEach((id,i)=>terminal(rightX[i],id));
 box(77,165,98,80,'S0','Disconnect','#dbac61');
 box(192,165,65,80,'Q0','Breaker','#c8d0dc');
 box(402,165,132,80,'K1','CJX2-1810','#6e9ad9');
 box(545,165,66,80,'F8-11','Auxiliary','#ceb47b');
 box(906,165,79,80,'QF1','PSU-01','#8ab3d5');
 box(998,165,65,80,'QF2','VFD L*','#8ab3d5');
 box(1069,165,65,80,'QF3','VFD N*','#8ab3d5');
 text(279,127,'TBAC-L · UNSWITCHED',14,'#f2c477',700);
 text(711,127,'TBAC-R · SWITCHED',14,'#79d1ff',700);
 path('M175 206 H192');path('M257 206 H275');path('M369 206 H402','#e6bd66',2.3,'5 4');
 path('M611 206 H708','#79d1ff',2.4,'5 4');path('M868 206 H905','#79d1ff',2.4,'5 4');
 text(40,325,'FOUR logical terminal positions per block: U.in / U.out (L), L.in / L.out (N). Physical slots not assigned.',13,'#cadbea');
 rect(38,365,1124,269,'#17283d','#445970',9);
 text(57,392,'FUNCTIONAL EQUIPMENT PATHS · not terminal-to-terminal wiring',16,'#f2f8ff',700);
 box(57,411,174,62,'AC bulkhead','L / N / PE');
 box(252,411,176,62,'S0 → Q0','Main disconnect + CB');
 box(451,411,167,62,'TBAC-L','Unswitched L / N','#dfad60');
 box(653,411,145,62,'K1','Main contactor');
 box(836,411,169,62,'TBAC-R','Switched L / N','#79d1ff');
 path('M231 440 H252');path('M428 440 H451');path('M618 440 H653');path('M798 440 H836','#79d1ff',2.3,'5 4');
 box(57,525,181,61,'PE1 DIN rail','Protective earth','#74c8a1');
 box(270,525,165,61,'PSU-02','24 V control supply','#dfad60');
 box(456,525,224,61,'F8-11 · K1 coil','Latch/aux relationship','#dfad60');
 box(718,525,182,61,'QF1 → PSU-01','Switched supply','#79d1ff');
 box(916,525,216,61,'QF2/QF3 → VFD','Filter and VFD','#79d1ff');
 path('M145 473 V525','#74c8a1',2,'5 5');
 path('M531 473 V505 H352 V525','#dfad60',2,'5 5');
 path('M435 556 H456','#dfad60',2,'5 5');
 path('M920 473 V525','#79d1ff',2,'5 5');
 path('M945 473 V498 H1013 V525','#79d1ff',2,'5 5');
 text(57,612,'S0 and K1 are conditional control states in Studio, not measured continuity or voltage.',12,'#becfdf');
 rect(38,652,1124,118,'#1c3048','#445970',9);
 text(57,678,'12 CANDIDATE CONDUCTOR LABELS · NOT YET ASSIGNED TO PHYSICAL SLOTS',15,'#f2f8ff',700);
 for(const [side,x]of[['left',58],['right',630]]){
  a.labels.filter(l=>l.side===side).forEach((l,i)=>{
   rect(x+i*88,692,80,35,side==='left'?'#694b2e':'#294d6d',side==='left'?'#c89149':'#65abd8',4);
   text(x+i*88+40,715,l.candidateText||l.text,14,'#fff',700,'middle');
  });
 }
 text(58,753,'Proposed labels and bridge groups require physical slot mapping before ZBF6 printing or installation.',12,'#c5d3e4');
 text(40,800,'SOURCE projects/cnc-6040.json · rail1AsBuilt · schematic geometry, not a measured scale drawing',12,'#8ea5b8');
 out.push('</svg>');
 return out.join('\n')+'\n';
};
const project=JSON.parse(fs.readFileSync(path.join(__dirname,'../projects/cnc-6040.json'),'utf8'));
const dest=path.join(__dirname,'../docs/rail1-functional.svg');
fs.writeFileSync(dest,render(project));
console.log('Generated '+dest);
