// Real game screens: no fake document data or static mockup. Verify the
// desk layout without changing the rule engine, saved run or scan order.
'use strict';
const { chromium } = require('playwright');
const assert = require('node:assert/strict');
const { spawn } = require('node:child_process');
const path = require('node:path');
const { R } = require('../tests/play.cjs');
const PORT=8168, URL='http://127.0.0.1:'+PORT+'/', pause=ms=>new Promise(r=>setTimeout(r,ms));
(async()=>{
 const server=spawn(process.execPath,[path.join(__dirname,'serve.cjs'),PORT],{stdio:'ignore'});let browser;
 try{
  for(let i=0;i<50;i++){if(await fetch(URL).then(r=>r.ok).catch(()=>false))break;await pause(100);}
  browser=await chromium.launch({args:['--disable-gpu'],...(process.env.SWAMP_CHROMIUM_EXECUTABLE?{executablePath:process.env.SWAMP_CHROMIUM_EXECUTABLE}:{})});
  for(const [width,height] of [[1366,768],[1280,720],[853,426],[390,844],[320,568]]){
   const ctx=await browser.newContext({viewport:{width,height},reducedMotion:'reduce'}),p=await ctx.newPage(),errors=[];
   p.on('pageerror',e=>errors.push(e.message));
   const fresh=R.newRun('standard',42);fresh.phase='play';
   await p.addInitScript(g=>{if(localStorage.getItem('swamp-gate-run'))return;localStorage.setItem('swamp-gate-run',JSON.stringify(g));localStorage.setItem('swamp-gate-prefs',JSON.stringify({voice:{enabled:false},scan:{mode:'manual',interval:1000,parking:'off',filter:50,wait:false}}));},fresh);
   const raw=()=>p.evaluate(()=>localStorage.getItem('swamp-gate-run')), ids=()=>p.locator('#choices button').evaluateAll(bs=>bs.map(b=>b.dataset.action));
   async function choose(id){
    const b=p.locator('#choices button[data-action="'+id+'"]');await b.waitFor();
    for(let i=0;i<16;i++){
     if(await b.evaluate(e=>e.classList.contains('scan-hi'))){await p.keyboard.press('Enter',{delay:15});await pause(90);return;}
     await p.keyboard.press('Space',{delay:15});await pause(80);
    }
    throw Error('Cannot choose '+id);
   }
   async function fit(scroll=false,desktopDesk=false){
    await p.evaluate(()=>document.fonts.ready);await pause(70);
    const issues=await p.evaluate(({scroll,desktopDesk})=>{
     const out=[], box=id=>document.getElementById(id).getBoundingClientRect(), elements=['#screen-title','#decrees','#tip','#papers','#status','#choices button'];
     const intersects=(a,b)=>a.left<b.right-2&&a.right>b.left+2&&a.top<b.bottom-2&&a.bottom>b.top+2;
     if(document.documentElement.scrollWidth>innerWidth+2)out.push('horizontal page overflow');
     if(!scroll&&document.documentElement.scrollHeight>innerHeight+2)out.push('vertical page overflow '+document.documentElement.scrollHeight);
     const choices=box('choices'),info=box('info'),status=box('status'),papers=box('papers'),canvas=box('canvas');
     for(const id of ['decrees','tip','papers','status']){
      const e=document.getElementById(id);if(e.hidden||!e.textContent.trim())continue;
      if(intersects(box(id),choices))out.push(id+' overlaps choices');
      if(id!=='status'&&status.height>0&&intersects(box(id),status))out.push(id+' overlaps inspection');
     }
     if(!document.getElementById('papers').hidden&&intersects(papers,canvas))out.push('papers cover visitor');
     if(desktopDesk&&!document.getElementById('papers').hidden&&papers.left<canvas.right-1)out.push('papers not on right desk');
     for(const selector of elements)for(const e of document.querySelectorAll(selector)){
      if(e.hidden||!e.getClientRects().length)continue;
      const r=e.getBoundingClientRect();
      if(e.scrollWidth>e.clientWidth+3||e.scrollHeight>e.clientHeight+3)out.push('clipped '+e.textContent.slice(0,40));
      if(e.tagName==='BUTTON'){
       if(r.height<43)out.push('small control');
       if(!scroll&&r.bottom>innerHeight+2)out.push('offscreen '+e.textContent);
      }
     }
     return out;
    },{scroll,desktopDesk});
    assert.deepEqual(issues,[],width+'x'+height+' '+await p.textContent('#screen-title'));
   }
   await p.goto(URL);await p.waitForSelector('#choices button');await choose('continue');await fit(width<560&&height<740,width>=1200);
   const order=['in','out','look','compare','rules','menu'];assert.deepEqual(await ids(),order);
   const first=await raw();await choose('look');assert.equal(await raw(),first,'looking changed save');await fit(width<560&&height<740,width>=1200);
   // Real paper-bearing entrants from the actual game on nights five and six.
   for(const n of [5,6]){
    const run=R.newRun('standard',42);while(run.night<n)R.nextNight(run);run.phase='play';
    while(!R.tonight(run).papers&&run.index<run.queue.length-1)run.index++;
    assert.ok(R.tonight(run).papers);
    await p.evaluate(g=>localStorage.setItem('swamp-gate-run',JSON.stringify(g)),run);await p.reload();await p.waitForSelector('#choices button');await choose('continue');
    assert.deepEqual(await ids(),order);await fit(width<560,width>=1200);
    const before=await raw(), paper=await p.locator('#papers tr').nth(1).textContent();
    assert.match(paper,/Papers say/);
    assert.equal(await p.locator('#papers tr.later').count(),1,'inspection leaked observed row');
    await choose('look');assert.equal(await raw(),before,'looking changed game state');
    assert.equal(await p.locator('#papers tr.later').count(),0);
    assert.equal(await p.locator('#papers tr').nth(1).textContent(),paper);
    const expected=R.compare(R.toadOf(R.tonight(run)),R.tonight(run).papers).map(r=>r.sees);
    assert.deepEqual(await p.locator('#papers tr').nth(2).locator('td').allTextContents(),expected);
    await fit(width<560,width>=1200);
    // Compare and return, preserving actual observation and scan context.
    await choose('compare');await choose('back');assert.deepEqual(await ids(),order);assert.equal(await raw(),before);
    await fit(width<560,width>=1200);
   }
   // Test the real user setting classes as presentation, not the bridge.
   await p.evaluate(()=>{const e=document.documentElement;e.classList.remove('pixel');e.classList.add('large-text','hc');e.style.setProperty('--highlight','#3fe0ff');});
   await fit(true);await p.keyboard.press('Space',{delay:15});await pause(80);
   const target=p.locator('#choices .scan-hi');assert.equal(await target.count(),1);
   assert.ok(await target.evaluate(e=>{const r=e.getBoundingClientRect();return r.top>=-1&&r.bottom<=innerHeight+1;}));
   await p.emulateMedia({forcedColors:'active',reducedMotion:'reduce'});await fit(true);
   assert.deepEqual(errors,[]);
   console.log(width+'x'+height+': six unchanged choices, real saved papers and observed evidence, inspect/compare return, large/contrast/forced colours, all essential regions visible');
   await ctx.close();
  }
 }finally{await browser?.close();server.kill();}
})().catch(e=>{console.error(e);process.exitCode=1});
