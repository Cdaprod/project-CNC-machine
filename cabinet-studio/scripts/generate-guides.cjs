#!/usr/bin/env node
'use strict';
const fs=require('node:fs'),path=require('node:path'),g=require('./guide-renderer.js');
const root=path.resolve(__dirname,'..');
const project=process.argv[2]||path.join(root,'projects','cnc-6040.json');
const output=process.argv[3]||path.join(root,'docs','wiring-guides');
const p=JSON.parse(fs.readFileSync(project,'utf8'));
fs.mkdirSync(output,{recursive:true});
for(const f of g.all(p)){if(!/^[a-zA-Z0-9_-]+\.svg$/.test(f.name))throw Error('Invalid surface ID');fs.writeFileSync(path.join(output,f.name),f.data);console.log(f.name)}
