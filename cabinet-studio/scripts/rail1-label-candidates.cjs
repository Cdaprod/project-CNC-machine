'use strict';
/** Export provisional Rail 1 label text without assigning physical slots or manufacturing authorization. */
const fs=require('node:fs'),path=require('node:path');
const root=path.resolve(__dirname,'..'),p=JSON.parse(fs.readFileSync(path.join(root,'projects/cnc-6040.json'),'utf8'));
const quote=v=>'"'+String(v??'').replace(/"/g,'""')+'"';
const header=['id','candidate_label','bank','conductor_role','functional_branch','physical_terminal','status'];
const rows=p.rail1AsBuilt.labels.map(l=>[l.id,l.candidateText,l.side==='left'?'TBAC-L':'TBAC-R',l.candidateConductorRole,l.candidateCircuit,l.physicalTerminalId||'',l.candidateStatus]);
if(rows.length!==12||rows.some(r=>r[5]))throw Error('Rail 1 candidate manifest may not contain approved physical slots');
const csv=[header,...rows].map(row=>row.map(quote).join(',')).join('\\n')+'\\n';
const dest=path.join(root,'manufacturing/rail1-ac-label-candidates.csv');
fs.writeFileSync(dest,csv);console.log('Generated '+dest);
