'use strict';
const { R, E, SEEDS, good, play, test, assert } = require('./play.cjs');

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
  // Different people chosen by hand, not just by job, reach many different endings.
  for (let s = 0; s < 60; s++) { const { run } = play('standard', s, { gate: r => { const e = R.tonight(r); return good(r) && (e.role !== 'friend' || e.who === 'tilly' || (s * 7 + e.who.charCodeAt(0) * 3 + e.who.length) % 5 < 2); } }); ends.add(E.tell(run.crew.map(c => c.who), run).id); }
  assert.deepEqual([...plans].sort(), Object.keys(R.PLANS).sort());
  assert.ok(ends.size >= 6, [...ends].join());
});
test('those who are turned away return two nights later, once', () => {
  const back = [];
  play('standard', 4, { gate: r => good(r) && (R.tonight(r).role !== 'friend' || r.night > 3), night: r => back.push(...r.queue.filter(e => e.again).map(e => [r.night, e.who])) });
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


test('nobody can save everybody in one game, on any level', () => {
  for (const [level, most] of [['gentle', 10], ['standard', 8], ['tricky', 7]]) for (let s = 0; s < 40; s++) { const n = play(level, s).run.crew.length; assert.ok(n <= most, level + ' ' + s + ' saved ' + n); }
});

test('the cost shown before a seat is given is the cost that is paid, and does not tell a spy from a friend', () => {
  const { play, R } = require('./play.cjs'); let friends = 0, spies = 0;
  for (const level of R.LEVELS) for (let seed = 0; seed < 40; seed++) play(level, seed, { gate: run => {
    const e = R.tonight(run), cost = R.seatCost(run), broken = R.brokenBy(e, R.decreesOf(run)).length;
    assert.equal(!!cost, !!e.role && run.night < R.NIGHTS && R.seatsLeft(run) > 0);
    if (!cost) return !broken;
    const other = JSON.parse(JSON.stringify(run)); other.queue[other.index].role = e.role === 'spy' ? 'friend' : 'spy';
    assert.deepEqual(R.seatCost(other), cost);
    const after = JSON.parse(JSON.stringify(run)); R.decide(after, true);
    if (e.role === 'friend') { friends++; assert.equal(R.seatsLeft(after), cost.after); assert.equal(after.suspicion, broken ? cost.friend : run.suspicion); }
    else { spies++; assert.ok(cost.spies); assert.equal(R.seatsLeft(after), cost.left); assert.equal(after.suspicion, cost.spy); }
    return e.role === 'friend' && (seed % 2 === 0 || run.night > 3); // Half the stories keep seats for the nights when spies come.
  } });
  assert.ok(friends > 200 && spies > 50, friends + ' friends, ' + spies + ' spies');
});
