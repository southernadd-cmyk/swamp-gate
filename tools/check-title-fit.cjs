'use strict';
const { chromium } = require('playwright');
const assert = require('node:assert/strict');
const { spawn } = require('node:child_process');
const path = require('node:path');
const R = require('../js/rules.js');
const port = Number(process.env.CHECK_PORT) || 8179, url = 'http://127.0.0.1:' + port + '/';
const wait = ms => new Promise(r => setTimeout(r,ms));
(async()=>{
  const server=spawn(process.execPath,[path.join(__dirname,'serve.cjs'),port],{stdio:'ignore'});
  let browser;
  try {
    for(let i=0;i<50;i++){if(await fetch(url).then(r=>r.ok).catch(()=>false))break;await wait(100)}
    browser=await chromium.launch({args:['--disable-gpu','--no-sandbox'],...(process.env.SWAMP_CHROMIUM_EXECUTABLE?{executablePath:process.env.SWAMP_CHROMIUM_EXECUTABLE}:{})});
    for(const [width,height] of [[382,773],[390,844],[1366,720]]) for(const large of [false,true]) for(const mode of ['online','local','unavailable']) for(const saved of [false,true]){
      const ctx=await browser.newContext({viewport:{width,height},reducedMotion:'reduce'}),page=await ctx.newPage(),errors=[];
      page.on('pageerror',e=>errors.push(e.message));
      await page.addInitScript(({large,mode,saved,run})=>{
        localStorage.setItem('swamp-gate-display',JSON.stringify({text:large?'large':'standard'}));
        localStorage.setItem('swamp-gate-prefs',JSON.stringify({voice:{enabled:false},scan:{mode:'manual',interval:1000,parking:'off',filter:50,wait:false}}));
        if(saved){localStorage.setItem('swamp-gate-run',JSON.stringify(run));localStorage.setItem('swamp-gate-best',JSON.stringify({fates:['signed','oldsong','crown','doors','alone'],happy:['moss'],crews:[7],ratings:{standard:3}}))}
        Object.defineProperty(speechSynthesis,'getVoices',{value:()=>mode==='local'?[{name:'Test local voice',lang:'en-GB',localService:true}]:[]});
      },{large,mode,saved,run:R.newRun('standard',42)});
      await page.goto(url+(mode==='online'?'':'?hubOffline=1'));await page.evaluate(()=>document.fonts.ready);
      const actual=await page.evaluate(()=>{
        const buttons=[...document.querySelectorAll('#choices button')],note=document.querySelector('.offline-speech-note');
        return {large:document.documentElement.classList.contains('large-text'),scroll:document.documentElement.scrollHeight,width:document.documentElement.scrollWidth,
          ids:buttons.map(b=>b.dataset.action),note:note?.innerText,boxes:buttons.map(b=>{const r=b.getBoundingClientRect();return {text:b.innerText,top:r.top,bottom:r.bottom,left:r.left,right:r.right,clip:b.scrollWidth>b.clientWidth+1}}),
          noteBox:note?.getBoundingClientRect().toJSON(),textSize:getComputedStyle(buttons[0]).fontSize};
      });
      const tag=JSON.stringify({width,height,large,mode,saved,actual});
      assert.equal(actual.large,large,tag);
      assert.deepEqual(actual.ids,saved?['continue','new','how','happy','album','settings','credits','exit']:['new','how','album','settings','credits','exit'],tag);
      assert.equal(actual.note, mode==='online'?undefined:mode==='local'?'Offline device voice (may vary). Text remains available.':'Offline speech unavailable. Text remains available.',tag);
      assert.ok(actual.width<=width+2 && actual.boxes.every(b=>b.left>=-1&&b.right<=width+1&&!b.clip),tag);
      if(!large||width>560){
        assert.ok(actual.scroll<=height+2 && actual.boxes.every(b=>b.top>=-1&&b.bottom<=height+1),tag);
        if(actual.noteBox)assert.ok(actual.noteBox.top>=0&&actual.noteBox.bottom<=height,tag);
      }
      if(width<560&&!large)assert.equal(actual.textSize,'20px',tag);
      // Exit remains reachable in the original order; a neutral select never activates a choice.
      await page.keyboard.press('Enter');assert.equal(await page.locator('h1').innerText(),'The Swamp Gate');
      for(let i=0;i<actual.ids.length;i++){await page.keyboard.press('Space',{delay:20});await wait(65)}
      assert.equal(await page.locator('#choices .scan-hi').getAttribute('data-action'),'exit',tag);
      const exit=await page.locator('[data-action=exit]').evaluate(e=>e.getBoundingClientRect().toJSON());
      assert.ok(exit.bottom<=height+1,tag); // larger text may scroll to the current choice
      assert.deepEqual(errors,[]);
      await ctx.close();
    }
    console.log('36 Swamp Gate title layouts: normal/large, local/unavailable/online voice, fresh/saved, exact portrait and desktop; original scan order and accessible scrolling preserved.');
  } finally {if(browser)await browser.close();server.kill()}
})().catch(e=>{console.error(e);process.exitCode=1});
