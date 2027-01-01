'use strict';
const { R, E, SEEDS, good, play, test, assert } = require('./play.cjs');

test('the story has every scene, and no gaps, whatever has happened', () => {
  const S = require('../js/story.js');
  const ok = list => { for (const x of list) { assert.ok(x.pond || x.toads || S.CAST[x.who], x.who); assert.ok(x.title && x.paras.length); for (const p of x.paras) { assert.ok(!/undefined|null|NaN/.test(p), p); assert.ok(p.length <= 260, p.length + ': ' + p); } } };
  for (const level of R.LEVELS) for (let s = 0; s < 40; s++) {
    const { run } = play(level, s, { gate: r => R.tonight(r).role === 'friend' ? good(r) && (r.index + s) % 3 > 0 : good(r), offer: r => s % 2 ? r.crew[0].who : null, deed: (r, d) => (s + d.length) % 2 === 0, night: r => ok(S.scenes(r, R)), asked: r => { ok([S.questionScene(r)]); if (r.index >= r.queue.length) { const p = S.parting(r); assert.ok(p.length >= 1 && p.length <= 2 && p.every(x => x.length <= 200)); } } });
    const e = E.tell(run.crew.map(c => c.who), run.named === 'nobody' ? { plan: run.plan, deeds: run.deeds, doubted: run.doubted } : run); ok(e.pages); ok([e.last, S.TOWER_ENDING]);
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
  for (const opt of [{ named: 'pip' }, { doubted: 2 }]) for (let m = 0; m < 2048; m += 3) { const crew = E.ORDER.filter((w, i) => m >> i & 1 && w !== opt.named), e = E.tell(crew, opt); assert.ok(e.pages.concat(e.last).every(p => p.paras.length <= 3 && p.paras.every(x => x && x.length <= 260 && !/undefined/.test(x)))); }
  // Everybody is accounted for, in full, and there is always something good and something sad.
  for (const named of [null, ...E.ORDER]) for (let m = 0; m < 2048; m++) {
    const crew = E.ORDER.filter((w, i) => m >> i & 1); if (crew.includes(named)) continue;
    const e = E.tell(crew, { named }), text = e.pages.concat(e.last).flatMap(p => p.paras), has = x => text.includes(x);
    for (const w of E.ORDER) {
      if (crew.includes(w)) assert.ok(has(E.SINGLE[w]) || Object.keys(E.PAIRS).some(k => k.split(' ').includes(w) && has(E.PAIRS[k])), w + ' was saved and has no story');
      else if (w === named) assert.ok(text.some(x => x.startsWith(name(w) + ' was in the deepest cell') || x.startsWith('Nobody has seen ' + name(w))));
      else { const helped = e.fetched.includes(w) ? Object.keys(E.LEFT[w].by).filter(h => crew.includes(h)) : []; assert.ok(e.fetched.length <= E.FETCHED && (!e.fetched.includes(w) || helped.length)); assert.ok(helped.length ? helped.some(h => has(E.LEFT[w].by[h])) : has(E.LEFT[w][e.free ? 'free' : 'held']), w + ' was left and has no story'); assert.equal(e.happy.includes(w), helped.length > 0); }
    }
    const hurt = crew.filter(w => !e.happy.includes(w)); assert.equal(hurt.length, crew.length > 1 ? 1 : 0); if (hurt[0]) assert.ok(has(E.SCAR[hurt[0]]));
    assert.ok(Object.values(E.SCAR).some(has) || Object.values(E.LEFT).some(l => has(l.free) || has(l.held)), 'nothing sad');
    assert.equal(e.happy.includes('tilly'), !named);
  }
  // Adding or losing one toad must change a good part of the story, not just one line.
  let same = 0, n = 0; for (let m = 0; m < 2048; m++) for (let i = 0; i < 11; i++) { const a = stories[m], b = stories[m ^ 1 << i]; same += [...a].filter(x => b.has(x)).length / a.size; n++; }
  console.log('shared by boats one toad apart: ' + Math.round(same / n * 100) + '%'); assert.ok(same / n < .6);
});

test('the rating: five lanterns, each lost for its own reason', () => {
  const S = require('../js/story.js'), out = run => R.rating(run).filter(l => !l.ok).map(l => l.id);
  let careless = 0;
  for (const l of R.rating({})) assert.equal(S.LANTERNS[l.id].length, 2); assert.equal(S.RANKS.length, 6);
  for (const level of R.LEVELS) for (let s = 0; s < 40; s++) {
    assert.deepEqual(out(play(level, s).run), [], level + ' ' + s + ': careful play should light all five');
    assert.deepEqual(out(play(level, s, { gate: r => good(r) && !(r.night >= 4 && r.night < 7 && R.tonight(r).role) }).run), ['seats']);
    assert.deepEqual(out(play(level, s, { offer: r => r.crew[0].who }).run), ['secret']);
    assert.deepEqual(out(play(level, s, { talk: (r, q) => q.answers.findIndex(a => r.suspicion < 2 ? !a.ok : a.ok) }).run), ['answers']);
    // A night tried again starts with the slips it had at dusk, so the count comes from the run.
    let n = 0; const { run } = play(level, s, { gate: r => { const e = R.tonight(r); return !e.role && R.brokenBy(e, R.decreesOf(r)).length && r.suspicion < 2 && n < 4 ? (n++, true) : good(r); } });
    if (run.phase === 'caught') continue;   // kept making the same choice: see 'a night that goes wrong'
    assert.deepEqual(out(run), run.slips > 3 ? ['eyes'] : [], level + ' ' + s); if (run.slips > 3) careless++;
  }
  assert.ok(careless > 20, 'only ' + careless + ' games had more than three slips');
});
test('the hint always names an ending not found yet, and runs out only at the end', () => {
  const found = []; for (const f of E.FATES) { assert.match(E.hint(found, found.length), /not seen/); found.push(f.id); }
  assert.match(E.hint(found, 3), /every ending/);
});

test('the boat starts with a set number of seats, which go down by one for each toad in it', () => {
  for (const level of R.LEVELS) for (let s = 0; s < 20; s++) for (const refuse of [false, true]) {
    play(level, s, { gate: r => R.tonight(r).role === 'friend' && refuse && r.night < 3 ? false : good(r), deed: () => false,
      night: r => { if (r.night < 7) assert.equal(r.seats, R.SEATS[level] - r.crew.length + (r.built ? 2 : 0), level + ' ' + s + ' night ' + r.night); else assert.equal(r.seats, 1); },
      offer: () => null });
  }
  const run = play('standard', 1, { gate: r => good(r) && (r.night < 5 || R.tonight(r).role !== 'friend'), offer: r => r.crew[0].who, night: r => { if (r.night === 6) assert.equal(r.seats, 6 + 2 - r.crew.length, 'naming somebody empties their seat'); } }).run; assert.ok(run.named);
});
test('everybody can have a happy ending within a few games on Standard', () => {
  const games = []; for (let s = 0; s < 40; s++) {
    const happy = new Set(); let n = 0;
    while (happy.size < 12 && n < 12) { const { run } = play('standard', s * 50 + n, { gate: r => { const e = R.tonight(r); return e.role === 'friend' && e.who !== 'tilly' && happy.has(e.who) ? false : good(r); } }); E.tell(run.crew.map(c => c.who), run).happy.forEach(w => happy.add(w)); n++; }
    assert.equal(happy.size, 12, 'seed ' + s); games.push(n);
  }
  console.log('games needed for all 12: ' + Math.min(...games) + ' to ' + Math.max(...games));
});

test('the choices between nights cost what they say, are never forced to a caught night, and reach the ending', () => {
  const S = require('../js/story.js');
  for (const level of R.LEVELS) for (let s = 0; s < 60; s++) for (const yes of [true, false]) {
    const met = [], { run, peak } = play(level, s, { gate: r => good(r) && (R.tonight(r).who === 'tilly' || R.tonight(r).role !== 'friend' || r.night % 2 === 0), deed: (r, d) => { met.push([d, r.suspicion, r.seats]); return yes; }, night: r => { const m = met.at(-1); if (m && R.DEEDS[m[0]].night === r.night) { assert.equal(r.suspicion, Math.min(4, m[1] + (yes ? R.DEEDS[m[0]].suspicion || 0 : 0))); assert.equal(r.seats, m[2] - (yes ? R.DEEDS[m[0]].seat || 0 : 0)); } } });
    assert.ok(peak < R.MAX_SUSPICION, level + ' ' + s + ' ' + peak); assert.deepEqual(met.map(m => m[0]), ['warn', 'nettle', 'tell']); assert.ok(run.tilly);
    const text = E.tell(run.crew.map(c => c.who), { ...run, named: null }).pages.flatMap(p => p.paras); for (const d of Object.keys(S.DEEDS)) { assert.ok(text.includes(S.DEEDS[d][yes ? 'yes' : 'no'].end)); for (const o of ['yes', 'no']) for (const x of [S.DEEDS[d][o].end, S.DEEDS[d][o].said, ...S.DEEDS[d][o].later, ...S.DEEDS[d].paras]) assert.ok(x.length <= 260, x.length + ' ' + x); }
  }
});

test('no night is ever a dead end, even from the worst start', () => {
  for (const level of R.LEVELS) for (let s = 0; s < 60; s++) for (const crowd of [false, true]) {
    const met = new Set(), worst = r => { if (!met.has(r.night)) { met.add(r.night); r.suspicion = R.MAX_SUSPICION - 1; const d = JSON.parse(r.start); d.suspicion = r.suspicion; r.start = JSON.stringify(d); } };
    const { run, retries } = play(level, s, { night: worst, gate: r => good(r) && (R.tonight(r).role !== 'friend' || R.tonight(r).who === 'tilly' || crowd) });
    assert.equal(run.phase, 'end', level + ' ' + s + ' stuck on night ' + run.night); assert.ok(run.tilly); assert.ok(retries < 25);
  }
});

test('the album exposes only discovered fate passages, even for older or malformed saves', () => {
  for (const found of [undefined, null, 'signed', {}, []]) {
    assert.deepEqual(E.album(found), { entries: [], total: 26, remaining: 26 });
  }
  const found = ['alone', 'signed', 'alone', 'unknown'];
  const album = E.album(found);
  assert.equal(album.remaining, 24);
  assert.equal(album.total, 26);
  assert.deepEqual(album.entries.map(e => e.id), ['signed', 'alone']);
  assert.deepEqual(found, ['alone', 'signed', 'alone', 'unknown']);
  assert.deepEqual(E.album(E.FATES.map(f => f.id)).remaining, 0);
  assert.ok(album.entries.every(e => Object.keys(e).sort().join() === 'id,paras,title,who'));
  // Every actual story includes that exact common passage, even when
  // optional helpers or a different boat make the rest of the story unique.
  for (let m = 0; m < 2048; m++) {
    const story = E.tell(E.ORDER.filter((w, i) => m >> i & 1));
    const entry = E.album([story.id]).entries[0];
    const original = story.pages.find(p => p.title === story.title);
    assert.deepEqual(entry.paras, original.paras.slice(0, entry.paras.length));
    assert.equal(entry.who, original.who);
  }
  album.entries[0].paras.push('changed');
  assert.equal(E.album(['signed']).entries[0].paras.length, 2);
});
