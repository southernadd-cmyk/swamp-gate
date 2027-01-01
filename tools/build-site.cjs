/* Assemble the exact public Pages release, then describe downloadable runtime files. */
'use strict';
const fs=require('node:fs'), path=require('node:path'), {execFileSync}=require('node:child_process');
const root=path.resolve(__dirname,'..'), site=path.join(root,'site');
const runtime=['index.html','favicon.svg','cover.webp','hub.config.json','css','js','assets','CREDITS.md'];
fs.rmSync(site,{recursive:true,force:true});
fs.mkdirSync(site,{recursive:true});
for(const name of [...runtime,'offline-worker.js']) fs.cpSync(path.join(root,name),path.join(site,name),{recursive:true});
execFileSync(process.execPath,[path.join(__dirname,'generate-offline-manifest.cjs'),site,'swamp-gate',...runtime],{stdio:'inherit'});
