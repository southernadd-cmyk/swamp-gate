/* Independently verify the built public runtime inventory, including all exact bytes. */
'use strict';
const fs=require('node:fs'),path=require('node:path'),assert=require('node:assert/strict'),crypto=require('node:crypto'),{execFileSync}=require('node:child_process');
const root=path.resolve(__dirname,'..'),site=path.join(root,'site'),mf=path.join(site,'offline-manifest.json');
const first=fs.readFileSync(mf),manifest=JSON.parse(first),sha=b=>crypto.createHash('sha256').update(b).digest('hex');
const files=[];
function walk(folder=''){
 for(const e of fs.readdirSync(path.join(site,folder),{withFileTypes:true})){
  const rel=folder?folder+'/'+e.name:e.name;
  if(e.isSymbolicLink())throw Error('Unexpected release symlink: '+rel);
  if(e.isDirectory())walk(rel);
  else if(e.isFile()&&!['offline-manifest.json','offline-worker.js'].includes(rel)){
   const b=fs.readFileSync(path.join(site,rel));files.push({path:rel,bytes:b.length,sha256:sha(b)});
  }
 }
}
walk();files.sort((a,b)=>a.path<b.path?-1:a.path>b.path?1:0);
assert.deepEqual(manifest,{schemaVersion:1,gameId:'swamp-gate',version:sha(JSON.stringify(files)),entry:'index.html',files,totalBytes:files.reduce((n,f)=>n+f.bytes,0)});
assert(files.some(f=>f.path==='index.html')&&files.some(f=>f.path==='js/game.js')&&files.some(f=>f.path==='assets/Toadstool.ttf'));
assert.deepEqual(fs.readFileSync(path.join(site,'offline-worker.js')),fs.readFileSync(path.join(root,'offline-worker.js')));
execFileSync(process.execPath,[path.join(__dirname,'generate-offline-manifest.cjs'),site,'swamp-gate','assets','css','js','CREDITS.md','cover.webp','favicon.svg','hub.config.json','index.html'],{stdio:'inherit'});
assert.deepEqual(fs.readFileSync(mf),first,'same release must generate identical manifest regardless of enumeration order');
console.log('Exact Swamp Gate offline runtime verified:',files.length,manifest.totalBytes,manifest.version);
