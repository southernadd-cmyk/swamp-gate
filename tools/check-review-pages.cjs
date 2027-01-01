'use strict';
const assert=require('node:assert/strict'),{chromium}=require('playwright'),{spawn}=require('node:child_process'),path=require('node:path');
const R=require('../js/rules.js'),PORT=8166,URL='http://127.0.0.1:'+PORT+'/',pause=ms=>new Promise(r=>setTimeout(r,ms));
const saved=R.newRun('standard',123);saved.phase='play';saved.told=1;
while(saved.phase==='play'){const e=R.tonight(saved);R.decide(saved,!R.brokenBy(e,R.decreesOf(saved)).length)}
assert.equal(saved.phase,'night-over');assert(saved.log.length>2);
(async()=>{const server=spawn(process.execPath,[path.join(__dirname,'serve.cjs'),PORT],{stdio:'ignore'});let browser;
 try{
  for(let i=0;i<50;i++){if(await fetch(URL).then(r=>r.ok).catch(()=>false))break;await pause(100)}
  browser=await chromium.launch(process.env.SWAMP_CHROMIUM_EXECUTABLE?{executablePath:process.env.SWAMP_CHROMIUM_EXECUTABLE,args:['--disable-dev-shm-usage']}:{}); 
  for(const [width,height,auto] of [[1366,768,false],[853,426,false],[390,844,true]]){
   const ctx=await browser.newContext({viewport:{width,height},reducedMotion:'reduce'}),page=await ctx.newPage();
   await page.addInitScript(({auto,saved})=>{
    if(!localStorage.getItem('swamp-gate-run'))localStorage.setItem('swamp-gate-run',JSON.stringify(saved));
    localStorage.setItem('swamp-gate-prefs',JSON.stringify({voice:{enabled:false},scan:{mode:auto?'auto':'manual',interval:1000,parking:'off',filter:50,wait:false}}));
   },{auto,saved});
   await page.goto(URL);await page.locator('#choices .btn').first().waitFor();
   const title=()=>page.textContent('h1'),hi=()=>page.locator('#choices .scan-hi').getAttribute('data-action',{timeout:300}).catch(()=>null);
   const choose=async id=>{const btn=page.locator('[data-action="'+id+'"]');await btn.waitFor();if(auto){await page.locator('[data-action="'+id+'"].scan-hi').waitFor({timeout:15000})}else{for(let i=0;i<16&&!(await btn.evaluate(e=>e.classList.contains('scan-hi')));i++){await page.keyboard.press('Space',{delay:15});await pause(100)}}assert.equal(await hi(),id);await page.keyboard.press('Enter',{delay:15});await pause(100)};
   const keep=async id=>assert.equal(await hi(),id,'highlight after '+await title());
   const layout=async()=>assert(await page.evaluate(()=>[...document.querySelectorAll('#choices .btn')].every(e=>{const r=e.getBoundingClientRect();return r.left>=-1&&r.right<=innerWidth+1&&r.bottom<=innerHeight+2&&e.scrollWidth<=e.clientWidth+2})),'clipped or off-screen choice '+await title());
   const original=await page.evaluate(()=>localStorage.getItem('swamp-gate-run'));
   await choose('continue');assert.match(await title(),/Night 1 is over/);await choose('review');await keep(null);await layout();
   for(let i=1;i<saved.log.length;i++){await choose('next');assert.match(await title(),new RegExp((i+1)+' of '+saved.log.length+'$'));await layout();await keep(i===saved.log.length-1?null:'next');}
   assert.equal(await page.locator('[data-action=next]').count(),0);
   for(let i=saved.log.length-2;i>=0;i--){await choose('previous');assert.match(await title(),new RegExp((i+1)+' of '+saved.log.length+'$'));await layout();await keep(i===0?null:'previous');}
   assert.equal(await page.locator('[data-action=previous]').count(),0);
   await choose('back');await keep('review');assert.match(await title(),/Night 1 is over/);
   assert.equal(await page.evaluate(()=>localStorage.getItem('swamp-gate-run')),original,'review is read-only');
   await choose('main');await choose('how');await keep(null);
   for(let i=1;i<=9;i++){assert.match(await page.textContent('#body'),new RegExp('Page '+i+' of 9'));await layout();assert.equal(await page.locator('[data-action=read]').count(),1);if(i<9){await choose('next');await keep(i===8?null:'next')}}
   assert.equal(await page.locator('[data-action=next]').count(),0);assert.equal(await page.locator('#choices .btn').count(),2);
   assert.match(await page.textContent('#body'),auto?/Wait for your choice, then press your switch/:/Next switch.*Select switch/);
   await choose('read');await choose('back');assert.equal(await title(),'The Swamp Gate');await keep('how');
   assert.equal(await page.evaluate(()=>localStorage.getItem('swamp-gate-run')),original,'guide is read-only');
   await ctx.close();console.log('PASS review boundaries and nine-page guide',width,height,auto?'one switch':'two switches');
  }
 }finally{if(browser)await browser.close();server.kill()}
})().catch(e=>{console.error(e);process.exitCode=1});
