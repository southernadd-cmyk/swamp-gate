/* Install the exact public release through the Hub cache contract, then play
 * real game controls in a same-origin Hub protocol fixture while disconnected.
 * The minimal fixture shell is itself cached to exercise closing/reopening the
 * browser tab; the Hub's actual shell is tested separately. All profiles are disposable. */
'use strict';
const {chromium}=require('playwright');
const assert=require('node:assert/strict'),fs=require('node:fs'),path=require('node:path'),http=require('node:http');
const R=require('../js/rules.js'),root=path.resolve(__dirname,'../site');
const manifest=JSON.parse(fs.readFileSync(path.join(root,'offline-manifest.json')));
const profile='1'.repeat(32),other='2'.repeat(32),saveKey='switch-hub-save-v1:'+profile+':swamp-gate:run',otherKey='switch-hub-save-v1:'+other+':swamp-gate:run';
const fixture=`<!doctype html><html><body><button id="launch">Launch</button><div id="holder"></div>
<script>
window.settings=JSON.parse(localStorage.getItem('narbe-scan-settings')||'null')||{autoScan:false,scanInterval:1000,parking:'off',waitForSpeech:true,spaceBrake:false,inputSensitivity:50};
window.launch=(version,offline=true,entry='index.html')=>{
 const frame=document.createElement('iframe');frame.id='game';frame.title='Swamp Gate';frame.style='width:100%;height:95vh;border:0';
 frame.sandbox='allow-scripts allow-same-origin allow-pointer-lock';
 frame.src='/swamp-gate/'+entry+'?hubProfile='+('1'.repeat(32))+(offline?'&hubOffline=1&hubOfflineVersion='+version:'');
 document.getElementById('holder').replaceChildren(frame);
};
addEventListener('message',e=>{
 const frame=document.querySelector('#game');
 if(e.origin!==location.origin||e.source!==frame?.contentWindow)return;
 const type=e.data?.type;
 if(type==='narbe-scan-settings-request')frame.contentWindow.postMessage({type:'narbe-scan-settings-changed',settings},location.origin);
 if(type==='narbe-voice-settings-request')frame.contentWindow.postMessage({type:'narbe-voice-settings-changed',settings:JSON.parse(localStorage.getItem('narbe-voice-settings'))},location.origin);
 if(type==='switch-hub-display-settings-request')frame.contentWindow.postMessage({type:'switch-hub-display-settings-changed',settings:{reducedMotion:true,highlight:'yellow'}},location.origin);
 if(e.data?.action==='focusBackButton'){frame.remove();document.getElementById('launch').focus();}
});
</script></body></html>`;
const fixtureWorker="self.addEventListener('install',e=>e.waitUntil((async()=>{const c=await caches.open('test-swamp-hub-shell');await c.add('/switch/');await self.skipWaiting()})()));self.addEventListener('activate',e=>e.waitUntil(self.clients.claim()));self.addEventListener('fetch',e=>{if(e.request.mode==='navigate')e.respondWith(caches.match('/switch/'))})";
const types={'.html':'text/html','.js':'text/javascript','.css':'text/css','.json':'application/json','.svg':'image/svg+xml','.png':'image/png','.webp':'image/webp','.woff2':'font/woff2','.ttf':'font/ttf','.md':'text/plain','.txt':'text/plain'};
const hits=[];
const server=http.createServer((req,res)=>{
 const u=new URL(req.url,'http://localhost');hits.push(u.pathname);
 const send=(code,type,body)=>{res.writeHead(code,{'Content-Type':type,'Cache-Control':'no-store'});res.end(body);};
 if(u.pathname==='/switch/')return send(200,'text/html',fixture);
 if(u.pathname==='/switch/worker.js')return send(200,'text/javascript',fixtureWorker);
 if(u.pathname==='/swamp-gate/network-only.txt')return send(200,'text/plain','live network');
 if(!u.pathname.startsWith('/swamp-gate/'))return send(404,'text/plain','Not found');
 const file=path.resolve(root,decodeURIComponent(u.pathname.slice('/swamp-gate/'.length)||'index.html'));
 if(!file.startsWith(root+path.sep)||!fs.existsSync(file)||!fs.statSync(file).isFile())return send(404,'text/plain','Not found');
 return send(200,types[path.extname(file)]||'application/octet-stream',fs.readFileSync(file));
});
const pause=ms=>new Promise(r=>setTimeout(r,ms));
async function playProfile(browser,origin,auto){
 const context=await browser.newContext({viewport:auto?{width:390,height:844}:{width:1280,height:720},reducedMotion:'reduce'});
 let page=await context.newPage();const errors=[];
 page.on('pageerror',e=>errors.push(e.message));
 // Repeatable seed, but no game run injected: every gate decision uses actual controls.
 await context.addInitScript(auto=>{
  if(!location.pathname.startsWith('/swamp-gate/'))return;
  Math.random=()=>42/2**32;
  const cloud={name:'Cloud',lang:'en-GB',localService:false},local={name:'Device',lang:'en-GB',localService:true};
  window.__spoken=[];
  Object.defineProperty(window,'SpeechSynthesisUtterance',{configurable:true,value:function(text){this.text=text;}});
  Object.defineProperty(window,'speechSynthesis',{configurable:true,value:{
   getVoices:()=>auto?[cloud,local]:[cloud],cancel(){},speak(u){window.__spoken.push(u.voice?.name||'default');setTimeout(()=>u.onend?.(),0);}
  }});
 },auto);
 await page.goto(origin+'/switch/');
 await page.evaluate(({auto,otherKey})=>{
  settings.autoScan=auto;
  localStorage.setItem('narbe-scan-settings',JSON.stringify(settings));
  localStorage.setItem('narbe-voice-settings',JSON.stringify({ttsEnabled:true,voiceName:'Cloud',voiceIndex:0}));
  localStorage.setItem(otherKey,'{"sentinel":"other profile"}');
  localStorage.setItem('swamp-gate-run','{"sentinel":"standalone"}');
 },{auto,otherKey});
 const installed=await page.evaluate(async()=>{
  const base=new URL('/swamp-gate/',location.origin),hex=b=>Array.from(new Uint8Array(b),x=>x.toString(16).padStart(2,'0')).join('');
  const digest=async b=>hex(await crypto.subtle.digest('SHA-256',b));
  const m=await (await fetch(new URL('offline-manifest.json',base),{cache:'no-store'})).json();
  if(await digest(new TextEncoder().encode(JSON.stringify(m.files)))!==m.version)throw Error('Invalid manifest digest');
  const cacheName='switch-hub-offline-v1:'+m.gameId+':'+m.version,cache=await caches.open(cacheName);
  for(const file of m.files){
   const u=new URL(file.path,base),response=await fetch(u,{cache:'no-store'});
   if(!response.ok)throw Error('Missing '+file.path);
   const bytes=await response.clone().arrayBuffer();
   if(bytes.byteLength!==file.bytes||await digest(bytes)!==file.sha256)throw Error('Wrong '+file.path);
   await cache.put(u.href,response);
  }
  const game=await (await cache.match(new URL('hub.config.json',base).href)).json();
  const pointer={schemaVersion:1,gameId:m.gameId,version:m.version,cacheName,totalBytes:m.totalBytes,game:{...game,path:base.pathname},entry:m.entry,files:m.files};
  await (await caches.open('switch-hub-offline-meta-v1')).put(new URL('offline-installed.json',base).href,new Response(JSON.stringify(pointer),{headers:{'Content-Type':'application/json'}}));
  await cache.put(new URL('network-only.txt',base).href,new Response('not in manifest'));
  const reg=await navigator.serviceWorker.register(new URL('offline-worker.js',base).href,{scope:base.pathname});
  const end=Date.now()+15000;
  while(!reg.active||reg.active.state!=='activated'){
   if(Date.now()>end)throw Error('Worker did not activate');
   await new Promise(r=>setTimeout(r,100));
  }
  await navigator.serviceWorker.register('/switch/worker.js',{scope:'/switch/'});
  await navigator.serviceWorker.ready;
  return {version:m.version,cacheName,files:m.files.length};
 });
 assert.equal(installed.version,manifest.version);assert.equal(installed.files,manifest.files.length);
 const raw=()=>page.evaluate(k=>localStorage.getItem(k),saveKey);
 assert.equal(await raw(),null,'installation must not write a save');
 async function launch(offline=true,entry='index.html',version=installed.version){
  await page.evaluate(({version,offline,entry})=>window.launch(version,offline,entry),{version,offline,entry});
  await page.frameLocator('#game').locator('#choices button').first().waitFor({timeout:30000});
  const frame=page.frames().find(f=>f.url().includes('/swamp-gate/'));
  await frame.locator('#screen-title').click();
  await frame.waitForFunction(()=>navigator.serviceWorker.controller?.scriptURL.endsWith('/swamp-gate/offline-worker.js'));
  return frame;
 }
 async function choose(frame,id){
  const button=frame.locator('#choices button[data-action="'+id+'"]');await button.waitFor();
  if(auto)await frame.waitForFunction(id=>document.querySelector('#choices .scan-hi')?.dataset.action===id,id,{timeout:40000});
  else for(let i=0;!(await button.evaluate(e=>e.classList.contains('scan-hi')));i++){
   assert.ok(i<20,'Cannot scan '+id);await page.keyboard.press('Space',{delay:20});await pause(90);
  }
  await page.keyboard.press('Enter',{delay:20});await pause(120);
 }
 async function exit(frame){
  await choose(frame,'exit');await page.locator('#game').waitFor({state:'detached'});assert.equal(await page.locator('#launch').evaluate(e=>e===document.activeElement),true);
 }
 let frame=await launch(false);assert.equal(await frame.evaluate(()=>fetch('network-only.txt').then(r=>r.text())),'live network');
 await exit(frame);assert.equal(await raw(),null);
 const beforeHits=hits.length;await context.setOffline(true);
 frame=await launch();assert.equal(await frame.locator('#screen-title').textContent(),'The Swamp Gate');
 assert.equal(await frame.locator('.offline-speech-note').textContent(),auto?'Offline device voice (may vary). Text remains available.':'Offline speech unavailable. Text remains available.');
 assert(await frame.locator('.offline-speech-note').isVisible(),'speech availability is visible even in compact layout');
 if(!auto)assert.match(await frame.locator('#announcer').textContent(),/The Swamp Gate/);
 assert.deepEqual(await frame.evaluate(()=>[...new Set(window.__spoken)]),auto?['Device']:[],'offline must use only known local speech, or immediately use text');
 assert.equal(await frame.evaluate(()=>fetch('network-only.txt').then(r=>r.status)),503,'unlisted asset refused even if cached');
 assert.equal(await frame.evaluate(async()=>{const r=await fetch('assets/toadz.png?cachebust=123');return (await r.arrayBuffer()).byteLength;}),manifest.files.find(f=>f.path==='assets/toadz.png').bytes,'asset query normalizes');
 await choose(frame,'new');await choose(frame,'standard');
 for(let n=0;n<30&&!await frame.locator('#choices [data-action=start]').count();n++){
  const actions=await frame.locator('#choices button').evaluateAll(bs=>bs.map(b=>b.dataset.action));
  if(actions.includes('skip'))await choose(frame,'skip');
  else if(actions.includes('next'))await choose(frame,'next');
  else throw Error('Unexpected opening menu: '+actions);
 }
 await choose(frame,'start');
 const opening=await raw();assert.equal(JSON.parse(opening).phase,'play');
 await choose(frame,'look');assert.equal(await raw(),opening,'inspection must not write the run');
 async function decision(){
  const before=JSON.parse(await raw()),e=R.tonight(before);
  const admit=e.role==='friend'?R.seatsLeft(before)>0:!R.brokenBy(e,R.decreesOf(before)).length;
  await choose(frame,admit?'in':'out');
  if(await frame.locator('#choices [data-action=give]').count())await choose(frame,'give');
  const after=JSON.parse(await raw());assert.equal(after.log.length,before.log.length+1,'real gate decision must persist');
 }
 await decision();
 const midway=await raw();assert.equal(JSON.parse(midway).phase,'play');
 await choose(frame,'menu');await exit(frame);
 const cdp=await context.newCDPSession(page);await cdp.send('ServiceWorker.enable');await cdp.send('ServiceWorker.stopAllWorkers');await cdp.detach();
 await page.close();page=await context.newPage();page.on('pageerror',e=>errors.push(e.message));
 await page.goto(origin+'/switch/',{waitUntil:'domcontentloaded'});
 assert.ok(await page.evaluate(()=>navigator.serviceWorker.controller?.scriptURL.endsWith('/switch/worker.js')));
 frame=await launch(true,''); // root and index.html name the same cached entry
 await choose(frame,'continue');assert.equal(await raw(),midway,'offline resume exact saved gate state');
 while(JSON.parse(await raw()).phase==='play')await decision();
 const done=await raw(),run=JSON.parse(done);assert.equal(run.phase,'night-over');
 const review=R.gateReview(run);assert.ok(review.length>1);
 await choose(frame,'review');
 assert.match(await frame.locator('#screen-title').textContent(),/^Night 1 gate review/);
 assert.deepEqual(await frame.locator('#body p').allTextContents(),['Toad '+review[0].number+'. '+review[0].decision,review[0].feedback,...(review[0].suspicion?[review[0].suspicion]:[])]);
 await choose(frame,'next');assert.equal(await raw(),done,'review is read-only');
 await choose(frame,'back');await choose(frame,'main');await exit(frame);
 frame=await launch();await choose(frame,'continue');assert.equal(await raw(),done,'completed night must reopen offline');
 assert.match(await frame.locator('#screen-title').textContent(),/^Night 1 is over/);
 await choose(frame,'review');await choose(frame,'back');await choose(frame,'main');await exit(frame);
 assert.deepEqual(hits.slice(beforeHits).filter(x=>x.startsWith('/swamp-gate/')&&x!=='/swamp-gate/offline-worker.js'),[],'disconnected game runtime must never hit HTTP');
 // Wrong pin and missing asset must fail closed even when the server is online.
 await context.setOffline(false);
 const wrong=await context.newPage();
 const bad=await wrong.goto(origin+'/swamp-gate/index.html?hubOffline=1&hubOfflineVersion='+'0'.repeat(64));
 assert.equal(bad.status(),503);await wrong.close();
 frame=await launch();
 const missing=await frame.evaluate(async name=>{
  const url=new URL('assets/props.png',location.href).href,cache=await caches.open(name),original=await cache.match(url);
  await cache.delete(url);const result=await fetch(url);await cache.put(url,original);return result.status;
 },installed.cacheName);
 assert.equal(missing,503,'missing verified asset must never fetch newer network file');await exit(frame);
 assert(!hits.slice(beforeHits).includes('/swamp-gate/assets/props.png'),'offline snapshot fetched a live asset');
 const protectedSaves=await page.evaluate(otherKey=>[localStorage.getItem(otherKey),localStorage.getItem('swamp-gate-run')],otherKey);
 assert.deepEqual(protectedSaves,['{"sentinel":"other profile"}','{"sentinel":"standalone"}']);
 assert.equal(await page.evaluate(()=>JSON.parse(localStorage.getItem('narbe-voice-settings')).voiceName),'Cloud','offline voice fallback must not replace preference');
 assert.deepEqual(errors,[]);
 await context.close();
 console.log((auto?'one':'two')+' switch: verified download, ordinary live launch, disconnected gate decisions, read-only review, exact mid-night and completed-night resume, isolated profiles and in-game Hub return; wrong version/missing/unlisted assets rejected');
}
(async()=>{
 await new Promise(resolve=>server.listen(0,'127.0.0.1',resolve));
 const origin='http://127.0.0.1:'+server.address().port;
 let browser;
 try{
  browser=await chromium.launch({args:['--disable-gpu','--no-sandbox'],...(process.env.SWAMP_CHROMIUM_EXECUTABLE?{executablePath:process.env.SWAMP_CHROMIUM_EXECUTABLE}:{})});
  for(const auto of [false,true])await playProfile(browser,origin,auto);
 }finally{await browser?.close();server.close();}
})().catch(e=>{console.error(e);process.exitCode=1;});
