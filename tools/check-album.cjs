'use strict';
const { chromium } = require('playwright');
const assert = require('node:assert/strict');
const { spawn } = require('node:child_process');
const path = require('node:path');
const { R, E, play } = require('../tests/play.cjs');
const PORT = Number(process.env.CHECK_PORT) || 8171;
const URL = 'http://127.0.0.1:' + PORT + '/';
const pause = ms => new Promise(r => setTimeout(r, ms));
async function choose(page, id, auto = false) {
  const button = page.locator('#choices button[data-action="' + id + '"]');
  await button.waitFor();
  if (auto) await page.waitForFunction(id => document.querySelector('#choices .scan-hi')?.dataset.action === id, id, { timeout: 16000 });
  else {
    for (let i = 0; !(await button.evaluate(e => e.classList.contains('scan-hi'))); i++) {
      assert.ok(i < 20, 'Cannot scan ' + id);
      await page.keyboard.press('Space', { delay: 20 }); await pause(100);
    }
  }
  await page.keyboard.press('Enter', { delay: 20 }); await pause(120);
}
async function layout(page) {
  const result=await page.evaluate(() => {
    const visible = [...document.querySelectorAll('#choices .btn')];
    const ok=document.documentElement.scrollWidth <= innerWidth + 2 && document.documentElement.scrollHeight <= innerHeight + 2 &&
      visible.every(e => { const r = e.getBoundingClientRect(); return r.bottom <= innerHeight + 2 && r.right <= innerWidth + 2 && e.scrollWidth <= e.clientWidth + 2; });
    return {ok, height:innerHeight, scroll:document.documentElement.scrollHeight, buttons:visible.map(e=>[e.textContent,Math.round(e.getBoundingClientRect().bottom),e.clientWidth,e.scrollWidth])};
  });
  assert.ok(result.ok, 'buttons or page overflow: ' + await page.textContent('#screen-title')+' '+JSON.stringify(result));
}
(async () => {
  const server = spawn(process.execPath, [path.join(__dirname, 'serve.cjs'), PORT], { stdio: 'ignore' });
  let browser;
  try {
    for (let i = 0; i < 50; i++) { if (await fetch(URL).then(r => r.ok).catch(() => false)) break; await pause(100); }
    browser = await chromium.launch({args:['--disable-gpu','--no-sandbox'], ...(process.env.SWAMP_CHROMIUM_EXECUTABLE ? { executablePath: process.env.SWAMP_CHROMIUM_EXECUTABLE } : {})});
    const found = ['signed', 'oldsong', 'crown', 'doors', 'alone'], entry = E.album(found).entries[3];
    for (const [width, height, auto] of [[1366,768,false],[853,426,false],[390,844,true]]) {
      const ctx = await browser.newContext({ viewport:{width,height}, reducedMotion:'reduce' }), page = await ctx.newPage(), errors=[];
      page.on('pageerror', e => errors.push(e.message));
      const old = R.newRun('standard',42);
      await page.addInitScript(({auto,old,found}) => {
        if (localStorage.getItem('swamp-gate-run')) return;
        localStorage.setItem('swamp-gate-run', JSON.stringify(old));
        localStorage.setItem('swamp-gate-best', JSON.stringify({fates:found,happy:['moss'],crews:[7],ratings:{standard:3}}));
        localStorage.setItem('swamp-gate-prefs', JSON.stringify({voice:{enabled:false},scan:{mode:auto?'auto':'manual',interval:1000,parking:'off',filter:50,wait:false}}));
      }, {auto,old,found});
      await page.goto(URL);
      const raw = () => page.evaluate(() => ['best','run'].map(k => localStorage.getItem('swamp-gate-'+k)));
      const original = await raw();
      await choose(page,'album',auto);
      await layout(page);
      assert.match(await page.textContent('#body'), /21 endings still undiscovered/);
      const choices = () => page.locator('#choices button').evaluateAll(bs => bs.map(b=>b.textContent));
      const first = await choices();
      assert.deepEqual(first, ['The king signs his soup','The old song','The missing crown','Next page','Back']);
      const neutral = await page.locator('#choices .scan-hi').count();
      if (!auto && !neutral) { await page.keyboard.press('Enter'); assert.match(await page.textContent('#screen-title'), /Endings album/); }
      await choose(page,'next',auto); await layout(page);
      assert.deepEqual(await choices(), ['No more locked doors','Two in a small boat','Previous page','Back']);
      await choose(page,'fate-doors',auto); await layout(page);
      assert.equal(await page.textContent('#screen-title'),entry.title);
      assert.deepEqual(await page.locator('#body p').allTextContents(), entry.paras);
      assert.match(await page.textContent('#announcer'),/No more locked doors/);
      await choose(page,'back',auto); await layout(page);
      assert.deepEqual(await choices(), ['No more locked doors','Two in a small boat','Previous page','Back']);
      await choose(page,'previous',auto); await choose(page,'back',auto);
      assert.equal(await page.textContent('#screen-title'),'The Swamp Gate');
      await layout(page);
      await page.reload(); await choose(page,'album',auto);
      assert.equal(await page.textContent('#screen-title'),'Endings album: 5 of 26');
      assert.deepEqual(await raw(), original);
      assert.deepEqual(errors,[]);
      console.log(width+'x'+height+' '+(auto?'one':'two')+' switch: legacy album pages, exact story passage, spoken fallback, run/save untouched');
      await ctx.close();
    }
    // Complete a genuine rule-generated run through the ending UI and return
    // to the album. Existing achievements and happy-ending progress persist.
    const ctx = await browser.newContext({viewport:{width:1280,height:720},reducedMotion:'reduce'}), page = await ctx.newPage();
    const ending = play('standard',42).run;
    assert.ok(ending.tilly && ending.phase==='end');
    await page.addInitScript(run=>{
      if(localStorage.getItem('swamp-gate-run'))return;
      localStorage.setItem('swamp-gate-run',JSON.stringify(run));
      localStorage.setItem('swamp-gate-prefs',JSON.stringify({voice:{enabled:false},scan:{mode:'manual',parking:'off',filter:50,wait:false}}));
    },ending);
    await page.goto(URL); await choose(page,'continue'); await choose(page,'skip'); await choose(page,'next'); await choose(page,'main');
    const best = await page.evaluate(()=>JSON.parse(localStorage.getItem('swamp-gate-best')));
    assert.equal(best.fates.length,1); assert.ok(best.happy.length>0);
    await choose(page,'album'); assert.equal(await page.textContent('#screen-title'),'Endings album: 1 of 26');
    await choose(page,'fate-'+best.fates[0]); assert.deepEqual(await page.locator('#body p').allTextContents(), E.album(best.fates).entries[0].paras);
    assert.deepEqual(await page.evaluate(()=>JSON.parse(localStorage.getItem('swamp-gate-best'))),best);
    await ctx.close();
    console.log('new completed ending enters album automatically; achievements record unchanged by replay');
  } finally { if (browser) await browser.close(); server.kill(); }
})().catch(e=>{console.error(e);process.exitCode=1;});
