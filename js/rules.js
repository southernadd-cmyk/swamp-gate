// The Swamp Gate's rules: decrees, papers, friends, spies, the nightly queue and suspicion.
// No DOM here, so tests can play whole games.
(function (root, factory) {
  if (typeof module === 'object' && module.exports) module.exports = factory(require('./toadz.js'));
  else root.GateRules = factory(root.SwampToadz);
})(typeof self !== 'undefined' ? self : this, function (TOADZ) {
  'use strict';

  const NIGHTS = 7, MAX_SUSPICION = 5, CALM_AFTER = { gentle: 2, standard: 3, tricky: 3 };
  const LEVELS = ['gentle', 'standard', 'tricky'];
  const byId = new Map(TOADZ.map((t, i) => [t.id, { ...t, sprite: i }]));
  const COUNT = ['no', 'one', 'two', 'three', 'four'];
  const cap = s => s[0].toUpperCase() + s.slice(1);
  const an = s => (/^[aeiou]/.test(s) ? 'an ' : 'a ') + s;
  const fliesWords = n => COUNT[n] + (n === 1 ? ' fly' : ' flies');

  // ── Decrees ───────────────────────────────────────────────
  // broken(toad, entry) says whether the decree is broken. why(toad) finishes "That toad had …".
  const hatWhy = t => 'That toad had ' + an(t.hat) + '.';
  const flyWhy = t => 'That toad had ' + fliesWords(t.flies) + '.';
  const DECREES = {
    hat: { text: 'No hats.', broken: t => !!t.hat, why: hatWhy },
    pointed: { text: 'No pointed hats.', broken: t => t.hat === 'pointed hat', why: hatWhy },
    glasses: { text: 'No glasses.', broken: t => t.glasses, why: () => 'That toad had glasses.' },
    glassesHat: { text: 'No glasses, unless the toad has a hat.', broken: t => t.glasses && !t.hat, why: () => 'That toad had glasses and no hat.' },
    flies: { text: 'No flies.', broken: t => t.flies > 0, why: flyWhy },
    flies2: { text: 'No more than two flies.', broken: t => t.flies > 2, why: flyWhy },
    hood: { text: 'No hoods.', broken: t => t.hood, why: () => 'That toad had a hood.' },
    hair: { text: 'No hair.', broken: t => !!t.hair, why: t => 'That toad had ' + t.hair + '.' },
    robot: { text: 'No robots.', broken: t => t.kind === 'robot', why: () => 'That toad was a robot.' },
    skeleton: { text: 'No skeletons.', broken: t => t.kind === 'skeleton', why: () => 'That toad was a skeleton.' },
    papers: { text: 'Papers must match the toad.', broken: (t, e) => !!e.papers && mismatches(t, e.papers).length > 0,
      why: (t, e) => mismatches(t, e.papers).map(f => 'The papers said ' + fieldWords(f, e.papers[f]) + ', but you could see ' + fieldWords(f, honest(t)[f]) + '.').join(' ') },
  };
  const PLAN = {
    gentle: [['hat'], ['hat', 'papers'], ['flies', 'papers'], ['glasses', 'papers'], ['hood', 'papers'], ['hat', 'flies2', 'papers'], ['robot', 'hat', 'papers']],
    standard: [['hat'], ['hat', 'papers'], ['glasses', 'flies', 'papers'], ['hood', 'flies', 'papers'], ['pointed', 'glasses', 'papers'],
      ['glassesHat', 'flies2', 'papers'], ['robot', 'hat', 'flies2', 'papers']],
    tricky: [['hat', 'flies'], ['hat', 'flies', 'papers'], ['hood', 'hair', 'glasses', 'papers'], ['glassesHat', 'flies', 'papers'],
      ['pointed', 'glasses', 'skeleton', 'papers'], ['glassesHat', 'flies2', 'robot', 'papers'], ['hat', 'hair', 'flies2', 'skeleton', 'papers']],
  };
  const LENGTH = [6, 7, 7, 8, 8, 8, 8];
  // ── The boat ──────────────────────────────────────────────
  // Who asks for a seat each night. A job helps with the rescue; 'kind' means they simply need to get out.
  const ASKERS = [['pip'], ['fennel', 'bramble'], ['reed', 'moss'], ['dot', 'marsh', 'biscuit'], ['pickle', 'tansy'], ['sprout'], ['tilly']];
  const PEOPLE = {
    pip: { name: 'Pip', job: 'kind' }, fennel: { name: 'Fennel', job: 'singer' }, bramble: { name: 'Bramble', job: 'builder' }, moss: { name: 'Moss', job: 'kind' },
    reed: { name: 'Reed', job: 'locksmith' }, dot: { name: 'Dot', job: 'lookout' }, biscuit: { name: 'Biscuit', job: 'kind' }, marsh: { name: 'Marsh', job: 'forger' },
    tansy: { name: 'Tansy', job: 'kind' }, pickle: { name: 'Pickle', job: 'cook' }, sprout: { name: 'Sprout', job: 'kind' }, tilly: { name: 'Tilly', job: 'sister' },
  };
  // One boat, with this many seats for the whole story. They only go down, apart from the two a builder adds, once.
  // There are always fewer than the eleven who ask. Tilly's place is not counted.
  const SEATS = { gentle: 8, standard: 6, tricky: 5 };
  // Choices away from the gate, with no right answer: the night each is made, and what it costs.
  const DEEDS = { warn: { night: 3, suspicion: 1 }, nettle: { night: 5, seat: 1 }, tell: { night: 6, suspicion: 1 } };
  const BUILT = 2;
  const RETURN_AFTER = 2, CROWD = 3;
  // Questions from the Henchman at the end of each night.
  const QUESTIONS = { gentle: [0, 0, 1, 0, 1, 0, 0], standard: [0, 0, 1, 0, 1, 2, 0], tricky: [0, 0, 1, 1, 1, 2, 0] };
  const OFFER_NIGHT = 5;
  const planSpies = (level, plan) => PLANS[plan].spies + (level === 'tricky' ? 1 : level === 'gentle' ? -1 : 0);
  // Rescue plans for the last night. cost: suspicion for letting Tilly through. spies: false Tillys.
  const PLANS = {
    lock: { needs: 'locksmith', cost: 1, spies: 1 },
    letter: { needs: 'forger', cost: 0, spies: 2 },
    song: { needs: 'singer', cost: 2, spies: 2, calm: 2 },
    crowd: { needs: 'crowd', cost: 0, spies: 1 },
    run: { needs: null, cost: 3, spies: 2 },
  };
  const SPIES = { gentle: [0, 0, 0, 0, 0, 0], standard: [0, 0, 0, 0, 1, 1], tricky: [0, 0, 0, 1, 1, 2] };


  // ── Teaching ──────────────────────────────────────────────
  // Each kind of difference has a comparison page. A page is shown on the night a rule first needs it,
  // and toadz with that difference only start coming on that night. So nothing has to be guessed.
  const PAGE_FOR = { hat: 'head', hood: 'head', hair: 'head', pointed: 'hats', glasses: 'glasses', glassesHat: 'glasses', flies: 'flies', flies2: 'flies', robot: 'kinds', skeleton: 'kinds', papers: 'papers' };
  const PAGES = ['head', 'hats', 'glasses', 'flies', 'kinds', 'papers'];
  const KINDS_NIGHT = 4;
  function lessons(level, night) {
    const before = new Set(PLAN[level].slice(0, night - 1).flat()), out = new Set(PLAN[level][night - 1].filter(d => !before.has(d)).map(d => PAGE_FOR[d]));
    if (night === 1) { out.add('head'); out.add('hats'); }
    if (night === KINDS_NIGHT) out.add('kinds');
    return PAGES.filter(p => out.has(p));
  }
  const taught = (level, night) => { const all = new Set(); for (let n = 1; n <= night; n++) for (const p of lessons(level, n)) all.add(p); return PAGES.filter(p => all.has(p)); };
  const known = (t, pages) => (pages.includes('kinds') || t.kind === 'toad') && (pages.includes('glasses') || !t.glasses) && (pages.includes('flies') || !t.flies);

  // ── Words ─────────────────────────────────────────────────
  const noun = t => t.kind === 'toad' ? t.colour + ' toad' : t.kind;
  function wearing(t) {
    const w = [];
    if (t.hat) w.push(an(t.hat));
    if (t.hood) w.push('a hood');
    if (t.hair) w.push(t.hair);
    if (t.glasses) w.push('glasses');
    if (t.flies) w.push(fliesWords(t.flies));
    return w;
  }
  const list = w => w.length < 2 ? w.join('') : w.slice(0, -1).join(', ') + ' and ' + w[w.length - 1];
  function describe(t) {
    const w = wearing(t), body = t.kind === 'toad' ? t.colour + ' toad' : t.colour + ' ' + t.kind;
    return cap(an((t.tall ? 'tall ' : 'short ') + body)) + (w.length ? ' with ' + list(w) + '.' : '. No hat, hood, hair, glasses or flies.');
  }
  // ── Papers ────────────────────────────────────────────────
  // The head is one of four plain types, never a particular hat. Only taught things are on the papers.
  const FIELDS = ['head', 'glasses', 'flies', 'kind'];
  const headOf = t => t.hat ? 'hat' : t.hood ? 'hood' : t.hair ? 'hair' : 'nothing';
  const honest = t => ({ head: headOf(t), glasses: t.glasses, flies: t.flies, kind: t.kind });
  const fieldsFor = pages => FIELDS.filter(f => f === 'head' || pages.includes(f === 'kind' ? 'kinds' : f));
  const papersFor = (t, fields) => { const h = honest(t), p = {}; for (const f of fields) p[f] = h[f]; return p; };
  const mismatches = (t, p) => { const h = honest(t); return FIELDS.filter(f => f in p && p[f] !== h[f]); };
  function forge(t, fields, rnd) {
    const p = papersFor(t, fields), what = pick(fields.concat('head'), rnd);
    if (what === 'head') p.head = pick(['hat', 'hood', 'hair', 'nothing'].filter(h => h !== p.head), rnd);
    else if (what === 'glasses') p.glasses = !p.glasses;
    else if (what === 'flies') p.flies = p.flies ? 0 : 2 + Math.floor(rnd() * 2);
    else p.kind = p.kind === 'toad' ? 'robot' : 'toad';
    return p;
  }
  const FIELD_NAMES = { head: 'Head', glasses: 'Glasses', flies: 'Flies', kind: 'Kind' };
  const fieldValue = (f, v) => f === 'glasses' ? (v ? 'yes' : 'no') : f === 'flies' ? (v ? String(v) : 'none') : v;
  const fieldWords = (f, v) => f === 'glasses' ? (v ? 'glasses' : 'no glasses') : f === 'flies' ? fliesWords(v) : f === 'kind' ? an(v === 'toad' ? 'ordinary toad' : v)
    : v === 'nothing' ? 'nothing on the head' : v === 'hair' ? 'hair' : an(v);
  // One row for each thing on the papers: what they say, and what is really there.
  const compare = (t, p) => { const h = honest(t); return FIELDS.filter(f => f in p).map(f => ({ name: FIELD_NAMES[f], says: fieldValue(f, p[f]), sees: fieldValue(f, h[f]), match: p[f] === h[f] })); };
  const papersWords = p => 'The papers say: ' + list(FIELDS.filter(f => f in p).map(f => fieldWords(f, p[f]))) + '.';

  // ── Tips: how to know a friend ────────────────────────────
  // A tip is who they are (robot, skeleton or colour) and one thing they have.
  const FEATURES = ['hat', 'hood', 'hair', 'glasses', 'flies'];
  const featureWords = (f, v) => f === 'hat' ? an(v) : f === 'hood' ? 'a hood' : f === 'hair' ? v : f === 'glasses' ? 'glasses' : fliesWords(v);
  function tipFor(t, rnd) {
    const f = pick(FEATURES.filter(k => t[k]), rnd);
    return { noun: noun(t), feature: f, value: t[f], text: an(noun(t)) + ' with ' + featureWords(f, t[f]) };
  }
  const tipParts = (tip, t) => Number(noun(t) === tip.noun) + Number(t[tip.feature] === tip.value);
  const tipMatches = (tip, t) => tipParts(tip, t) === 2;

  // ── Chance (seeded, so a save always plays the same) ──────
  function random(seed) {
    let a = seed >>> 0;
    return () => { a = (a + 0x6D2B79F5) | 0; let t = Math.imul(a ^ (a >>> 15), 1 | a); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296; };
  }
  const pick = (a, rnd) => a[Math.floor(rnd() * a.length)];
  function shuffle(a, rnd) { a = a.slice(); for (let i = a.length - 1; i > 0; i--) { const j = Math.floor(rnd() * (i + 1)); [a[i], a[j]] = [a[j], a[i]]; } return a; }

  const toadOf = e => byId.get(e.toad);
  const brokenBy = (e, decrees) => decrees.filter(d => DECREES[d].broken(toadOf(e), e));

  // ── The queue for a night ─────────────────────────────────
  function makeQueue(level, night, seed, used, missed, plan) {
    const rnd = random(seed * 31 + night * 7919 + LEVELS.indexOf(level) * 104729);
    const decrees = PLAN[level][night - 1], visible = decrees.filter(d => d !== 'papers'), papers = decrees.includes('papers');
    const taken = new Set(used), tips = [], out = [];
    const pages = taught(level, night), fields = fieldsFor(pages);
    const pool = shuffle([...byId.values()].filter(t => known(t, pages)), rnd);
    const breaks = t => visible.filter(d => DECREES[d].broken(t, {}));
    const free = t => !taken.has(t.id) && !tips.some(x => tipMatches(x, t));
    function take(test) {
      const t = pool.find(x => free(x) && test(x)) || pool.find(x => !out.some(e => e.toad === x.id) && !tips.some(y => tipMatches(y, x)) && test(x));
      if (t) taken.add(t.id);
      return t;
    }
    const add = (t, role, extra) => { const e = { toad: t.id, role, ...extra }; if (papers) e.papers = papersFor(t, fields); out.push(e); return e; };

    // Those asking for a seat first: the others are then chosen so that no one else fits a tip.
    const returning = missed.filter(m => m.due === night);
    for (const back of returning) { tips.push(back.tip); add(byId.get(back.toad), 'friend', { who: back.who, tip: back.tip, again: true }); }
    for (const who of ASKERS[night - 1]) {
      const t = take(x => breaks(x).length && FEATURES.some(k => x[k]) && !out.some(e => tipFits(x, byId.get(e.toad))));
      const tip = tipFor(t, rnd);
      tips.push(tip); add(t, 'friend', { who, tip });
    }
    for (let i = 0; i < (plan ? planSpies(level, plan) : SPIES[level][night - 1]); i++) {
      const t = take(x => breaks(x).length && tips.some(tip => tipParts(tip, x) === 1));
      if (t) add(t, 'spy');
    }
    // Then ordinary toadz: just under half break a decree, and each decree is used if there is room.
    const left = LENGTH[night - 1] + Math.ceil(returning.length / 2) - out.length;
    const bad = Math.max(1, Math.round(left * .45)), order = (papers ? ['papers'] : []).concat(shuffle(visible, rnd)); // false papers every night they are checked
    for (let i = 0; i < left; i++) {
      if (i < bad) {
        const d = order[i % order.length];
        if (d === 'papers') { const t = take(x => !breaks(x).length), e = add(t, null); e.papers = forge(t, fields, rnd); }
        else add(take(x => DECREES[d].broken(x, {})), null);
      } else {
        const dressed = rnd() < .75;
        add(take(x => !breaks(x).length && (!dressed || wearing(x).length)) || take(x => !breaks(x).length), null);
      }
    }
    // A friend or spy never comes first on the first night, so the player can practise.
    let q = shuffle(out, rnd);
    if (night === 1 && q[0].role) q.push(q.shift());
    // Tilly comes in the second half of the last night, so careful work first can make room for her.
    if (night === NIGHTS) { const i = q.findIndex(e => e.role === 'friend'), half = Math.ceil(q.length / 2); if (i < half) { const [e] = q.splice(i, 1); q.splice(half + Math.floor(rnd() * (q.length - half + 1)), 0, e); } }
    return q;
  }
  // Two friends on one night must not share a full description.
  const tipFits = (a, b) => noun(a) === noun(b) && FEATURES.some(k => a[k] && a[k] === b[k]);

  // ── A game ────────────────────────────────────────────────
  // run.phase: 'plan' (last night only) | 'intro' | 'play' | 'questions' | 'offer' | 'night-over' | 'caught' | 'end'
  // crew: who is safe, as {who, toad}. missed: who was left behind, with the night they try again.
  function newRun(level, seed, intention = null) {
    const run = { v: 4, level, seed: seed >>> 0, night: 0, index: 0, suspicion: 0, streak: 0, crew: [], missed: [], used: [], queue: [], log: [], asked: [], named: null, plan: null, tilly: false, left: 0, phase: 'intro', start: null, right: 0, slips: 0, doubted: 0, wasted: 0, deeds: {} };
    if (typeof intention === 'string' && Object.hasOwn(PEOPLE, intention)) run.intention = intention;
    nextNight(run);
    return run;
  }
  const has = (run, job) => run.crew.some(c => PEOPLE[c.who].job === job);
  const kindness = run => run.crew.filter(c => PEOPLE[c.who].job === 'kind').length;
  function fill(run) {
    run.queue = makeQueue(run.level, run.night, run.seed, run.used, run.missed, run.plan);
    run.used = run.used.concat(run.queue.map(e => e.toad));
  }
  function nextNight(run) {
    run.night++; run.plan = null;
    // The singer's songs settle the guards a little before each night.
    if (has(run, 'singer') && run.suspicion > 0) run.suspicion--;
    // A builder saved tonight adds seats from tomorrow. On the last night, the only seat that matters is Tilly's.
    const built = has(run, 'builder') && !run.built && run.night < NIGHTS;
    if (built) run.built = true;
    run.seats = run.night === NIGHTS ? 1 : (run.night === 1 ? SEATS[run.level] : seatsLeft(run)) + (built ? BUILT : 0);
    run.forged = has(run, 'forger');
    Object.assign(run, { index: 0, streak: 0, right: 0, left: 0, log: [], asked: [], queue: [] });
    if (run.night === NIGHTS) run.phase = 'plan'; else { fill(run); run.phase = 'intro'; }
    run.start = JSON.stringify({ suspicion: Math.min(run.suspicion, run.night === NIGHTS ? 1 : 2), crew: run.crew, missed: run.missed });
  }
  // Caught: the same night again, as it began, with less suspicion. The last night goes back to the plan.
  // Each try starts one suspicion lower, so that no night, and no plan, can ever be a dead end.
  function retryNight(run) {
    const dusk = JSON.parse(run.start);
    dusk.suspicion = Math.max(0, dusk.suspicion - 1);
    Object.assign(run, dusk, { start: JSON.stringify(dusk) }, { index: 0, streak: 0, right: 0, left: 0, log: [], asked: [], tilly: false, phase: 'intro' });
    if (run.night === NIGHTS) { const now = new Set(run.queue.map(e => e.toad)); run.used = run.used.filter(id => !now.has(id)); run.queue = []; run.plan = null; run.phase = 'plan'; }
  }
  const pendingDeed = run => Object.keys(DEEDS).find(d => run.phase === 'intro' && DEEDS[d].night === run.night && !(run.deeds && run.deeds[d]) && !(DEEDS[d].seat && seatsLeft(run) < 1)) || null;
  function doDeed(run, id, yes) {
    if (pendingDeed(run) !== id) return false;
    run.deeds = { ...run.deeds, [id]: yes ? 'yes' : 'no' };
    if (yes) { run.suspicion = Math.min(MAX_SUSPICION - 1, run.suspicion + (DEEDS[id].suspicion || 0)); run.seats -= DEEDS[id].seat || 0; }
    return true;
  }
  const plansFor = run => Object.keys(PLANS).filter(p => { const n = PLANS[p].needs; return !n || (n === 'crowd' ? kindness(run) >= CROWD : has(run, n)); });
  function choosePlan(run, plan) {
    if (run.phase !== 'plan' || !plansFor(run).includes(plan)) return false;
    run.plan = plan;
    if (PLANS[plan].calm) run.suspicion = Math.max(0, run.suspicion - PLANS[plan].calm);
    fill(run); run.phase = 'intro';
    return true;
  }
  // What Tilly will cost: the cook knows when the guards change over.
  const tillyCost = (run, plan = run.plan) => Math.max(0, PLANS[plan].cost - (has(run, 'cook') ? 1 : 0));

  const decreesOf = run => PLAN[run.level][run.night - 1];
  const tonight = run => run.queue[run.index];
  const friendsTonight = run => run.queue.filter(e => e.role === 'friend');
  // An intention is only a bookmark for the public note. Do not match a
  // visitor's hidden identity, position or appearance against the note here.
  const intentionWaiting = run => typeof run.intention === 'string' && Object.hasOwn(PEOPLE, run.intention) &&
    friendsTonight(run).some(f => f.who === run.intention && run.queue.indexOf(f) >= run.index) ? run.intention : null;
  const intentionCue = run => {
    const who = intentionWaiting(run);
    // Both friends and spies whisper; the same reminder is shown for either.
    return who && tonight(run)?.role ? 'Intention: ' + PEOPLE[who].name + '.' : '';
  };
  const seatsLeft = run => run.seats - run.left;
  const warned = run => { const e = tonight(run); return !!e && e.role === 'spy' && has(run, 'lookout'); };

  // What giving the toad at the gate a seat would cost, for the player to weigh first. It is null when there is no
  // seat to give. It must read the same for a friend and a spy, and never says whether a rule is broken.
  function seatCost(run) {
    const e = tonight(run);
    if (!e || !e.role || run.night >= NIGHTS || seatsLeft(run) < 1) return null;
    const hidden = !!run.forged && run.left === 0, most = n => Math.min(MAX_SUSPICION, run.suspicion + n);
    return { left: seatsLeft(run), after: seatsLeft(run) - 1, hidden, friend: most(hidden ? 0 : 1), spy: most(2),
      spies: SPIES[run.level].slice(0, run.night).some(n => n > 0), later: ASKERS.slice(run.night, NIGHTS - 1).flat().length };
  }

  // letIn: true to let the toad through, false to turn it away.
  function decide(run, letIn) {
    const e = tonight(run), t = toadOf(e), decrees = decreesOf(run), broken = brokenBy(e, decrees), person = e.who && PEOPLE[e.who];
    const before = run.suspicion;
    let kind, text, passed = letIn;
    const why = () => DECREES[broken[0]].why(t, e);
    const rule = () => 'The rule: ' + DECREES[broken[0]].text;
    const kept = !letIn && seatsLeft(run) > 0 && run.night < NIGHTS - 1 ? ' You keep the seat.' : '';
    const leave = () => {
      run.missed = run.missed.filter(m => m.who !== e.who);
      if (!e.again && run.night + RETURN_AFTER < NIGHTS) { run.missed.push({ who: e.who, toad: e.toad, tip: e.tip, due: run.night + RETURN_AFTER }); return kept + ' They may try again in two nights.'; }
      run.missed.push({ who: e.who, toad: e.toad, tip: e.tip, due: 0 }); return kept + ' They will not get another chance.';
    };
    if (e.role === 'friend' && letIn && seatsLeft(run) > 0) {
      kind = 'saved'; run.left++;
      if (e.who === 'tilly') { run.tilly = true; run.suspicion += tillyCost(run); text = 'It is Tilly! She runs for the boat and does not look back.'; }
      else {
        run.crew.push({ who: e.who, toad: e.toad }); run.missed = run.missed.filter(m => m.who !== e.who);
        text = person.name + ' is in the boat!';
        if (broken.length) { if (run.forged && run.left === 1) text += ' Marsh\'s forged papers fooled the guards.'; else run.suspicion++; }
      }
    } else if (e.role === 'friend') {
      kind = letIn ? 'full' : 'lost'; passed = false;
      text = e.who === 'tilly' ? 'That was Tilly. The guards take her back to the tower.'
        : (letIn ? 'The boat is full. ' + person.name + ' has to go back.' : 'That was ' + person.name + '. You turned them away.') + leave();
      if (broken.length && !letIn) run.streak++;
    } else if (letIn && broken.length) {
      kind = 'wrong'; run.streak = 0;
      if (e.role === 'spy') { run.suspicion += 2; text = 'That was one of the king\'s spies! They did not fit the note.'; }
      else { run.suspicion++; text = 'The guards noticed. ' + why() + ' ' + rule(); }
    } else if (!letIn && !broken.length) {
      kind = 'wrong'; run.streak = 0; run.suspicion++;
      text = 'The guards noticed. That toad broke no rules.';
    } else {
      kind = 'right'; run.streak++; run.right++;
      text = letIn ? 'Right. No rules broken.' : e.role === 'spy' ? 'Right. That was a spy.' : 'Right. ' + why();
    }
    if (kind === 'wrong') run.slips = (run.slips || 0) + 1;
    if (run.streak >= CALM_AFTER[run.level]) { run.streak = 0; if (run.suspicion > 0) run.suspicion--; }
    run.suspicion = Math.min(run.suspicion, MAX_SUSPICION);
    const change = run.suspicion - before;
    if (change > 0) text += ' Suspicion is now ' + run.suspicion + ' of ' + MAX_SUSPICION + '.';
    if (change < 0) text += ' Good work: suspicion drops to ' + run.suspicion + '.';
    // Save exactly what was shown, not a reconstruction of the encounter.
    run.log.push({ i: run.index, letIn: passed, choice: letIn, feedback: text, before, after: run.suspicion });
    run.index++;
    if (run.suspicion >= MAX_SUSPICION) run.phase = 'caught';
    else if (run.index >= run.queue.length) afterGate(run);
    return { kind, text, change, toad: t, letIn: passed };
  }
  // The gate review is only available after the gate has closed. Old saves
  // recorded passage, not attempted choices or feedback; never guess those.
  function gateReview(run) {
    if (!['night-over', 'caught', 'end'].includes(run.phase)) return [];
    return run.log.filter(l => l.i < run.index).map(l => ({
      number: l.i + 1,
      decision: typeof l.choice === 'boolean' ? (l.choice ? 'You chose to let them through.' : 'You chose to turn them away.') :
        (l.letIn ? 'This toad passed the gate.' : 'This toad did not pass the gate.'),
      feedback: typeof l.feedback === 'string' && l.feedback ? l.feedback : 'Earlier save: feedback was not recorded.',
      suspicion: Number.isInteger(l.before) && Number.isInteger(l.after) ?
        'Suspicion: ' + l.before + ' to ' + l.after + ' of ' + MAX_SUSPICION + '.' : null,
    }));
  }
  function afterGate(run) {
    // Seats still empty when nobody else will ask, and somebody was turned away.
    if (run.night === NIGHTS - 1 && !run.asked.length && run.phase === 'play') run.wasted = run.missed.length ? seatsLeft(run) : 0;
    if (run.night >= NIGHTS) run.phase = 'end';
    else if (run.asked.length < QUESTIONS[run.level][run.night - 1]) run.phase = 'questions';
    else run.phase = run.night === OFFER_NIGHT && run.crew.length && !run.named ? 'offer' : 'night-over';
  }

  // ── The Henchman's questions ──────────────────────────────
  // He asks about a toad you let through. Each answer states one thing he can check. One is true.
  const PLACE = ['first', 'second', 'third', 'fourth', 'fifth', 'sixth', 'seventh', 'eighth', 'ninth', 'tenth', 'eleventh'];
  const SAY = {
    place: v => 'It came ' + (v < 0 ? 'last' : PLACE[v]) + ' in the queue. ' + (v === 0 ? 'I was still lighting the lamp.' : 'My eyes were tired by then.'),
    papers: () => 'Its papers matched the toad, so I trusted them.',
    glasses: v => v ? 'It had glasses on. I took it for a palace clerk.' : 'It had no glasses on. I took it for a farm toad.',
    flies: v => v ? 'It had ' + fliesWords(v) + '. I was busy counting.' : 'It had no flies at all. It looked clean enough for the palace.',
    head: v => ({ hat: 'It had a hat on. I could not see its face well.', hood: 'It had a hood on. I could not see its face well.', hair: 'It had a lot of hair. It got in the way.', nothing: 'There was nothing on its head, so there was little to check.' })[v],
    kind: v => v === 'toad' ? 'It was an ordinary toad. Nothing looked strange.' : 'It was a ' + v + '. I thought it worked for the king.',
  };
  const ABOUT = { hat: 'head', pointed: 'head', hood: 'head', hair: 'head', glasses: 'glasses', glassesHat: ['glasses', 'head'], flies: 'flies', flies2: 'flies', robot: 'kind', skeleton: 'kind', papers: 'papers' };
  function question(run) {
    const n = run.asked.length, rnd = random(run.seed * 17 + run.night * 101 + n * 13);
    const free = run.log.filter(l => !run.asked.includes(l.i)), e = l => run.queue[l.i], bad = l => brokenBy(e(l), decreesOf(run)).length > 0;
    const l = free.find(x => x.letIn && e(x).role === 'friend' && bad(x)) || free.find(x => x.letIn && bad(x)) || free.find(x => x.letIn) || free[0];
    const entry = e(l), t = toadOf(entry), h = honest(t), pages = taught(run.level, run.night), broken = brokenBy(entry, decreesOf(run)).flatMap(d => ABOUT[d]);
    const facts = { place: l.i, head: h.head }; 
    if (pages.includes('glasses')) facts.glasses = h.glasses;
    if (pages.includes('flies')) facts.flies = h.flies;
    if (pages.includes('kinds')) facts.kind = h.kind;
    if (entry.papers && !mismatches(t, entry.papers).length) facts.papers = true;
    // He has already seen the broken rule, so no answer talks about it.
    const topics = shuffle(Object.keys(facts).filter(k => !broken.includes(k)), rnd);
    const truth = topics[0], lies = topics.slice(1).filter(k => k !== 'papers').slice(0, 2);
    while (lies.length < 2) lies.push('place');
    const wrong = { place: () => pick(PLACE.slice(0, run.queue.length).map((_, i) => i).filter(i => i !== l.i), rnd), glasses: () => !h.glasses,
      flies: () => pick([0, 1, 2, 3, 4].filter(v => v !== h.flies), rnd), head: () => pick(['hat', 'hood', 'hair', 'nothing'].filter(v => v !== h.head), rnd), kind: () => pick(['toad', 'robot', 'skeleton'].filter(v => v !== h.kind), rnd) };
    // With few facts to use, two answers may be about the same thing, but never the same words.
    const said = new Set();
    const untrue = k => { let text; do text = SAY[k](wrong[k]()); while (said.has(text)); said.add(text); return { topic: k, text, ok: false }; };
    const answers = shuffle([{ topic: truth, text: SAY[truth](facts[truth]), ok: true }, ...lies.map(untrue)], rnd);
    const real = k => k === 'place' ? 'it came ' + PLACE[l.i] + ' in the queue' : k === 'head' ? (h.head === 'nothing' ? 'there was nothing on its head' : 'it had ' + fieldWords('head', h.head)) : k === 'kind' ? 'it was ' + fieldWords('kind', h.kind) : 'it had ' + fieldWords(k, h[k]);
    return { i: l.i, entry, toad: t, letIn: l.letIn, seen: broken.length && entry.role !== 'spy' ? DECREES[brokenBy(entry, decreesOf(run))[0]].why(t, entry) : null, answers, real };
  }
  function answer(run, choice) {
    const q = question(run), a = q.answers[choice], before = run.suspicion;
    run.asked.push(q.i);
    if (!a.ok) run.doubted = (run.doubted || 0) + 1;
    if (a.ok) { if (run.level !== 'tricky' && run.suspicion > 0) run.suspicion--; }
    else run.suspicion = Math.min(MAX_SUSPICION - 1, run.suspicion + 1);  // his questions alone never shut the gate
    afterGate(run);
    return { ok: a.ok, change: run.suspicion - before, text: a.ok ? null : 'He checks the log. ' + cap(q.real(a.topic)) + '.' };
  }

  // The king's offer: name someone you saved and he forgets everything, or say nothing.
  function reply(run, who) {
    if (run.phase !== 'offer') return false;
    if (who) {
      const c = run.crew.find(x => x.who === who); if (!c) return false;
      run.crew = run.crew.filter(x => x.who !== who); run.named = who; run.suspicion = 0; run.seats++;
    } else { run.named = 'nobody'; run.suspicion = Math.min(MAX_SUSPICION - 1, run.suspicion + 1); }
    run.phase = 'night-over';
    return true;
  }

  // Five lanterns, each for a different thing, so there is more than one good way to play.
  const SLIPS_ALLOWED = 3;
  const rating = run => [
    { id: 'tilly', ok: run.tilly }, { id: 'seats', ok: !run.wasted }, { id: 'eyes', ok: (run.slips || 0) <= SLIPS_ALLOWED },
    { id: 'answers', ok: !run.doubted }, { id: 'secret', ok: !run.named || run.named === 'nobody' },
  ];

  function validRun(r) {
    const person = c => !!c && !!PEOPLE[c.who] && byId.has(c.toad);
    return !!r && r.v === 4 && LEVELS.includes(r.level) && Number.isInteger(r.night) && r.night >= 1 && r.night <= NIGHTS &&
      Array.isArray(r.queue) && (r.phase === 'plan' ? r.night === NIGHTS : r.queue.length > 0) && r.queue.every(e => byId.has(e.toad) && (!e.who || !!PEOPLE[e.who])) &&
      Number.isInteger(r.index) && r.index >= 0 && r.index <= r.queue.length && (r.phase !== 'play' || r.index < r.queue.length) &&
      Number.isInteger(r.suspicion) && r.suspicion >= 0 && r.suspicion <= MAX_SUSPICION && Number.isInteger(r.seats) &&
      Array.isArray(r.crew) && r.crew.every(person) && Array.isArray(r.missed) && r.missed.every(person) && Array.isArray(r.used) && Array.isArray(r.asked) &&
      Array.isArray(r.log) && r.log.every(l => Number.isInteger(l.i) && l.i >= 0 && l.i < r.queue.length) && (r.phase !== 'questions' || r.log.length > r.asked.length) &&
      (r.plan === null || !!PLANS[r.plan]) && (r.night < NIGHTS || r.phase === 'plan' || !!r.plan) && (!r.deeds || Object.keys(r.deeds).every(d => DEEDS[d] && ['yes', 'no'].includes(r.deeds[d]))) && (!r.named || r.named === 'nobody' || !!PEOPLE[r.named]) &&
      ['plan', 'intro', 'play', 'questions', 'offer', 'night-over', 'caught', 'end'].includes(r.phase) && typeof r.start === 'string';
  }

  return { NIGHTS, MAX_SUSPICION, LEVELS, DECREES, PLAN, SPIES, SEATS, ASKERS, PEOPLE, PLANS, QUESTIONS, CROWD, DEEDS, pendingDeed, doDeed, has, kindness, plansFor, choosePlan, tillyCost, planSpies, seatsLeft, seatCost, warned, question, answer, reply, FEATURES, byId, newRun, nextNight, retryNight, decide, gateReview, validRun, rating,
    decreesOf, tonight, friendsTonight, intentionWaiting, intentionCue, toadOf, brokenBy, describe, compare, papersWords, honest, headOf, fieldsFor, papersFor, PAGES, lessons, taught, known, tipMatches, tipParts, mismatches };
});
