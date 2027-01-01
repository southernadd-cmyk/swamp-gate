// Plays the game in a real browser: whole games at several sizes, one and two switches, the hub, axe.
// node tools/check-browser.cjs [folder whose node_modules has playwright and axe-core] [screenshot folder]
// To run it in parts side by side, give each part its own CHECK_PORT and a CHECK_ONLY pattern of job names.
'use strict';
const path = require('path'), { spawn } = require('child_process'), { createRequire } = require('module');
const from = createRequire(path.resolve(process.argv[2] || path.join(__dirname, '../../switch'), 'x.js'));
const { chromium } = from('playwright'), axe = from.resolve('axe-core/axe.min.js'), shots = process.argv[3];
const PORT = Number(process.env.CHECK_PORT) || 8152, ONLY = new RegExp(process.env.CHECK_ONLY || ''), URL = `http://localhost:${PORT}/`;
const failures = [], ok = (c, m) => { if (!c) failures.push(m); };
const quiet = { 'swamp-gate-prefs': JSON.stringify({ voice: { enabled: false } }) };

async function open(browser, size, stored, url = URL) {
  const ctx = await browser.newContext({ viewport: { width: size[0], height: size[1] }, reducedMotion: stored.moving ? 'no-preference' : 'reduce' });
  const page = await ctx.newPage();
  const shoot = page.screenshot.bind(page); page.screenshot = async o => { await page.waitForTimeout(250); return shoot(o); };   // let pictures finish drawing
  page.on('pageerror', e => failures.push('page error: ' + e.message));
  page.on('console', m => { if (m.type() === 'error') failures.push('console: ' + m.text()); });
  await page.goto(url);
  await page.evaluate(s => { for (const k in s) localStorage.setItem(k, s[k]); }, { ...quiet, ...stored });
  await page.reload(); await page.evaluate(() => document.fonts.ready);
  return page;
}
// Whole games by clicking, with mistakes, checking that nothing overlaps or runs off the screen.
const playGames = ({ level, games }) => (async () => {
  const issues = {}, note = (k, v) => { issues[k] = Math.max(issues[k] || 0, Math.round(v)); };
  const btn = t => [...document.querySelectorAll('.btn')].find(b => b.textContent.startsWith(t));
  const box = id => document.getElementById(id).getBoundingClientRect(), playing = () => document.body.classList.contains('playing');
  const pa0 = () => document.getElementById('papers').hidden;
  let ended = 0, screens = 0; const seen = {};
  const tag0 = () => document.getElementById('screen-title').textContent;
  const check = () => {
    screens++;
    const tag = (playing() ? 'gate' : document.getElementById('screen-title').textContent);
    if (document.documentElement.scrollHeight > innerHeight + 1) note(tag + ': page scrolls', document.documentElement.scrollHeight - innerHeight);
    for (const b of document.querySelectorAll('.btn')) { if (b.getBoundingClientRect().bottom > innerHeight) note(tag + ': button off screen', 1); if (b.scrollWidth > b.clientWidth + 1) note(tag + ': clipped ' + b.textContent, 1); }
    for (const f of document.querySelectorAll('#cards figure')) if (f.scrollWidth > f.clientWidth + 1 || f.getBoundingClientRect().right > innerWidth) note(tag + ': card too wide', 1);
    const im = document.getElementById('portrait'); if (!im.hidden && im.getBoundingClientRect().width < 200) note(tag + ': portrait small', im.getBoundingClientRect().width);
    const bo = document.getElementById('info').getBoundingClientRect(), ch = document.getElementById('choices').getBoundingClientRect(); if (!playing() && bo.bottom > ch.top + 1 && bo.right > ch.left + 1 && bo.left < ch.right - 1) note(tag + ': words over buttons', bo.bottom - ch.top);
    const inside = [...document.querySelectorAll('#info > :not([hidden])')].at(-1); if (inside && inside.getBoundingClientRect().bottom > Math.min(document.getElementById('status').textContent ? box('status').top : 1e9, ch.top) + 1 && bo.left < ch.right - 1 && !playing()) note(tag + ': words overlap', inside.getBoundingClientRect().bottom - ch.top);
    if (!playing()) return;
    const pt = document.querySelector('#papers table'); if (!pa0() && pt && pt.getBoundingClientRect().right > box('papers').right + 1) note(tag + ': papers too wide', 1);
    const st = box('status'), last = [...document.querySelectorAll('#info > :not([hidden])')].at(-1).getBoundingClientRect(), pa = document.getElementById('papers');
    if (last.bottom > st.top + 1) note(tag + ': notes over status', last.bottom - st.top);
    // The roomy guard booth now places papers beside the scene. Check real
    // rectangle intersections in either layout, and preserve adjacency below
    // the scene on compact layouts.
    const pic = box('canvas'), paper = box('papers'), intersects = (a, b) => a.left < b.right - 1 && a.right > b.left + 1 && a.top < b.bottom - 1 && a.bottom > b.top + 1;
    if (intersects(pic, st) || (!pa.hidden && intersects(pic, paper))) note(tag + ': picture overlaps', 1);
    if (!pa.hidden && paper.left < pic.right && paper.right > pic.left && paper.top - pic.bottom > 30) note(tag + ': papers far from the toad', paper.top - pic.bottom);
    const scale = box('canvas').width / document.getElementById('canvas').width; if (scale < 6) note(tag + ': toad small, scale', scale);
    // Look closely must not move the picture, unless the words below it need a third line.
    if (st.height < 60 && window.gateAt && window.gateAt.visitor === tag0() && window.gateAt.visible && !pa.hidden && Math.abs(window.gateAt.top - box('papers').top) > 1) note(tag + ': papers moved', Math.abs(window.gateAt.top - box('papers').top));
    window.gateAt = { visitor: tag0(), visible: !pa.hidden, top: box('papers').top };
    if (box('canvas').width < 330) note(tag + ': picture small', box('canvas').width);
  };
  for (let g = 0; g < games; g++) {
    (btn('New game') || btn('Play again')).click(); check(); btn(level).click();
    for (let n = 0; n < 3000; n++) {
      if (playing()) {
        check(); btn('Look closely').click(); await new Promise(r => requestAnimationFrame(r)); check();
        if (n % 9 === 0) { btn('Compare types').click(); check(); for (let i = 0; i < 6; i++) { btn('Next: ').click(); check(); } btn('Back').click(); if (!playing()) note('Compare did not return to the gate', 1); }
        const r = JSON.parse(localStorage.getItem('swamp-gate-run')), e = GateRules.tonight(r);
        const good = e.role === 'friend' || !GateRules.brokenBy(e, GateRules.decreesOf(r)).length;
        ((Math.random() < .88 ? good : !good) ? btn('Let through') || btn('Give a seat') : btn('Turn away')).click(); if (btn('Give the seat')) { check(); btn('Give the seat').click(); }
      } else {
        check();
        const r = JSON.parse(localStorage.getItem('swamp-gate-run') || 'null'), title = document.getElementById('screen-title').textContent;
        if (!r || r.phase === 'end') { while (btn('Next')) { btn('Next').click(); check(); } if (r && r.tilly) { if (btn('Your rating')) { btn('Your rating').click(); check(); btn('Happy endings').click(); check(); } else note(tag0() + ': no rating', 1); } ended++; break; }
        if (!document.getElementById('evidence').hidden) { btn('Look closely').click(); check(); }
        const own = [...document.querySelectorAll('.btn')].filter(b => !/^(Read this|Menu|Look closely)/.test(b.textContent)), any = own[Math.floor(Math.random() * own.length)];
        if (title === 'Choose a plan' || !document.getElementById('evidence').hidden) { seen[title === 'Choose a plan' ? 'plan' : 'question'] = 1; any.click(); }
        else if (title === 'The king makes an offer') { seen.offer = 1; any.click(); }
        else if (btn('Warn') || btn('Give Nettle') || btn('Tell the')) { seen.deed = 1; any.click(); }
        else (btn('Next') || btn('I will decide') || btn('On to night') || btn('Open the gate') || btn('Try this night')).click();
      }
    }
  }
  btn('Main menu').click(); check();
  for (const m of ['Settings', 'Credits', 'How to play']) { btn(m).click(); check(); if (m[0] === 'H') { for (let i = 0; i < 8; i++) { btn('Next page').click(); check(); } btn('Finish guide').click(); } else btn('Back').click(); }
  return { issues, ended, screens, seen: Object.keys(seen).length };
})();
const night = (page, level, n, extra = {}) => page.evaluate(({ level, n, extra }) => {
  const r = GateRules.newRun(level, 4); while (r.night < n) GateRules.nextNight(r);
  if (n === 7) GateRules.choosePlan(r, 'run');
  Object.assign(r, { phase: 'play' }, extra); localStorage.setItem('swamp-gate-run', JSON.stringify(r));
}, { level, n, extra });

// Clicks the first button starting with each label in turn.
const press = async (page, ...labels) => { for (const l of labels) { const hit = await page.evaluate(l => { const b = [...document.querySelectorAll('.btn')].find(b => b.textContent.startsWith(l)); if (b) b.click(); return !!b; }, l); if (!hit) throw new Error('no button "' + l + '" on ' + await page.textContent('h1')); } };
// A careful game stopped at the first moment 'until' (a function body using r) is true.
const playTo = async (page, level, until) => { await page.evaluate(({ level, until }) => {
  const R = GateRules, r = R.newRun(level, 11), stop = new Function('r', 'R', 'return ' + until);
  for (let i = 0; i < 2000 && !stop(r, R); i++) {
    if (r.phase === 'plan') R.choosePlan(r, R.plansFor(r)[0]); else if (r.phase === 'intro') r.phase = 'play';
    else if (r.phase === 'play') { const e = R.tonight(r); R.decide(r, e.role === 'friend' ? R.seatsLeft(r) > 0 : !R.brokenBy(e, R.decreesOf(r)).length); }
    else if (r.phase === 'questions') R.answer(r, R.question(r).answers.findIndex(a => a.ok)); else if (r.phase === 'offer') R.reply(r, null); else R.nextNight(r);
  }
  localStorage.setItem('swamp-gate-run', JSON.stringify(r));
}, { level, until }); await page.reload(); await page.evaluate(() => document.fonts.ready); await press(page, 'Continue'); };

(async () => {
  const server = spawn(process.execPath, [path.join(__dirname, 'serve.cjs'), PORT], { stdio: ['ignore', 'pipe', 'inherit'] });
  await new Promise(r => server.stdout.once('data', r));
  const browser = await chromium.launch(process.env.SWAMP_CHROMIUM_EXECUTABLE ? { executablePath: process.env.SWAMP_CHROMIUM_EXECUTABLE, args: ['--disable-gpu'] } : {}), jobs = [];
  const job = (name, fn) => ONLY.test(name) && jobs.push(fn().then(() => console.log('done  ' + name), e => failures.push(name + ': ' + e.message.split('\n')[0])));
  try {
    for (const size of [[1280, 720], [1366, 768], [1024, 768]]) for (const text of ['standard', 'large']) job(`games ${size} ${text}`, async () => {
      const page = await open(browser, size, { 'swamp-gate-display': JSON.stringify({ text, contrast: null }) });
      for (const level of ['Gentle', 'Standard', 'Tricky']) {
        const r = await page.evaluate(playGames, { level, games: 3 });
        ok(r.ended === 3, `${size} ${text} ${level}: ${r.ended} of 3 games ended`);
        ok(r.seen === 4, `${size} ${text} ${level}: only ${r.seen} of plan, question, offer and choice were seen`);
        for (const k in r.issues) failures.push(`${size} ${text} ${level} ${k} (${r.issues[k]})`);
      }
    });
    // The longest gate notes: nobody is given a seat, so those who were turned away come back as well.
    for (const size of [[1280, 720], [1024, 768]]) job(`full notes ${size}`, async () => {
      const page = await open(browser, size, { 'swamp-gate-display': JSON.stringify({ text: 'large', contrast: null }) }); let looked = 0;
      for (const level of ['gentle', 'standard', 'tricky']) for (let seed = 0; seed < 5; seed++) for (let night = 3; night < 6; night++) {
        await page.evaluate(([level, seed, night]) => {
          const R = GateRules, r = R.newRun(level, seed); r.phase = 'play';
          for (let n = 0; n < 900 && !(r.night === night && r.phase === 'play'); n++) {
            if (r.phase === 'intro') r.phase = 'play';
            else if (r.phase === 'play') { const e = R.tonight(r); R.decide(r, !e.role && !R.brokenBy(e, R.decreesOf(r)).length); }
            else if (r.phase === 'questions') R.answer(r, R.question(r).answers.findIndex(a => a.ok));
            else if (r.phase === 'offer') R.reply(r, null);
            else if (r.phase === 'night-over') { R.nextNight(r); if (r.night === night) r.phase = 'play'; }
          }
          r.told = night; localStorage.setItem('swamp-gate-run', JSON.stringify(r));
        }, [level, seed, night]);
        await page.reload(); await page.evaluate(() => document.fonts.ready); await press(page, 'Continue');
        const r = await page.evaluate(() => {
          const btn = t => [...document.querySelectorAll('.btn')].find(b => b.textContent.startsWith(t)); let over = 0, n = 0, text = '';
          while (document.body.classList.contains('playing') && n < 14) {
            btn('Look closely').click(); n++;
            const last = [...document.querySelectorAll('#info > :not([hidden])')].at(-1).getBoundingClientRect().bottom, st = document.getElementById('status');
            const o = last - st.getBoundingClientRect().top; if (o > over) { over = o; text = st.textContent; }
            btn('Turn away').click();
          }
          return { over, n, text };
        });
        if (shots && size[0] === 1024 && level === 'tricky' && seed === 4 && night === 4) { await page.reload(); await press(page, 'Continue', 'Look closely'); await page.screenshot({ path: path.join(shots, 'fullnotes.png') }); }
        looked += r.n; ok(r.n > 0, `full notes ${level} ${seed} ${night}: no gate`); ok(r.over <= 1, `full notes ${size} ${level} ${seed} night ${night}: over status by ${Math.round(r.over)}: ${r.text}`);
      }
      ok(looked > 200, 'full notes only looked at ' + looked);
    });
    job('two switches', async () => {
      const page = await open(browser, [1280, 720], { moving: 1 }), hi = () => page.textContent('#scan-status'), title = () => page.textContent('h1');
      const tap = async (k, n = 1) => { while (n--) { await page.keyboard.press(k, { delay: 20 }); await page.waitForTimeout(80); } };
      await tap('Enter'); ok(await title() === 'The Swamp Gate', 'Enter on the blank stop did something');
      await tap('Space'); ok(await hi() === 'New game', 'first stop is ' + await hi()); await tap('Enter');
      await tap('Space', 2); await tap('Enter');
      ok(await title() === 'No soup again', 'the story does not open the game: ' + await title());
      await tap('Space'); await tap('Enter'); ok(await title() === 'You are hired', 'second scene is ' + await title());
      await tap('Space', 3); ok(await hi() === 'Skip the story', 'third stop is ' + await hi()); await tap('Enter'); ok(await title() === 'Who wants a seat', 'skip went to ' + await title()); 
      await page.reload(); await tap('Space'); await tap('Enter'); ok(await title() === 'No soup again', 'leaving during the opening lost the story');
      await tap('Space', 3); await tap('Enter'); await tap('Space'); await tap('Enter'); ok(await title() === 'Use a seat, or keep it?', 'the first choice is not explained: ' + await title()); await tap('Space'); await tap('Enter');
      ok(/^New tonight: What is on its head/.test(await title()), 'no lesson before night one: ' + await title());
      await tap('Space'); await tap('Enter'); ok(/Kinds of hat/.test(await title()), 'second lesson is ' + await title());
      await tap('Space'); await tap('Enter'); ok(/^Night 1/.test(await title()), 'level did not start: ' + await title());
      await tap('Space'); await tap('Enter'); ok(/^Night 1 of 7 · Toad 1/.test(await title()), 'gate did not open');
      ok(await hi() === 'Look closely', 'the gate opens on ' + await hi()); await tap('Enter'); ok(/toad|robot|skeleton/i.test(await page.textContent('#status')), 'Look closely said nothing');
      ok(await hi() === 'Press your Next switch to scan', 'Look closely did not rest on the blank stop: ' + await hi());
      await tap('Space'); ok(await hi() === 'Let through', 'loop gave ' + await hi()); await tap('Enter'); ok(/^Night 1 of 7 · Toad 2/.test(await title()), 'choice was not taken');
      ok(await hi() === 'Look closely', 'next toad opened on ' + await hi());
      await page.reload(); await tap('Space'); ok(/^Continue/.test(await hi()), 'no saved game after reload'); await tap('Enter'); ok(/^Night 1 of 7 · Toad 2/.test(await title()), 'save did not resume');
    });
    // What a seat costs is shown first. Repeated presses never give one, and a friend and a spy read the same.
    for (const mode of ['auto', 'manual']) job('seat cost ' + mode, async () => {
      const page = await open(browser, [1280, 720], { 'swamp-gate-prefs': JSON.stringify({ voice: { enabled: false }, scan: { mode, seconds: 1 } }) }), title = () => page.textContent('h1'), hi = () => page.textContent('#scan-status');
      const saved = () => page.evaluate(() => { const r = JSON.parse(localStorage.getItem('swamp-gate-run')); return [r.index, r.left, r.crew.length, r.suspicion].join(); });
      const at = async role => { await page.evaluate(role => { const R = GateRules; for (let seed = 1; seed < 60; seed++) { const r = R.newRun('standard', seed); while (r.night < 5) R.nextNight(r); const i = r.queue.findIndex(e => e.role === role); if (i < 1) continue;
        Object.assign(r, { phase: 'play', index: i, suspicion: 2, told: 5, deeds: { nettle: 'no' } }); localStorage.setItem('swamp-gate-run', JSON.stringify(r)); return; } }, role); await page.reload(); await press(page, 'Continue'); };
      const to = async label => { for (let i = 0; i < 60; i++) { if (await hi() === label) return; if (mode === 'manual') await page.keyboard.press('Space', { delay: 20 }); await page.waitForTimeout(100); } failures.push(`seat cost ${mode}: never reached ${label}`); };
      const select = async () => { await page.keyboard.press('Enter', { delay: 20 }); await page.waitForTimeout(120); };
      await at('friend'); const before = await saved(), body = () => page.textContent('#body');
      await to('Give a seat'); await select(); ok(await title() === 'Give this toad a seat?', 'no seat cost: ' + await title()); ok(await saved() === before, 'asking about a seat gave it');
      const words = await body(); ok(/six seats left\. Giving one away leaves five\. One new toad will ask on later nights\./.test(words) && /goes from 2 to 3 of 5/.test(words) && /spy, it goes from 2 to 4/.test(words), 'seat cost says ' + words);
      if (shots) await page.screenshot({ path: path.join(shots, 'seat-' + mode + '.png') });
      for (let i = 0; i < 5; i++) await page.keyboard.press('Enter', { delay: 10 });
      ok(await saved() === before, `${mode}: repeated presses gave a seat`);
      if (await title() === 'Give this toad a seat?') await press(page, 'Go back'); await press(page, 'Give a seat');
      await press(page, 'Menu', 'Resume'); ok(await title() === 'Give this toad a seat?', 'Resume went to ' + await title()); await to('Give the seat'); await select();
      const [i, left, crew, suspicion] = (await saved()).split(',').map(Number), was = before.split(',').map(Number); ok(i === was[0] + 1 && left === 1 && crew === 1 && suspicion === 3, 'giving the seat saved ' + [i, left, crew, suspicion]);
      await at('spy'); await press(page, 'Give a seat'); ok(await body() === words, 'a spy reads differently: ' + await body());
    });
    job('one switch in the hub', async () => {
      const page = await open(browser, [1280, 720], {}); await night(page, 'standard', 6);
      await page.goto(URL + 'tools/hub-fixture.html'); const f = page.frame({ url: /index\.html/ }); await page.waitForTimeout(500);
      await f.click('h1'); const hi = () => f.textContent('#scan-status'), tap = async k => { await page.keyboard.press(k, { delay: 20 }); await page.waitForTimeout(100); };
      ok(await f.evaluate(() => document.documentElement.classList.contains('hc')), 'hub high contrast was ignored');
      ok(/Parked/.test(await hi()), 'did not open parked: ' + await hi());
      await tap('Enter'); ok(/^Continue/.test(await hi()), 'unpark gave ' + await hi()); await tap('Enter'); await tap('Enter'); ok(/^(Let through|Give a seat)$/.test(await hi()), 'gate starts on ' + await hi());
      await page.waitForTimeout(3100); ok(await hi() === 'Turn away', 'auto scan gave ' + await hi());
      await tap('Space'); await page.waitForTimeout(3300); ok(await hi() === 'Turn away', 'the brake did not hold'); await tap('Space'); await page.waitForTimeout(3100); ok(await hi() === 'Look closely', 'the brake did not release');
      if (shots) await page.screenshot({ path: path.join(shots, 'hub-hc.png') });
      await f.click('.btn:has-text("Menu")'); await f.click('.btn:has-text("Exit game")'); await page.waitForFunction(() => /asked to close/.test(document.getElementById('log').textContent), null, { timeout: 5000 }).catch(() => failures.push('Exit did not reach the hub'));
    });
    job('axe', async () => {
      for (const contrast of [false, true]) {
        const page = await open(browser, [1280, 720], { 'swamp-gate-display': JSON.stringify({ text: null, contrast }) }); await page.addScriptTag({ path: axe });
        const scan = async where => { const v = await page.evaluate(() => axe.run().then(r => r.violations.map(x => x.id + ' ' + x.nodes[0].target))); for (const x of v) failures.push(`axe ${where} contrast ${contrast}: ${x}`); };
        await scan('menu'); if (shots) await page.screenshot({ path: path.join(shots, 'menu' + contrast + '.png') }); await page.click('.btn:has-text("New game")'); await scan('level'); await press(page, 'Gentle'); await scan('story'); await press(page, 'Next', 'Next'); if (shots && !contrast) await page.screenshot({ path: path.join(shots, 'pip.png') }); await press(page, 'Next'); await scan('boat'); if (shots && !contrast) await page.screenshot({ path: path.join(shots, 'firstboat.png') }); await press(page, 'Next'); await scan('keep'); if (shots && !contrast) await page.screenshot({ path: path.join(shots, 'keep.png') }); await press(page, 'I will decide'); await scan('lesson'); await press(page, 'Next: '); await scan('hats'); await press(page, 'On to night'); await scan('night'); await page.click('.btn:has-text("Open the gate")'); await page.click('.btn:has-text("Look closely")'); await scan('gate');
        await page.click('.btn:has-text("Menu")'); await page.click('.btn:has-text("Settings")'); await scan('settings'); if (shots) await page.screenshot({ path: path.join(shots, 'settings' + contrast + '.png') });
        await page.click('.btn:has-text("Back")'); await page.click('.btn:has-text("Main menu")'); await page.click('.btn:has-text("Credits")'); await scan('credits'); if (shots && !contrast) await page.screenshot({ path: path.join(shots, 'credits.png') });
      }
    });
    job('resize', async () => {
      const page = await open(browser, [1280, 720], {}), w = () => page.evaluate(() => document.getElementById('canvas').offsetWidth), before = await w();
      await page.setViewportSize({ width: 800, height: 600 }); await page.waitForTimeout(200); await page.setViewportSize({ width: 1280, height: 720 }); await page.waitForTimeout(200);
      ok(await w() === before, 'picture did not grow back after a resize');
    });
    job('papers', async () => {
      const page = await open(browser, [1280, 720], {}); await night(page, 'standard', 1); await page.reload(); await page.click('.btn:has-text("Continue")');
      while (await page.evaluate(() => document.body.classList.contains('playing'))) await page.evaluate(() => { const r = JSON.parse(localStorage.getItem('swamp-gate-run')), e = GateRules.tonight(r), good = e.role === 'friend' || !GateRules.brokenBy(e, GateRules.decreesOf(r)).length; [...document.querySelectorAll('.btn')].find(b => good ? /^(Let through|Give a seat)/.test(b.textContent) : b.textContent === 'Turn away').click(); const give = [...document.querySelectorAll('.btn')].find(b => b.textContent === 'Give the seat'); if (give) give.click(); });
      await press(page, 'Next night', 'Skip', 'Next', 'I will decide'); ok(/check papers/.test(await page.textContent('h1')), 'night two does not teach papers');
      if (shots) await page.screenshot({ path: path.join(shots, 'lesson-papers.png') });
      await press(page, 'On to night 2', 'Open the gate');
      await page.evaluate(() => { const r = JSON.parse(localStorage.getItem('swamp-gate-run')); r.index = r.queue.findIndex(e => GateRules.mismatches(GateRules.toadOf(e), e.papers).length); localStorage.setItem('swamp-gate-run', JSON.stringify(r)); });
      await page.reload(); await page.click('.btn:has-text("Continue")'); await page.click('.btn:has-text("Look closely")');
      const rows = await page.$$eval('#papers tr', t => t.map(r => r.textContent)); ok(rows.length === 3 && rows[1].replace('Papers say', '') !== rows[2].replace('You see', ''), 'papers and toad are not compared: ' + rows);
      if (shots) await page.screenshot({ path: path.join(shots, 'papers-gate.png') });
      await page.click('.btn:has-text("Let through")'); ok(/The papers said .*, but you could see /.test(await page.textContent('#status')), 'mistake not explained: ' + await page.textContent('#status'));
      await night(page, 'standard', 7, { index: 1 }); await page.reload(); await page.click('.btn:has-text("Continue")'); await page.click('.btn:has-text("Look closely")');
      const tips = await page.evaluate(() => { const r = JSON.parse(localStorage.getItem('swamp-gate-run')); return [GateRules.friendsTonight(r).filter(f => GateRules.toadOf(f).kind === 'toad' && !GateRules.toadOf(f).hood).length, document.querySelectorAll('#tip .swatch').length]; }); ok(tips[0] === tips[1], 'swatches: ' + tips);
      if (shots) await page.screenshot({ path: path.join(shots, 'night7.png') });
      await night(page, 'standard', 6); await page.reload(); await page.click('.btn:has-text("Continue")'); await page.click('.btn:has-text("Compare types")');
      for (const n of ['head', 'hats', 'glasses', 'flies', 'kinds']) { if (shots) await page.screenshot({ path: path.join(shots, 'cmp-' + n + '.png') }); await page.click('.btn:has-text("Next: ")'); }
    });
    job('story', async () => {
      for (const [size, text] of [[[1280, 720], 'standard'], [[1024, 768], 'large']]) {
        const page = await open(browser, size, { 'swamp-gate-display': JSON.stringify({ text, contrast: null }) }), title = () => page.textContent('h1');
        const shot = n => shots && page.screenshot({ path: path.join(shots, `${text}-${n}.png`) });
        await playTo(page, 'standard', "r.night === 4 && r.phase === 'intro'"); ok(/letter/.test(await title()), 'night four opens on ' + await title()); await shot('letter');
        await press(page, 'Skip'); await shot('boat'); await press(page, 'Next'); if (/^Who else/.test(await title())) { await shot('boat2'); await press(page, 'Next'); } await shot('keep'); await press(page, 'I will decide'); while (/^New tonight/.test(await title())) await press(page, await page.textContent('.btn')); await shot('night'); ok(await page.evaluate(() => { const a = document.getElementById('choices').getBoundingClientRect(), b = document.getElementById('bar').getBoundingClientRect(); return Math.abs(a.right - b.right) < 3; }), 'night page is not full width'); await playTo(page, 'standard', "r.night === 4 && r.phase === 'intro'"); await press(page, 'Skip'); await press(page, 'Menu', 'Resume'); ok(await title() === 'Who wants a seat', 'the menu lost the page: ' + await title());
        await playTo(page, 'standard', "r.night === 3 && r.phase === 'intro'"); await press(page, 'Skip'); ok(/The list/.test(await title()), 'night three has no choice: ' + await title()); await shot('deed'); await press(page, 'Warn the bakers', 'Next'); ok(await title() === 'Who wants a seat', 'the choice led to ' + await title());
        await playTo(page, 'standard', "r.phase === 'questions'"); ok(/Henchman has a question/.test(await title()), 'question opens on ' + await title()); await press(page, 'Look closely'); await shot('question');
        for (const right of [true, false]) {
          await playTo(page, 'standard', "r.phase === 'questions'");
          const words = await page.evaluate(right => GateRules.question(JSON.parse(localStorage.getItem('swamp-gate-run'))).answers.find(a => a.ok === right).text, right);
          await press(page, words); ok(await title() === (right ? 'He believes you' : 'He does not believe you'), `answer (${right}) gave ` + await title());
        }
        await shot('answered');
        await playTo(page, 'gentle', "r.phase === 'offer'"); ok(/offer/.test(await title()), 'offer opens on ' + await title()); await shot('offer');
        await playTo(page, 'gentle', "r.phase === 'plan'"); await press(page, 'Skip'); ok(await title() === 'Choose a plan', 'plan opens on ' + await title()); await shot('plan'); ok(await page.evaluate(() => document.querySelector('#portrait img').src.endsWith('hero.png')), 'wrong portrait on the plan');
        await playTo(page, 'gentle', "r.phase === 'night-over' && r.night === 6"); await shot('nightover');
        await playTo(page, 'gentle', "r.phase === 'end'"); ok(await title() === 'Out of the tower', 'the ending opens on ' + await title()); await press(page, 'Next', 'Next'); await shot('shore'); while (await page.evaluate(() => document.querySelector('.btn').textContent === 'Next')) await press(page, 'Next'); await shot('ending'); await press(page, 'Whole ending'); ok(await title() === 'Out of the tower', 'the ending cannot be heard again'); await page.reload(); await press(page, 'Continue'); ok(await title() === 'Out of the tower', 'the ending is lost on reload'); await press(page, 'Skip', 'Your rating'); ok(await title() === 'Rating: 5 of 5 lanterns', 'a perfect game is rated ' + await title()); ok(/new ending!/.test(await page.textContent('#body')), 'reloading lost the new ending'); await shot('rating'); await press(page, 'Happy endings'); ok(/Happy endings: 11 of 12/.test(await title()), 'saving everybody gives ' + await title()); await shot('happy'); await page.evaluate(() => { const b = JSON.parse(localStorage.getItem('swamp-gate-best')); b.happy = GateEndings.ORDER.concat('tilly'); localStorage.setItem('swamp-gate-best', JSON.stringify(b)); }); await page.reload(); await press(page, 'Happy endings', 'The last page'); ok(await title() === 'Everybody home', 'last page opens on ' + await title()); await shot('everyone'); await press(page, 'Skip', 'Back');
        ok(/Endings found: 1 of /.test(await page.textContent('#body')), 'the ending was not kept'); ok(/Gentle 5/.test(await page.textContent('#body')), 'the rating was not kept'); await shot('menu');
      }
    });
    job('phone', async () => {
      const page = await open(browser, [375, 812], {}); await night(page, 'tricky', 7); await page.reload(); await page.click('.btn:has-text("Continue")'); await page.waitForTimeout(200);
      ok(await page.evaluate(() => document.getElementById('canvas').offsetWidth) >= 300, 'phone picture is small');
      ok(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth), 'phone scrolls sideways');
      await page.click('.btn:has-text("Look closely")'); if (shots) await page.screenshot({ path: path.join(shots, 'phone.png'), fullPage: true });
      await page.click('.btn:has-text("Compare types")'); ok(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth), 'phone comparison scrolls sideways'); if (shots) await page.screenshot({ path: path.join(shots, 'phone-cmp.png'), fullPage: true });
    });
    await Promise.all(jobs);
  } finally { await browser.close(); server.kill(); }
  console.log(failures.length ? 'FAILED\n' + [...new Set(failures)].join('\n') : 'All browser checks passed');
  process.exitCode = failures.length ? 1 : 0;
})();
