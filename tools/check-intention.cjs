'use strict';
const {chromium}=require('playwright');
const assert=require('node:assert/strict');
const {spawn}=require('node:child_process');
const path=require('node:path');
const {R}=require('../tests/play.cjs');
const PORT=8161,URL='http://127.0.0.1:'+PORT+'/',pause=ms=>new Promise(r=>setTimeout(r,ms));
async function choose(page,label,auto){
 const button=page.locator('#choices .btn').filter({hasText:new RegExp('^'+label.replace(/[.*+?^${}()|[\]\\]/g,'\\$&')+'$')});
 await button.waitFor();
 if(auto){await page.waitForFunction(t=>document.querySelector('#choices .scan-hi')?.textContent===t,label,{timeout:15000});await page.keyboard.press('Enter',{delay:20});await pause(100);return;}
 for(let i=0;i<20;i++){
  if(await button.evaluate(e=>e.classList.contains('scan-hi'))){await page.keyboard.press('Enter',{delay:20});await pause(100);return;}
  await page.keyboard.press('Space',{delay:20});await pause(100);
 }
 throw Error('Cannot choose '+label);
}
async function layout(page){
 assert.ok(await page.evaluate(()=>{
  const visible=[...document.querySelectorAll('#choices .btn')];
  return document.documentElement.scrollWidth<=innerWidth+2&&document.documentElement.scrollHeight<=innerHeight+2&&visible.every(e=>{
   const r=e.getBoundingClientRect();return r.bottom<=innerHeight+2&&r.right<=innerWidth+2&&e.scrollWidth<=e.clientWidth+2;
  });
 }), 'buttons or page overflow: '+await page.textContent('#screen-title'));
}
(async()=>{
 const server=spawn(process.execPath,[path.join(__dirname,'serve.cjs'),PORT],{stdio:'ignore'});let browser;
 try{
  for(let i=0;i<50;i++){if(await fetch(URL).then(r=>r.ok).catch(()=>false))break;await pause(100);}
  browser=await chromium.launch({args:['--enable-unsafe-swiftshader'],...(process.env.SWAMP_CHROMIUM_EXECUTABLE?{executablePath:process.env.SWAMP_CHROMIUM_EXECUTABLE}:{})});
  for(const [width,height,auto] of [[1366,768,false],[853,426,false],[390,844,true]]){
   const ctx=await browser.newContext({viewport:{width,height},reducedMotion:'reduce'}),page=await ctx.newPage(),errors=[];
   page.on('pageerror',e=>errors.push(e.message));
   const old=R.newRun('standard',42);
   await page.addInitScript(({auto,old})=>{
    if(localStorage.getItem('swamp-gate-run'))return;
    Math.random=()=>42 / 2**32; // repeatable new-season seed for the test only
    localStorage.setItem('swamp-gate-best',JSON.stringify({happy:['moss']}));
    localStorage.setItem('swamp-gate-prefs',JSON.stringify({voice:{enabled:false},scan:{mode:auto?'auto':'manual',interval:1000,parking:'off',filter:50,wait:false}}));
    localStorage.setItem('swamp-gate-run',JSON.stringify(old));
   },{auto,old});
   const go=label=>choose(page,label,auto),raw=()=>page.evaluate(()=>localStorage.getItem('swamp-gate-run'));
   await page.goto(URL);await page.locator('#choices .btn').first().waitFor();
   const original=await raw();
   await go('Happy endings: 1 of 12');await go('Choose an intention');await layout(page);
   await go('Next page');await layout(page);
   assert.equal(await page.getByRole('button',{name:'Moss',exact:true}).count(),0,'already happy characters must not appear');
   await go('Back');await go('Choose an intention');await go('Pip');await layout(page);
   assert.match(await page.textContent('#body'),/Intention: Pip/);
   assert.equal(await raw(),original,'choosing a goal did not replace old run');
   await go('Back');await go('Pip');await go('Gentle');
   assert.equal(JSON.parse(await raw()).intention,'pip');
   await go('Next');assert.match(await page.textContent('#body'),/crocodiles patrol the water/);await layout(page);
   await go('Next');assert.match(await page.textContent('#body'),/disguised as a log/);await layout(page);
   await go('Next');assert.match(await page.textContent('#body'),/your intention/);await layout(page);
   await go('Next');await go('I will decide at the gate');
   while(/^New tonight:/.test(await page.textContent('#screen-title'))){
    const next=await page.locator('#choices .btn').first().textContent();await go(next);
   }
   await go('Open the gate');
   assert.match(await page.textContent('#tip'),/Aim: Pip/);
   // Actual user choices through the queue until the first whisper.
   let r=JSON.parse(await raw());
   while(!R.tonight(r).role){
    const e=R.tonight(r);await go(R.brokenBy(e,R.decreesOf(r)).length?'Turn away':'Let through');
    r=JSON.parse(await raw());
   }
   assert.match(await page.textContent('#status'),/Intention: Pip\./);
   assert.equal(await page.locator('#choices .btn').count(),6,'no compulsory extra scan stop');
   assert.match(await page.textContent('#announcer'),/Intention: Pip\./);await layout(page);
   const before=await raw();await page.reload();await go('Continue: night 1');
   assert.equal(await raw(),before);assert.match(await page.textContent('#status'),/Intention: Pip\./);
   assert.deepEqual(errors,[]);
   console.log(width+'x'+height+': '+(auto?'one':'two')+' switch intention, story, public note, saved resume and layout');
   await ctx.close();
  }
 }finally{if(browser)await browser.close();server.kill();}
})().catch(e=>{console.error(e);process.exitCode=1;});
