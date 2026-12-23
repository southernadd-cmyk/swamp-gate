'use strict';
const test = require('node:test'), assert = require('node:assert');
const R = require('../js/rules.js'), E = require('../js/endings.js');
const SEEDS = 200;
const good = run => { const e = R.tonight(run); return e.role === 'friend' ? R.seatsLeft(run) > 0 : !R.brokenBy(e, R.decreesOf(run)).length; };
// Plays a whole story. p: gate(run), pick(run, plans), talk(run, question), offer(run), night(run)
function play(level, seed, p = {}) {
  const run = R.newRun(level, seed); let peak = 0, retries = 0;
  for (let n = 0; n < 5000; n++) {
    peak = Math.max(peak, run.suspicion);
    if (run.phase === 'plan') { const plans = R.plansFor(run); assert.ok(R.choosePlan(run, p.pick ? p.pick(run, plans) : plans[0])); }
    else if (run.phase === 'intro') { if (p.night) p.night(run); run.phase = 'play'; }
    else if (run.phase === 'play') R.decide(run, (p.gate || good)(run));
    else if (run.phase === 'questions') { const q = R.question(run); if (p.asked) p.asked(run, q); R.answer(run, p.talk ? p.talk(run, q) : q.answers.findIndex(a => a.ok)); }
    else if (run.phase === 'offer') R.reply(run, p.offer ? p.offer(run) : null);
    else if (run.phase === 'night-over') R.nextNight(run);
    else if (run.phase === 'caught') { if (++retries > 25) return { run, peak, retries }; R.retryNight(run); }
    else return { run, peak, retries };
    assert.ok(R.validRun(JSON.parse(JSON.stringify(run))), `${level} ${seed} night ${run.night} ${run.phase} would not reload`);
  }
  assert.fail('never ended');
}

for (const level of R.LEVELS) {
  test(level + ': careful play frees Tilly with any plan, and is never caught', () => {
    for (let s = 0; s < SEEDS; s++) for (const i of [0, 99]) {
      const { run, peak } = play(level, s, { pick: (r, plans) => plans[Math.min(i, plans.length - 1)] });
      assert.ok(run.tilly, 'seed ' + s); assert.ok(peak < R.MAX_SUSPICION, `seed ${s} plan ${run.plan} peak ${peak}`);
    }
  });
  test(level + ': every night is fair', () => {
    for (let s = 0; s < SEEDS; s++) play(level, s, { gate: r => { const e = R.tonight(r); return good(r) && !(e.role === 'friend' && s % 3 === 0 && r.night % 2 && r.night < 7); }, night: run => {
      const at = `seed ${s} night ${run.night}`, d = R.decreesOf(run), q = run.queue, pages = R.taught(level, run.night), fields = R.fieldsFor(pages);
      assert.equal(new Set(q.map(e => e.toad)).size, q.length, at + ' repeats a toad');
      for (const f of R.friendsTonight(run)) {
        assert.equal(q.filter(e => R.tipMatches(f.tip, R.toadOf(e))).length, 1, at + ' note fits more than one');
        if (!f.again) assert.ok(R.brokenBy(f, d).length, at + ' asker breaks no rule');
      }
      for (const e of q.filter(e => e.role === 'spy')) assert.ok(R.brokenBy(e, d).length, at + ' spy breaks no rule');
      if (run.night < 7) assert.equal(q.filter(e => e.role === 'spy').length, R.SPIES[level][run.night - 1], at + ' spies');
      assert.ok(q.some(e => !e.role && R.brokenBy(e, d).length) && q.some(e => !R.brokenBy(e, d).length), at + ' is one-sided');
      for (const e of q) {
        assert.ok(e.again || R.known(R.toadOf(e), pages), at + ' shows something not taught yet');
        if (e.papers) { assert.deepEqual(Object.keys(e.papers), fields); assert.ok(R.mismatches(R.toadOf(e), e.papers).length <= (e.role ? 0 : 1), at + ' more than one lie'); }
      }
      if (d.includes('papers')) assert.ok(q.some(e => R.mismatches(R.toadOf(e), e.papers).length), at + ' no false papers');
      if (run.night === 7) assert.ok(q.findIndex(e => e.who === 'tilly') >= Math.floor(q.length / 2), at + ' Tilly comes too soon');
    } });
  });
  test(level + ': one answer every time gets you caught', () => {
    for (let s = 0; s < 30; s++) for (const a of [true, false]) assert.ok(play(level, s, { gate: () => a }).retries > 0, `seed ${s} ${a}`);
  });
  test(level + ': each question has one true answer, never about the rule he already saw', () => {
    let n = 0;
    for (let s = 0; s < SEEDS; s++) play(level, s, { gate: r => s % 4 === 0 ? good(r) && R.tonight(r).role !== 'friend' : good(r), asked: (run, q) => {
      n++; assert.equal(q.answers.length, 3); assert.equal(q.answers.filter(a => a.ok).length, 1);
      assert.equal(new Set(q.answers.map(a => a.text)).size, 3, `seed ${s}: ${q.answers.map(a => a.text)}`);
      for (const a of q.answers) assert.ok(!/undefined/.test(a.text) && (a.ok || !/undefined/.test(q.real(a.topic))));
      if (q.seen) assert.ok(!q.answers.some(a => / (hat|cap|fez)/.test(q.seen) && a.topic === 'head'), 'talks about the hat he saw');
    } });
    assert.ok(n > SEEDS);
  });
}
test('saving nobody still leaves a way to free Tilly', () => {
  for (const level of R.LEVELS) for (let s = 0; s < 100; s++) {
    const { run, retries } = play(level, s, { gate: r => R.tonight(r).who === 'tilly' || (good(r) && R.tonight(r).role !== 'friend') });
    assert.equal(run.plan, 'run'); assert.ok(run.tilly); assert.equal(run.crew.length, 0); assert.equal(retries, 0, level + ' seed ' + s);
  }
});
test('standard cannot save everyone, and choices change the plans and the ending', () => {
  const ends = new Set(), plans = new Set();
  for (let s = 0; s < 60; s++) for (const want of [['builder', 'kind'], ['locksmith', 'forger', 'singer', 'cook'], ['kind'], ['all'], []]) {
    const jobs = r => { const j = R.PEOPLE[R.tonight(r).who].job; return j === 'sister' || want.includes(j) || (want[0] === 'all' && R.tonight(r).who !== 'moss'); };
    const { run } = play('standard', s, { gate: r => R.tonight(r).role === 'friend' ? good(r) && jobs(r) : good(r), pick: (r, p) => { p.forEach(x => plans.add(x)); return p[0]; } });
    ends.add(E.tell(run.crew.map(c => c.who), run).id); assert.ok(run.crew.length < 11);
  }
  assert.deepEqual([...plans].sort(), Object.keys(R.PLANS).sort());
  assert.ok(ends.size >= 6, [...ends].join());
});
test('a full boat sends the next one back, and they return two nights later', () => {
  const back = [];
  play('standard', 4, { gate: r => R.tonight(r).role === 'friend' || good(r), night: r => back.push(...r.queue.filter(e => e.again).map(e => [r.night, e.who])) });
  assert.ok(back.length); for (const [n, who] of back) assert.ok(R.ASKERS[n - 3].includes(who));
});
test('naming a friend clears suspicion but costs them, and marks the ending', () => {
  const { run } = play('standard', 2, { offer: r => r.crew[0].who });
  assert.equal(run.named, 'pip'); assert.ok(!run.crew.some(c => c.who === 'pip')); assert.ok(E.tell(run.crew.map(c => c.who), run).pages.some(p => /“Where is Pip\?”/.test(p.paras[0])));
});
test('turning Tilly away ends at the tower, and the last night can be tried again', () => {
  const { run } = play('standard', 6, { gate: r => R.tonight(r).who !== 'tilly' && good(r) });
  assert.ok(!run.tilly); R.retryNight(run); assert.equal(run.phase, 'plan'); assert.ok(R.choosePlan(run, 'run')); assert.ok(R.validRun(run));
});
test('papers start on night two on every level', () => {
  for (const l of R.LEVELS) { R.PLAN[l].forEach((d, i) => assert.equal(d.includes('papers'), i > 0)); assert.deepEqual(R.lessons(l, 2), ['papers']); }
});
test('damaged and older saves are refused', () => {
  const run = JSON.parse(JSON.stringify(R.newRun('tricky', 9))); assert.ok(R.validRun(run));
  for (const bad of [null, {}, { ...run, v: 2 }, { ...run, night: 9 }, { ...run, queue: [{ toad: -1 }] }, { ...run, phase: 'play', index: 99 }, { ...run, crew: [{ who: 'x', toad: 1 }] }]) assert.ok(!R.validRun(bad));
});
test('the early nights have a real mix of hats', () => {
  const hats = new Set(); for (let s = 0; s < 60; s++) for (const e of R.newRun('standard', s).queue) if (R.toadOf(e).hat) hats.add(R.toadOf(e).hat);
  assert.ok(hats.size >= 7, [...hats].join());
});

test('the story has every scene, and no gaps, whatever has happened', () => {
  const S = require('../js/story.js');
  const ok = list => { for (const x of list) { assert.ok(x.pond || S.CAST[x.who], x.who); assert.ok(x.title && x.paras.length); for (const p of x.paras) { assert.ok(!/undefined|null|NaN/.test(p), p); assert.ok(p.length <= 260, p.length + ': ' + p); } } };
  for (const level of R.LEVELS) for (let s = 0; s < 40; s++) {
    const { run } = play(level, s, { gate: r => R.tonight(r).role === 'friend' ? good(r) && (r.index + s) % 3 > 0 : good(r), offer: r => s % 2 ? r.crew[0].who : null, night: r => ok(S.scenes(r, R)), asked: r => ok([S.questionScene(r)]) });
    const e = E.tell(run.crew.map(c => c.who), run.named === 'nobody' ? { plan: run.plan } : run); ok(e.pages); ok([e.last, S.TOWER_ENDING]);
  }
  for (const who of Object.keys(R.PEOPLE)) assert.ok(S.PEOPLE[who].plea);
  for (const p of Object.keys(R.PLANS)) assert.ok(S.PLANS[p].text);
});

test('every one of the 2,048 possible boats has its own ending', () => {
  const name = w => w[0].toUpperCase() + w.slice(1), all = new Set(), fates = new Set(), stories = [];
  assert.deepEqual([...E.ORDER].sort(), Object.keys(R.PEOPLE).filter(w => w !== 'tilly').sort());
  assert.equal(Object.keys(E.PAIRS).length, 55);
  for (let m = 0; m < 2048; m++) {
    const crew = E.ORDER.filter((w, i) => m >> i & 1), e = E.tell(crew), again = E.tell([...crew].reverse());
    assert.deepEqual(e, again, 'the order they were saved in changed the story');
    const pages = e.pages.concat(e.last), text = pages.map(p => p.title + ' ' + p.paras.join(' ')).join('\n'), shore = pages.filter(p => p.pond).flatMap(p => p.paras).join(' ');
    assert.ok(!all.has(text), 'same story twice: ' + crew); all.add(text); fates.add(e.id); stories.push(new Set(pages.flatMap(p => p.paras)));
    for (const p of pages) { assert.ok(p.paras.length <= 3 && p.paras.every(x => x && x.length <= 260 && !/undefined/.test(x)), crew + ' ' + p.title); }
    for (const w of E.ORDER) assert.equal(new RegExp('\\b' + name(w) + '\\b').test(shore), crew.includes(w), name(w) + ' on the shore: ' + crew);
    assert.ok(E.FATES.find(f => f.id === e.id).by.every(w => crew.includes(w)), 'a fate led by someone who is not there');
  }
  assert.equal(fates.size, E.FATES.length, 'some fates never happen');
  // Adding or losing one toad must change a good part of the story, not just one line.
  let same = 0, n = 0; for (let m = 0; m < 2048; m++) for (let i = 0; i < 11; i++) { const a = stories[m], b = stories[m ^ 1 << i]; same += [...a].filter(x => b.has(x)).length / a.size; n++; }
  console.log('shared by boats one toad apart: ' + Math.round(same / n * 100) + '%'); assert.ok(same / n < .4);
});

test('the rating: five lanterns, each lost for its own reason', () => {
  const S = require('../js/story.js'), out = run => R.rating(run).filter(l => !l.ok).map(l => l.id);
  for (const l of R.rating({})) assert.equal(S.LANTERNS[l.id].length, 2); assert.equal(S.RANKS.length, 6);
  for (const level of R.LEVELS) for (let s = 0; s < 40; s++) {
    assert.deepEqual(out(play(level, s).run), [], level + ' ' + s + ': careful play should light all five');
    assert.deepEqual(out(play(level, s, { gate: r => good(r) && !(r.night === 1 && R.tonight(r).role) }).run), ['seats']);
    assert.deepEqual(out(play(level, s, { offer: r => r.crew[0].who }).run), ['secret']);
    assert.deepEqual(out(play(level, s, { talk: (r, q) => q.answers.findIndex(a => !a.ok) }).run), ['answers']);
    let n = 0; assert.deepEqual(out(play(level, s, { gate: r => { const e = R.tonight(r); return !e.role && R.brokenBy(e, R.decreesOf(r)).length && r.suspicion < 2 && n < 4 ? (n++, true) : good(r); } }).run), ['eyes'], level + ' ' + s);
  }
});
test('the hint always names an ending not found yet, and runs out only at the end', () => {
  const found = []; for (const f of E.FATES) { assert.match(E.hint(found, found.length), /not seen/); found.push(f.id); }
  assert.match(E.hint(found, 3), /every ending/);
});
