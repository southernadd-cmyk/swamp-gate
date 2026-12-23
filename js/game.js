// The Swamp Gate — screens, settings, saves and the switch scanner. The rules are in rules.js.
(function () {
  'use strict';
  const $ = id => document.getElementById(id);
  const R = GateRules, S = GateStory, E = GateEndings;

  // ── Saves and preferences ─────────────────────────────────
  const store = GameStore.createStore(GameStore.profileFrom(location.search, window), localStorage);
  const scan = ScanCore.defaultPrefs();
  const voice = { enabled: true, voiceName: null, voiceIndex: 0, rate: 1, pitch: 1, volume: 1 };
  const display = { contrast: null, text: null, pixel: true };
  const help = { describe: false, marks: null };   // marks: null follows the level (on for Gentle)
  function pick(obj, keys) { const o = {}; for (const k of keys) if (obj[k] !== undefined) o[k] = obj[k]; return o; }
  (function loadPrefs() {
    const p = store.read('prefs') || {};
    if (p.scan) Object.assign(scan, pick(p.scan, ['mode', 'interval', 'brake', 'parking', 'parkLoops', 'filter', 'wait']));
    if (p.voice) Object.assign(voice, pick(p.voice, ['enabled', 'voiceName', 'voiceIndex', 'rate', 'pitch', 'volume']));
    if (p.help) { help.describe = p.help.describe === true; if ([true, false, null].includes(p.help.marks)) help.marks = p.help.marks; }
    const d = store.read('display') || {};
    if ([true, false, null].includes(d.contrast)) display.contrast = d.contrast;
    if (['standard', 'large', null].includes(d.text)) display.text = d.text;
    if (d.pixel === false) display.pixel = false;
  })();
  const savePrefs = () => store.write('prefs', { scan, voice, help });

  let run = store.read('run');
  if (!R.validRun(run)) run = null;
  const saveRun = () => { if (run) store.write('run', run); else store.remove('run'); };
  const best = store.read('best') || {};
  const marksOn = () => help.marks === null ? !!run && run.level === 'gentle' : help.marks;

  // ── Display: the hub's settings are the starting point; a choice made here wins ──
  const HIGHLIGHTS = { yellow: '#ffd23f', cyan: '#3fe0ff', white: '#ffffff', pink: '#ff7ad9' };
  const media = q => window.matchMedia && window.matchMedia(q).matches;
  const highContrast = () => display.contrast !== null ? display.contrast : hub.display.highContrast !== undefined ? hub.display.highContrast : media('(prefers-contrast: more)');
  const largeText = () => display.text !== null ? display.text === 'large' : !!hub.display.largeText;
  // Pixel lettering is only for standard text and contrast; the others always use the plainer letters.
  const pixelLetters = () => display.pixel && !largeText() && !highContrast();
  const reducedMotion = () => !!hub.display.reducedMotion || media('(prefers-reduced-motion: reduce)');
  function applyDisplay() {
    const root = document.documentElement;
    root.classList.toggle('hc', highContrast());
    root.classList.toggle('large-text', largeText());
    root.classList.toggle('pixel', pixelLetters());
    const c = HIGHLIGHTS[hub.display.highlight];
    if (c) root.style.setProperty('--highlight', c); else root.style.removeProperty('--highlight');
    scene.refresh();
  }
  const saveDisplay = () => { store.write('display', display); applyDisplay(); };

  // ── Speech, the hub, the scanner and the picture ──────────
  const speech = GameSpeech.createSpeech(voice, {
    synth: window.speechSynthesis || null, Utterance: window.SpeechSynthesisUtterance || null,
    setTimer: (f, ms) => setTimeout(f, ms), clearTimer: id => clearTimeout(id),
    // Screen readers hear game messages through the live region when the game's own speech is off.
    announce: text => { if (!voice.enabled) { const a = $('announcer'); a.textContent = ''; a.textContent = text; } },
  });
  const hub = HubBridge.createBridge(window, scan, voice, {
    onSettings() { if (!voice.enabled) speech.cancel(); scanner.prefsChanged({ fromHub: true }); },
    onDisplay() { applyDisplay(); },
  });
  const scanner = ScanCore.createScanner({
    prefs: scan, now: () => performance.now(),
    setTimer: (f, ms) => setTimeout(f, ms), clearTimer: id => clearTimeout(id),
    speak: (text, done) => speech.speak(text, done), say: text => speech.speak(text),
    render: drawHighlight, isHidden: () => document.hidden,
  });
  const sheet = new Image();
  const goods = new Image();
  const scene = GateScene.create($('canvas'), sheet, reducedMotion, goods);
  sheet.src = 'assets/toadz.png'; goods.src = 'assets/props.png';
  // Loaded at the start, so a screen never shows the character before.
  const portraits = {};
  for (const who of Object.keys(S.CAST)) { const im = new Image(); im.alt = ''; im.src = 'assets/cast/' + who + '.png'; portraits[who] = im; }
  const sprite = id => R.byId.get(id).sprite;

  function drawHighlight(s) {
    for (const el of document.querySelectorAll('.scan-hi, .scan-paused')) el.classList.remove('scan-hi', 'scan-paused');
    const item = s.items[s.index];
    if (item) { item.el.classList.add('scan-hi'); if (s.braked) item.el.classList.add('scan-paused'); }
    $('scan-status').textContent = item ? item.label : s.parked ? 'Parked. Press Enter to start scanning.' : scan.mode === 'auto' ? 'Scanning' : 'Space to scan';
  }

  // ── Screens ───────────────────────────────────────────────
  // show({title, paragraphs, choices: [{id, label, speak?, act}], playing, night, keepId, say, redraw, status})
  let current = null;
  // The little pictures on the buttons, in the order they sit in assets/ui/icons.png.
  const ICONS = ['point', 'in', 'out', 'look', 'compare', 'rules', 'menu', 'next', 'back', 'skip', 'read', 'boat', 'lamp', 'cog', 'help', 'heart', 'door', 'home', 'talk', 'again', 'leaf', 'hush'];
  const ICON_FOR = { in: 'in', out: 'out', look: 'look', compare: 'compare', rules: 'rules', menu: 'menu', next: 'next', back: 'back', skip: 'skip', read: 'read', boat: 'boat', continue: 'lamp', new: 'boat', how: 'help', settings: 'cog', credits: 'heart',
    exit: 'door', main: 'home', start: 'in', again: 'again', all: 'again', resume: 'next', none: 'hush', a0: 'talk', a1: 'talk', a2: 'talk', lock: 'in', letter: 'rules', song: 'talk', crowd: 'compare', run: 'skip',
    auto: 'again', speed: 'skip', tts: 'read', voice: 'talk', describe: 'look', marks: 'rules', contrast: 'lamp', text: 'help' };
  function icon(id) { const i = el('span', undefined, 'ico'); i.setAttribute('aria-hidden', 'true'); i.style.setProperty('--i', ICONS.indexOf(ICON_FOR[id] || 'leaf')); return i; }
  const el = (tag, text, cls) => { const e = document.createElement(tag); if (text !== undefined) e.textContent = text; if (cls) e.className = cls; return e; };
  function show(spec) {
    current = spec;
    document.body.classList.toggle('playing', !!spec.playing);
    document.body.classList.toggle('title', spec.title === 'The Swamp Gate');
    $('screen-title').textContent = spec.title;
    document.title = spec.title === 'The Swamp Gate' ? spec.title : spec.title + ' · The Swamp Gate';
    $('body').replaceChildren(...(spec.paragraphs || []).map(t => typeof t === 'string' ? el('p', t) : el('p', t.text, t.className)));
    $('body').hidden = !(spec.paragraphs || []).length;
    document.body.classList.toggle('guide', !!spec.cards);
    document.body.classList.toggle('telling', !!spec.portrait);
    document.body.classList.toggle('asking', !!spec.evidence);
    document.body.classList.toggle('night', !!spec.night);
    $('scene').className = spec.portrait ? 'story ' + spec.portrait : '';
    $('canvas').hidden = !!spec.portrait; $('portrait').hidden = !spec.portrait;
    if (spec.portrait) $('portrait').replaceChildren(portraits[spec.portrait]);
    $('evidence').hidden = !spec.evidence;
    if (spec.evidence) { const d = el('div'); d.append(...spec.evidence.lines.map(l => el('p', l))); $('evidence').replaceChildren(toadPicture(spec.evidence.toad), d); }
    $('cards').hidden = !spec.cards;
    $('cards').replaceChildren(...(spec.cards || []).map(drawCard));
    $('cards').className = spec.cards && spec.cards.length > 5 ? 'two-rows' : '';
    drawNight(spec);
    const items = spec.choices.map(c => {
      const b = el('button', undefined, 'btn'); b.type = 'button'; b.append(icon(c.id), el('span', c.label));
      b.addEventListener('click', () => { scanner.stop(); c.act(); });
      return { id: c.id, label: c.label, speak: c.speak, el: b, activate: () => c.act() };
    });
    $('choices').replaceChildren(...items.map(i => i.el));
    $('choices').classList.toggle('many', !spec.playing && !spec.portrait && items.length > 6);
    if (spec.status !== undefined || !spec.redraw) $('status').textContent = spec.status || '';
    if (spec.redraw) scanner.update(items, { focusId: spec.keepId ?? null, say: spec.say ?? null });
    else {
      if (document.activeElement !== $('screen-title')) $('screen-title').focus({ preventScroll: true });
      scanner.open(items, { keepId: spec.keepId ?? null, say: spec.say ?? null });
    }
  }
  // Suspicion, the rules, the friends' note and the papers.
  let looked = false;
  function drawNight(spec) {
    for (const id of ['meter', 'decrees', 'tip', 'papers']) $(id).hidden = true;
    if (!spec.night) return;
    const e = spec.playing ? R.tonight(run) : null;
    const m = $('meter'); m.hidden = false;
    const pips = el('span', undefined, 'pips'); pips.setAttribute('aria-hidden', 'true');
    for (let i = 0; i < R.MAX_SUSPICION; i++) pips.append(el('i', undefined, i < run.suspicion ? 'on' : ''));
    m.replaceChildren(el('span', 'Suspicion ' + run.suspicion + ' of ' + R.MAX_SUSPICION), pips);
    const ol = el('ol'), broken = e ? R.brokenBy(e, R.decreesOf(run)) : [];
    for (const d of R.decreesOf(run)) { const li = el('li', R.DECREES[d].text); if (e && looked && marksOn()) li.append(el('b', broken.includes(d) ? '✗ Broken' : '✓ OK')); ol.append(li); }
    $('decrees').hidden = false; $('decrees').replaceChildren(el('h2', 'The king\'s rules'), ol);
    const friends = R.friendsTonight(run), ul = el('ul'), last = run.night === R.NIGHTS;
    for (const f of friends) {
      const li = el('li', (last ? 'Tilly' : R.PEOPLE[f.who].name + ' (' + S.PEOPLE[f.who].job + ')') + ': ' + f.tip.text + doneWords(f)), t = R.byId.get(f.toad), sw = t.kind === 'toad' && !t.hood ? swatch(t) : null;  // a hood hides the toad's own colour
      if (sw) li.append(' ', sw);
      ul.append(li);
    }
    $('tip').hidden = false; $('tip').replaceChildren(el('h2', last ? 'Tilly\'s disguise' : 'The boat: ' + seatWords(R.seatsLeft(run)) + ' left'), ul);
    if (e && e.papers) {
      // Look closely adds a second row, so the papers and the toad can be compared straight down.
      const rows = R.compare(R.toadOf(e), e.papers), table = el('table'), row = (name, cells) => {
        const tr = el('tr'), th = el('th', name); th.scope = 'row'; tr.append(th, ...cells); return tr;
      };
      const head = el('tr'); head.append(el('td', ''), ...rows.map(r => { const th = el('th', r.name); th.scope = 'col'; return th; }));
      table.append(head, row('Papers say', rows.map(r => el('td', r.says))));
      if (looked) table.append(row('You see', rows.map(r => el('td', r.sees + (marksOn() ? r.match ? ' ✓' : ' ✗' : '')))));
      $('papers').hidden = false; $('papers').replaceChildren(table);
    }
  }
  const seatWords = n => (n ? ['', 'one', 'two', 'three'][n] : 'no') + (n === 1 ? ' seat' : ' seats');
  function doneWords(f) {
    const i = run.queue.indexOf(f);
    if (i >= run.index) return '';
    return run.log.some(l => l.i === i && l.letIn) ? ' (in the boat)' : ' (gone)';
  }

  // ── Comparison pages ──────────────────────────────────────
  // Real toadz side by side, each showing one thing. While a night is on, each card also says whether
  // tonight's rules allow it.
  const all = [...R.byId.values()];
  const PLAIN = { hat: null, hair: null, glasses: false, flies: 0, hood: false, kind: 'toad' };
  const example = (want, not = []) => { const w = { ...PLAIN, ...want }; const fits = t => Object.keys(w).every(k => typeof w[k] === 'function' ? w[k](t[k]) : t[k] === w[k]); return all.find(t => fits(t) && !not.includes(t.id)) || all.find(fits); };
  const anyHat = v => !!v;
  const PAGE = {
    head: () => ({ title: 'What is on its head?', text: 'There are four types. A hood goes all the way round the face. A hood is not a hat, and hair is not a hat.',
      cards: [['Hat', example({ hat: 'cap' })], ['Hood', example({ hood: true })], ['Hair', example({ hair: 'wild orange hair' })], ['Nothing', example({})]] }),
    hats: () => ({ title: 'Kinds of hat', text: 'All of these are hats. Your note may name one, so here they are together.',
      cards: ['cap', 'pointed hat', 'woolly hat', 'tall hat', 'fez', 'floppy hat', 'feathered hat'].map(h => [h[0].toUpperCase() + h.slice(1), example({ hat: h })]) }),
    glasses: () => { const a = example({ glasses: true }), b = example({ glasses: true }, [a.id]); return { title: 'Glasses or no glasses?', text: 'Glasses have a frame or a band around the eyes. Goggles and sunglasses count as glasses too.',
      cards: [['Glasses', a], ['Glasses', b], ['Glasses and a hat', example({ glasses: true, hat: anyHat })], ['No glasses', example({})], ['No glasses', example({ hat: anyHat })]] }; },
    flies: () => ({ title: 'Count the flies', text: 'Flies are small and black with white wings. They buzz above and beside the toad. There are never more than four.',
      cards: [['No flies', example({})], ['One fly', example({ flies: 1 })], ['Two flies', example({ flies: 2 })], ['Three flies', example({ flies: 3 })], ['Four flies', example({ flies: 4 })]] }),
    kinds: () => ({ title: 'Toad, robot or skeleton?', text: 'Robots are grey and square, with a red light on top. Skeletons are all bones, and may be white or red. A hat can cover a robot\'s light.',
      cards: [['Ordinary toad', example({})], ['Robot', example({ kind: 'robot' })], ['White skeleton', example({ kind: 'skeleton', colour: 'white' })], ['Red skeleton', example({ kind: 'skeleton', colour: 'red' })]] }),
    papers: () => {
      const hair = example({ hair: 'wild orange hair' }), hood = example({ hood: true });
      const card = (t, says) => { const sees = R.headOf(t); return [says === sees ? '✓ These match' : '✗ These do not match', t, ['Papers say: ' + says, 'You see: ' + sees]]; };
      return { title: 'How to check papers', text: 'The papers say what should be on the toad\'s head. Read them, then look at the toad. If they do not match, turn the toad away. If they do match, check the king\'s other rules as usual.',
        cards: [card(hair, 'hair'), card(hair, 'nothing'), card(hood, 'hat')] };
    },
  };
  // The two main colours of a toad's body, taken from its picture, for the friends' note.
  const skins = new Map();
  function swatch(t) {
    if (!sheet.complete || !sheet.naturalWidth) return null;
    if (!skins.has(t.id)) {
      const c = document.createElement('canvas'); c.width = 36; c.height = 36; const g = c.getContext('2d', { willReadFrequently: true });
      g.drawImage(sheet, t.sprite % 20 * 36, Math.floor(t.sprite / 20) * 36, 36, 36, 0, 0, 36, 36);
      const d = g.getImageData(4, 24, 28, 5).data, n = new Map();
      for (let i = 0; i < d.length; i += 4) if (d[i + 3] > 200 && d[i] + d[i + 1] + d[i + 2] > 60) { const k = `rgb(${d[i]},${d[i + 1]},${d[i + 2]})`; n.set(k, (n.get(k) || 0) + 1); }
      const top = [...n].sort((a, b) => b[1] - a[1]);
      skins.set(t.id, [top[0][0], (top[1] && top[1][1] > top[0][1] * .4 ? top[1] : top[0])[0]]);
    }
    const [a, b] = skins.get(t.id), s = el('i', undefined, 'swatch');
    s.setAttribute('aria-hidden', 'true'); s.style.background = `linear-gradient(90deg, ${a} 65%, ${b} 65%)`; return s;
  }
  const PAGE_NAMES = { head: 'Heads', hats: 'Hats', glasses: 'Glasses', flies: 'Flies', kinds: 'Kinds of toad', papers: 'Papers' };
  function toadPicture(t) {
    const d = el('span', undefined, 'pic'); d.setAttribute('aria-hidden', 'true');
    d.style.backgroundPosition = (t.sprite % 20) / 19 * 100 + '% ' + Math.floor(t.sprite / 20) / (Math.ceil(all.length / 20) - 1) * 100 + '%';
    return d;
  }
  function drawCard(c) {
    const f = el('figure'), cap = el('figcaption'); cap.append(el('b', c.label));
    for (const l of c.lines) cap.append(el('span', l));
    f.append(toadPicture(c.toad), cap); return f;
  }
  function guidePage(name) {
    const p = PAGE[name](), rules = run ? R.decreesOf(run).filter(d => d !== 'papers') : [];
    const cards = p.cards.map(([label, toad, lines]) => {
      if (lines) return { label, toad, lines };
      const broken = rules.filter(d => R.DECREES[d].broken(toad, {}));
      return { label, toad, lines: rules.length ? [broken.length ? '✗ Not allowed tonight' : '✓ Allowed tonight'] : [] };
    });
    const read = p.title + ' ' + p.text + ' ' + cards.map(c => [c.label, ...c.lines].join('. ').replace(/[✓✗] /g, '')).join('. ') + '.';
    return { ...p, cards, read };
  }
  // Before a night: only the pages its new rules need.
  function showLessons(i = 0) {
    const pages = R.lessons(run.level, run.night);
    if (i >= pages.length) { showIntro(); return; }
    const p = guidePage(pages[i]), last = i === pages.length - 1;
    show({
      title: 'New tonight: ' + p.title, paragraphs: [p.text], cards: p.cards, say: p.read,
      choices: [
        { id: 'next', label: last ? 'On to night ' + run.night : 'Next: ' + PAGE_NAMES[pages[i + 1]], act: () => showLessons(i + 1) },
        { id: 'read', label: 'Read this again', act: () => speakHeld(p.read) },
      ],
    });
  }
  // Compare types: every page taught so far, at any time.
  function showCompare(back, i = 0, turned = false) {
    const pages = run ? R.taught(run.level, run.night) : R.PAGES, p = guidePage(pages[i]), next = (i + 1) % pages.length;
    show({
      title: p.title, paragraphs: [p.text], cards: p.cards, say: p.read, keepId: turned ? 'next' : null,
      choices: [
        { id: 'back', label: 'Back', act: back },
        { id: 'next', label: 'Next: ' + PAGE_NAMES[pages[next]], act: () => showCompare(back, next, true) },
        { id: 'read', label: 'Read this again', act: () => speakHeld(p.read) },
      ],
    });
  }

  // ── Main menu ─────────────────────────────────────────────
  const titleToadz = (() => { const all = [...R.byId.values()], find = f => all.find(f).sprite; return [find(t => t.hat === 'pointed hat' && t.tall), find(t => t.hood), find(t => t.kind === 'robot' && t.hat)]; })();
  const LEVEL_NAMES = { gentle: 'Gentle', standard: 'Standard', tricky: 'Tricky' };
  function showMain(keepId = null) {
    backTo = null;
    scene.title(titleToadz);
    const choices = [];
    if (run) choices.push({ id: 'continue', label: run.phase === 'end' && run.tilly ? 'Continue: the ending' : 'Continue: night ' + run.night, act: resume });
    choices.push(
      { id: 'new', label: 'New game', act: showLevel },
      { id: 'how', label: 'How to play', act: () => showHowTo(0, () => showMain('how')) },
      { id: 'settings', label: 'Settings', act: () => showSettings(() => showMain('settings')) },
      { id: 'credits', label: 'Credits', act: showCredits },
      { id: 'exit', label: 'Exit game', act: exitGame });
    const paras = ['King Gremplin has locked your sister in his tower. She is safe while you guard his gate and follow his rules. You are going to have to break them.'];
    const found = E.FATES.filter(f => (best.fates || []).includes(f.id)).length, crews = (best.crews || []).length;
    if (found) paras.push({ text: 'Endings found: ' + found + ' of ' + E.FATES.length + '. Different boats: ' + crews + '.', className: 'note' });
    const rated = R.LEVELS.filter(l => best.ratings && best.ratings[l] > 0);
    if (rated.length) paras.push({ text: 'Best rating out of 5: ' + rated.map(l => LEVEL_NAMES[l] + ' ' + best.ratings[l]).join(', ') + '.', className: 'note' });
    show({ title: 'The Swamp Gate', paragraphs: paras, choices, keepId, say: 'The Swamp Gate. Main menu.' });
  }
  function showLevel() {
    const go = level => () => { run = R.newRun(level, Math.floor(Math.random() * 2 ** 32)); saveRun(); backTo = null; startNight(); };
    show({
      title: 'Choose a level', say: 'Choose a level.',
      paragraphs: ['Gentle: more seats in the boat. One or two rules, and Look closely marks what is wrong.', 'Standard: seats are short, so you must choose. More rules, and a few spies.', 'Tricky: more rules at once, more spies and more questions.', 'The story is the same on every level, and there are no time limits.']
        .concat(run && !(run.phase === 'end' && run.tilly) ? [{ text: 'A new game replaces your saved game.', className: 'note' }] : []),
      choices: [...R.LEVELS.map(l => ({ id: l, label: LEVEL_NAMES[l], act: go(l) })), { id: 'back', label: 'Back', act: () => showMain('new') }],
    });
  }
  function showCredits() {
    show({
      title: 'Credits', say: 'Credits. The toadz are CrypToadz, by Gremplin.',
      paragraphs: ['The toadz are CrypToadz by Gremplin, given to the public domain (CC0). King Gremplin, Colonel Floorbin, the Henchman, the Adventurer, the Hero of the Swamp and Little Sister are CrypToadz too. This story about them is our own.', 'This is a fan-made game. It is not made or endorsed by the CrypToadz project. There is nothing to buy, and no wallet is used.', 'Toad pictures from the CrypToadz On-Chain project (CC0). Lettering: Lexend, under the SIL Open Font License.', 'Goods on the dock: Zabin, Daneeklu, Jetrel, Hyptosis, Redshrike and Bertram, from “RPG Tiles: Cobble stone paths & town objects” on opengameart.org, under CC BY-SA 3.0. Cut out, made smaller and recoloured.'],
      choices: [{ id: 'back', label: 'Back', act: () => showMain('credits') }],
    });
  }
  // Where Resume goes: back to a story page if the menu was opened there, or to wherever the night is.
  let backTo = null;
  function resume() {
    if (backTo) { const go = backTo; backTo = null; go(); return; }
    // Left during a night's opening: hear it from the start, so no story or lesson is missed.
    if ((run.phase === 'intro' || run.phase === 'plan') && run.told !== run.night) { startNight(); return; }
    ({ plan: showPlan, intro: showIntro, play: () => showPlay({ say: 'Back at the gate. ' + toadWords() }), questions: showQuestion, offer: showOffer, 'night-over': showNightOver, caught: showCaught, end: finish })[run.phase]();
  }
  const openMenu = back => { backTo = back; showPause(); };

  // ── Nights ────────────────────────────────────────────────
  // The start of a night: story, then the plan (last night), who wants a seat, what is new, and the rules.
  function startNight() { tell(S.scenes(run, R), 0, run.phase === 'plan' ? showPlan : showBoat); }
  function tell(list, i, done) {
    if (i >= list.length) { done(); return; }
    const sc = list[i];
    if (sc.pond) scene.pond(run.crew.map(c => sprite(c.toad)));
    const read = sc.title + '. ' + sc.paras.join(' ');
    show({
      title: sc.title, portrait: sc.pond ? null : sc.who, paragraphs: sc.paras, say: read,
      choices: [
        { id: 'next', label: 'Next', act: () => tell(list, i + 1, done) },
        { id: 'read', label: 'Read this again', act: () => speakHeld(read) },
        ...(i < list.length - 1 ? [{ id: 'skip', label: 'Skip the story', act: done }] : []),
        { id: 'menu', label: 'Menu', act: () => openMenu(() => tell(list, i, done)) },
      ],
    });
  }
  // Who is asking for a seat, why, and how to know them at the gate.
  function showBoat(then = showLessons) {
    const friends = R.friendsTonight(run), last = run.night === R.NIGHTS;
    const seats = seatWords(run.seats), title = last ? 'Tilly\'s disguise' : 'Who wants a seat';
    const paras = last ? ['Tonight Tilly will look like ' + friends[0].tip.text + '. ' + (R.planSpies(run.level, run.plan) ? 'Watch for spies: they will not fit this.' : 'There are no spies tonight.'), S.PLANS[run.plan].text, 'Letting her through will add ' + R.tillyCost(run) + ' to suspicion.']
      : ['The boat has ' + seats + ' tonight.' + (friends.length > run.seats ? ' Not everyone can go.' : '')].concat(friends.map(f =>
        R.PEOPLE[f.who].name + (f.again ? ' is back, and will not get another chance. ' : ': ' + S.PEOPLE[f.who].job + '. ') + S.PEOPLE[f.who].plea + ' Look for ' + f.tip.text + '.'));
    const read = title + '. ' + paras.join(' ');
    show({
      title, portrait: 'adventurer', paragraphs: paras, say: read,
      choices: [
        { id: 'next', label: then === showLessons ? 'Next' : 'Back', act: () => then() },
        { id: 'read', label: 'Read this again', act: () => speakHeld(read) },
        { id: 'menu', label: 'Menu', act: () => openMenu(() => showBoat(then)) },
      ],
    });
  }
  // What a plan costs, in plain numbers, so it is a choice and not a guess.
  const planRisk = p => { const n = R.planSpies(run.level, p), c = R.tillyCost(run, p); return 'Adds ' + c + ' to suspicion. ' + (n ? n + (n === 1 ? ' spy.' : ' spies.') : 'No spies.'); };
  function showPlan() {
    run.told = run.night; saveRun();
    const can = R.plansFor(run), cannot = Object.keys(R.PLANS).filter(p => !can.includes(p));
    const paras = can.map(p => S.PLANS[p].name + '. ' + S.PLANS[p].text + ' ' + planRisk(p));
    if (cannot.length) paras.push({ text: 'Not possible without help: ' + cannot.map(p => S.PLANS[p].name + ' (' + S.PLANS[p].needs + ')').join('; ') + '.', className: 'note' });
    const read = 'Choose a plan. ' + paras.map(p => p.text || p).join(' ');
    show({
      title: 'Choose a plan', portrait: 'hero', paragraphs: paras, say: read,
      choices: can.map(p => ({ id: p, label: S.PLANS[p].name, act: () => { R.choosePlan(run, p); saveRun(); showBoat(); } })).concat(
        { id: 'read', label: 'Read this again', act: () => speakHeld(read) }, { id: 'menu', label: 'Menu', act: () => showPause() }),
    });
  }
  const EXTRA = { papers: 'Toadz carry papers from tonight. If the papers do not match the toad, turn it away. Look closely puts the two side by side.', spies: 'Take care: spies are about. They whisper to you too, but they do not fit the note.' };
  const rulesWords = () => 'The king\'s rules. ' + R.decreesOf(run).map(d => R.DECREES[d].text).join(' ');
  function tipWords() {
    const left = R.friendsTonight(run).filter(f => run.queue.indexOf(f) >= run.index);
    const who = left.map(f => R.PEOPLE[f.who].name + ', ' + f.tip.text).join('; and ');
    if (run.night === R.NIGHTS) return left.length ? 'Watch for ' + who + '.' : '';
    return 'The boat has ' + seatWords(R.seatsLeft(run)) + ' left. ' + (left.length ? 'Still to come: ' + who + '.' : 'Nobody else is asking tonight.');
  }
  function introParas() {
    const out = [], first = f => R.PLAN[run.level].findIndex(f) === run.night - 1;
    if (first(d => d.includes('papers'))) out.push(EXTRA.papers);
    if (R.SPIES[run.level].findIndex(n => n > 0) === run.night - 1) out.push(EXTRA.spies);
    if (run.night > 1 && R.has(run, 'singer') && run.night < R.NIGHTS) out.push('Fennel\'s songs have settled the guards a little.');
    return out.length ? out : ['These are the rules tonight. Take as long as you need.'];
  }
  function showIntro(keepId = null) {
    run.told = run.night; saveRun();
    scene.night(run.night); scene.empty();
    const paras = introParas(), read = 'Night ' + run.night + '. ' + paras.join(' ') + ' ' + rulesWords() + ' ' + tipWords();
    show({
      title: 'Night ' + run.night + ' of ' + R.NIGHTS, night: true, paragraphs: paras, say: read, keepId,
      choices: [
        { id: 'start', label: 'Open the gate', act: () => { run.phase = 'play'; saveRun(); showPlay({ say: toadWords() }); } },
        { id: 'boat', label: run.night === R.NIGHTS ? 'Tilly\'s disguise' : 'Who wants a seat', act: () => showBoat(() => showIntro('boat')) },
        { id: 'compare', label: 'Compare types', act: () => showCompare(() => showIntro('compare')) },
        { id: 'read', label: 'Read this again', act: () => speakHeld(read) },
        { id: 'menu', label: 'Menu', act: () => showPause() },
      ],
    });
  }

  const CLAIM = '“Psst. The Colonel sent me.”';
  const warning = () => R.warned(run) ? ' Dot signals from the reeds: that one is a spy!' : '';
  function toadWords() {
    const e = R.tonight(run);
    return 'Toad ' + (run.index + 1) + ' of ' + run.queue.length + '.' + (e.role ? ' They whisper: Psst. The Colonel sent me.' : '') + warning() + (help.describe ? ' ' + lookWords() : '');
  }
  function lookWords() {
    const e = R.tonight(run), broken = R.brokenBy(e, R.decreesOf(run));
    return R.describe(R.toadOf(e)) + (e.papers ? ' ' + R.papersWords(e.papers) + (marksOn() ? R.mismatches(R.toadOf(e), e.papers).length ? ' They do not match.' : ' They match.' : '') : '') +
      (marksOn() ? broken.length ? ' Rule broken: ' + broken.map(d => R.DECREES[d].text).join(' ') : ' No rules broken.' : '');
  }
  const seenWords = () => { const e = R.tonight(run); return R.describe(R.toadOf(e)) + (e.role ? ' ' + CLAIM + warning() : ''); };
  function showPlay({ say = null, keepId = null, redraw = false, keepLook = false, feedback = '', leaving = null } = {}) {
    if (!redraw && !keepLook) looked = help.describe;
    const e = R.tonight(run);
    scene.night(run.night); scene.show(sprite(e.toad), leaving);
    const status = looked ? seenWords() : e.role ? CLAIM + warning() : '';
    show({
      title: 'Toad ' + (run.index + 1) + ' of ' + run.queue.length, playing: true, night: true, redraw, keepId, say,
      status: [feedback, status].filter(Boolean).join(' '),
      choices: [
        { id: 'in', label: 'Let through', act: () => decide(true) },
        { id: 'out', label: 'Turn away', act: () => decide(false) },
        { id: 'look', label: 'Look closely', act: () => { looked = true; showPlay({ redraw: true, keepId: 'look' }); speakHeld(lookWords()); } },
        { id: 'compare', label: 'Compare types', act: () => showCompare(() => showPlay({ keepId: 'compare', keepLook: true })) },
        { id: 'rules', label: 'Hear the rules', act: () => speakHeld(rulesWords() + ' ' + tipWords() + ' Suspicion ' + run.suspicion + ' of ' + R.MAX_SUSPICION + '.') },
        { id: 'menu', label: 'Menu', act: () => showPause() },
      ],
    });
  }
  // The scan waits until a long reading has finished.
  function speakHeld(words) { scanner.hold(); speech.speak(words, () => scanner.release()); }

  let lastResult = '';
  function decide(letIn) {
    const from = sprite(R.tonight(run).toad), r = R.decide(run, letIn);
    lastResult = r.text; saveRun();
    if (run.phase === 'play') showPlay({ say: r.text + ' ' + toadWords(), feedback: r.text, leaving: { sprite: from, letIn: r.letIn } });
    else resume();
  }
  const takeResult = () => { const t = lastResult; lastResult = ''; return t ? [t] : []; };

  // ── The Henchman's questions, and the king's offer ────────
  function showQuestion(keepId = null) {
    const q = R.question(run), sc = S.questionScene(run), first = takeResult();
    const ask = q.seen ? '“' + q.seen + ' You let it through. Why?”' : q.letIn ? '“You let this toad through. Tell me about it.”' : '“You turned this toad away. Tell me about it.”';
    const papers = q.entry.papers ? ' Papers: ' + (R.mismatches(q.toad, q.entry.papers).length ? 'did not match.' : 'matched.') : '';
    const log = 'Gate log: toad ' + (q.i + 1) + ' of ' + run.queue.length + '.' + papers;
    const paras = first.concat(sc.paras, { text: ask, className: 'spaced' });
    const read = sc.title + '. ' + paras.map(p => p.text || p).join(' ') + ' ' + log;
    show({
      title: sc.title, portrait: 'henchman', paragraphs: paras, say: keepId ? null : read, keepId, evidence: { toad: q.toad, lines: [log] },
      choices: q.answers.map((a, i) => ({ id: 'a' + i, label: a.text, act: () => showAnswered(R.answer(run, i)) })).concat(
        { id: 'look', label: 'Look closely', act: () => { const w = R.describe(q.toad); $('evidence').lastChild.replaceChildren(el('p', log), el('p', w)); speakHeld(log + ' ' + w); } },
        { id: 'menu', label: 'Menu', act: () => showPause() }),
    });
  }
  function showAnswered(r) {
    saveRun();
    const paras = r.ok ? [S.ANSWERED.ok[run.asked.length % 2]] : [S.ANSWERED.no, r.text];
    paras.push(r.change > 0 ? 'Suspicion rises to ' + run.suspicion + ' of ' + R.MAX_SUSPICION + '.' : r.change < 0 ? 'Suspicion drops to ' + run.suspicion + '.' : 'Suspicion stays at ' + run.suspicion + '.');
    show({ title: r.ok ? 'He believes you' : 'He does not believe you', portrait: 'henchman', paragraphs: paras, say: paras.join(' '),
      choices: [{ id: 'next', label: 'Next', act: resume }, { id: 'menu', label: 'Menu', act: () => showPause() }] });
  }
  function showOffer() {
    const sc = S.offer(run), paras = takeResult().concat(sc.paras), read = sc.title + '. ' + paras.join(' ');
    const said = who => () => { R.reply(run, who); saveRun(); const p = who
      ? ['You say it quietly. The king writes it down, and pats you on the head with a sticky hand.', R.PEOPLE[who].name + ' is no longer safe. Suspicion is now 0.']
      : ['You say nothing. The king chews his slime, and looks at you for a long time.', '“Have it your way,” he says. Suspicion is now ' + run.suspicion + ' of ' + R.MAX_SUSPICION + '.'];
      show({ title: who ? 'You gave him a name' : 'You said nothing', portrait: 'king', paragraphs: p, say: p.join(' '), choices: [{ id: 'next', label: 'Next', act: resume }, { id: 'menu', label: 'Menu', act: () => showPause() }] }); };
    show({
      title: sc.title, portrait: 'king', paragraphs: paras, say: read,
      choices: [{ id: 'none', label: 'Say nothing', act: said(null) }, ...run.crew.map(c => ({ id: c.who, label: 'Name ' + R.PEOPLE[c.who].name, act: said(c.who) })),
        { id: 'read', label: 'Read this again', act: () => speakHeld(read) }, { id: 'menu', label: 'Menu', act: () => showPause() }],
    });
  }

  const nameList = a => a.length < 2 ? a.join('') : a.slice(0, -1).join(', ') + ' and ' + a[a.length - 1];
  const nameOf = c => R.PEOPLE[c.who].name;
  function showNightOver() {
    scene.pond(run.crew.map(c => sprite(c.toad)));
    const paras = takeResult().concat(run.crew.length ? 'Safe across the water: ' + nameList(run.crew.map(nameOf)) + '.' : 'Nobody is safe across the water yet.');
    const later = run.missed.filter(m => m.due > run.night);
    if (later.length) paras.push({ text: 'Left behind, and may try again: ' + nameList(later.map(nameOf)) + '.', className: 'note' });
    show({
      title: 'Night ' + run.night + ' is over', paragraphs: paras, say: 'Night ' + run.night + ' is over. ' + paras.map(p => p.text || p).join(' '),
      choices: [{ id: 'next', label: 'Next night', act: () => { R.nextNight(run); saveRun(); startNight(); } }, { id: 'main', label: 'Save and go to main menu', act: () => showMain('continue') }],
    });
  }
  function showCaught() {
    const paras = takeResult().concat('“That is enough for tonight,” says the Henchman, and shuts the gate himself.', run.night === R.NIGHTS ? 'You can try the last night again, with the same plan or a new one.' : 'You can try this night again. The toadz will come in the same order.');
    show({
      title: 'The gate is shut', portrait: 'henchman', paragraphs: paras, say: paras.join(' '),
      choices: [{ id: 'again', label: 'Try this night again', act: retry }, { id: 'main', label: 'Save and go to main menu', act: () => showMain('continue') }],
    });
  }
  function retry() { R.retryNight(run); saveRun(); if (run.phase === 'plan') showPlan(); else showIntro(); }

  // The ending: a story made by who is in the boat. It can be heard again until a new game is started.
  function finish() {
    if (!run.tilly) { showLast(S.TOWER_ENDING, takeResult(), null); return; }
    const crew = run.crew.map(c => c.who), mask = E.maskOf(crew);
    const story = E.tell(crew, { plan: run.plan, named: run.named && run.named !== 'nobody' ? run.named : null, result: takeResult()[0] || '' });
    const add = (k, v) => { best[k] = Array.isArray(best[k]) ? best[k] : []; if (!best[k].includes(v)) best[k].push(v); };
    const lit = R.rating(run).filter(l => l.ok).length;
    if (run.isNew === undefined) run.isNew = !(best.fates || []).includes(story.id);
    add('fates', story.id); add('crews', mask);
    if (!best.ratings || typeof best.ratings !== 'object') best.ratings = {};
    best.ratings[run.level] = Math.max(best.ratings[run.level] || 0, lit);
    store.write('best', best); saveRun();
    tell(story.pages, 0, () => showLast(story.last, [], finish));
  }
  function showLast(sc, before, again) {
    const paras = before.concat(sc.paras), read = sc.title + '. ' + paras.join(' ');
    show({
      title: sc.title, portrait: sc.who, paragraphs: paras, say: read,
      choices: [
        again ? { id: 'next', label: 'Your rating', act: () => showRating(again) } : { id: 'again', label: 'Try the last night again', act: retry },
        { id: 'read', label: 'Read this again', act: () => speakHeld(read) },
        ...(again ? [{ id: 'all', label: 'Whole ending again', act: again }] : []),
        ...(again ? [] : [{ id: 'new', label: 'New game', act: showLevel }, { id: 'main', label: 'Main menu', act: () => showMain() }]),
      ],
    });
  }
  // The rating: five lanterns, how many endings there are still to find, and a hint towards one.
  function showRating(again) {
    const lines = R.rating(run), lit = lines.filter(l => l.ok).length, found = best.fates.length;
    const title = 'Rating: ' + lit + ' of 5 lanterns';
    const paras = [{ text: S.RANKS[lit] + ', on ' + LEVEL_NAMES[run.level] + '.', className: 'spaced' },
      { text: lines.map(l => (l.ok ? '✓ ' : '✗ ') + S.LANTERNS[l.id][l.ok ? 0 : 1]).join('\n'), className: 'lanterns' },
      (run.isNew ? 'That was a new ending! ' : 'You have seen this ending before. ') + 'You have found ' + found + ' of ' + E.FATES.length + '.',
      E.hint(best.fates, best.crews.length)];
    const read = title + '. ' + paras.map(p => p.text || p).join(' ').replace(/✓ /g, 'Lit: ').replace(/✗ /g, 'Not lit: ').replace(/\n/g, '. ').replace(/\.? You have found/, '. You have found');
    show({
      title, portrait: 'colonel', paragraphs: paras, say: read,
      choices: [
        { id: 'new', label: 'New game', act: showLevel },
        { id: 'read', label: 'Read this again', act: () => speakHeld(read) },
        { id: 'all', label: 'Whole ending again', act: again },
        { id: 'main', label: 'Main menu', act: () => { endRun(); showMain(); } },
      ],
    });
  }
  const endRun = () => { if (run && run.tilly) { run = null; saveRun(); } };

  function showPause(keepId = null) {
    show({
      title: 'Paused', paragraphs: ['The game is saved after every toad.'], keepId, say: 'Paused.',
      choices: [
        { id: 'resume', label: 'Resume', act: resume },
        { id: 'how', label: 'How to play', act: () => showHowTo(0, () => showPause('how')) },
        { id: 'settings', label: 'Settings', act: () => showSettings(() => showPause('settings')) },
        { id: 'main', label: 'Main menu', act: () => showMain('continue') },
        { id: 'exit', label: 'Exit game', act: exitGame },
      ],
    });
  }

  // ── Settings ──────────────────────────────────────────────
  let settingsBack = null;
  function showSettings(back = null, keepId = null, say = null) {
    const redraw = !back;
    if (back) settingsBack = back;
    const again = (id, said) => { savePrefs(); showSettings(null, id, said); };
    const voices = speech.voices(), cv = speech.currentVoice();
    const secs = Math.min(5, Math.max(1, Math.round(scan.interval / 1000)));
    const choices = [
      { id: 'auto', label: 'Auto scan: ' + (scan.mode === 'auto' ? 'On, one switch' : 'Off, two switches'), act: () => {
        scan.mode = scan.mode === 'auto' ? 'manual' : 'auto'; hub.tellScan({ autoScan: scan.mode === 'auto' }); scanner.prefsChanged();
        again('auto', scan.mode === 'auto' ? 'Auto scan on. One switch. The highlight moves by itself; Enter chooses.' : 'Auto scan off. Two switches. Space moves the highlight; Enter chooses.');
      } },
      { id: 'speed', label: 'Scan speed: ' + secs + (secs === 1 ? ' second' : ' seconds'), act: () => {
        const next = secs % 5 + 1; scan.interval = next * 1000; hub.tellScan({ scanInterval: scan.interval });
        again('speed', 'Scan speed ' + next + (next === 1 ? ' second' : ' seconds'));
      } },
      { id: 'tts', label: 'Speech: ' + (voice.enabled ? 'On' : 'Off'), act: () => {
        voice.enabled = !voice.enabled; if (!voice.enabled) speech.cancel(); hub.tellVoice({ ttsEnabled: voice.enabled });
        again('tts', voice.enabled ? 'Speech on' : 'Speech off');
      } },
      { id: 'voice', label: 'Voice: ' + (cv ? cv.name.replace(/ - .*/, '') : 'system default'), act: () => {
        if (voices.length < 2) { again('voice', 'No other voices on this device'); return; }
        const i = (Math.max(0, voices.indexOf(cv)) + 1) % voices.length;
        voice.voiceName = voices[i].name; voice.voiceIndex = i; hub.tellVoice({ voiceName: voice.voiceName, voiceIndex: i });
        again('voice', 'Voice: ' + voice.voiceName);
      } },
      { id: 'describe', label: 'Describe every toad: ' + (help.describe ? 'On' : 'Off'), act: () => { help.describe = !help.describe; again('describe', help.describe ? 'Each toad will be described as it arrives.' : 'Toadz are described when you choose Look closely.'); } },
      { id: 'marks', label: 'Mark broken rules: ' + (help.marks === null ? 'On for Gentle' : help.marks ? 'On' : 'Off'), act: () => {
        help.marks = help.marks === null ? true : help.marks ? false : null;
        again('marks', help.marks === null ? 'Look closely marks broken rules on Gentle only.' : help.marks ? 'Look closely marks broken rules on every level.' : 'Broken rules are never marked.');
      } },
      { id: 'contrast', label: 'Contrast: ' + (highContrast() ? 'High' : 'Standard'), act: () => { display.contrast = !highContrast(); saveDisplay(); again('contrast', highContrast() ? 'High contrast on' : 'Standard contrast'); } },
      { id: 'text', label: 'Text size: ' + (largeText() ? 'Large' : 'Standard'), act: () => { display.text = largeText() ? 'standard' : 'large'; saveDisplay(); again('text', largeText() ? 'Large text on' : 'Standard text size'); } },
      { id: 'letters', label: 'Lettering: ' + (pixelLetters() ? 'Pixel' : 'Plain'), act: () => {
        if (largeText() || highContrast()) { again('letters', 'Large text and high contrast always use plain lettering.'); return; }
        display.pixel = !display.pixel; saveDisplay(); again('letters', display.pixel ? 'Pixel lettering' : 'Plain lettering');
      } },
      { id: 'back', label: 'Back', act: () => settingsBack() },
    ];
    const notes = hub.embedded ? [{ text: 'Auto scan, scan speed, speech and voice are shared with the hub.', className: 'note' }] : [];
    show({ title: 'Settings', paragraphs: notes, choices, redraw, keepId, say: say ?? (redraw ? null : 'Settings') });
  }

  // ── How to play ───────────────────────────────────────────
  const HOW = [
    ['The gate', ['Toadz come to the gate one at a time. Look at the toad, then read the king\'s rules.', 'If the toad breaks a rule, turn it away. If not, let it through. Take as long as you like.']],
    ['The boat', ['Some toadz whisper to you, because they need a seat in the boat. Your note says who they are, why they need it, and what they look like.', 'They break the king\'s rules, so letting one through adds 1 to suspicion. There are not enough seats for everyone, so you choose.']],
    ['Your crew', ['Some of the toadz you save have a job, such as a boat builder or a locksmith. They help on later nights, and with the rescue.', 'Others can offer nothing. Everyone you save, and everyone you do not, changes how the story ends.']],
    ['Suspicion', ['A mistake at the gate adds 1. At 5, the gate shuts and you try the night again.', 'Three right calls in a row take 1 away, or two on Gentle. So good work at the gate buys you room to help.']],
    ['The Henchman', ['Some nights he asks about a toad you let through. You get three answers, and he checks every fact in them.', 'Look at the toad and the gate log, and choose the answer that is true. A good answer can lower suspicion. A bad one raises it.']],
    ['Papers and spies', ['From night two, toadz carry papers. If the papers do not match the toad, turn it away. Look closely puts them side by side.', 'Spies whisper too, but they do not fit your note. Letting one in adds 2 to suspicion.']],
    ['Endings and rating', ['Who is in the boat decides the ending, so every different boat tells a different story.', 'You are rated out of five lanterns: free Tilly, waste no seats, make three mistakes or fewer, give the Henchman true answers, and never give the king a name.']],
    ['Not sure?', ['Not sure what counts? Compare types shows real toadz side by side, with what is allowed tonight.', 'Look closely describes the toad in front of you, as often as you like. Neither one costs anything.']],
    ['Your switches', ['One switch: the highlight moves by itself. Press Enter to choose. Space pauses it, if the brake is on.', 'Two switches: Space moves the highlight and Enter chooses.']],
  ];
  function showHowTo(page, back, turned = false) {
    const [title, paras] = HOW[page], next = (page + 1) % HOW.length, read = title + '. ' + paras.join(' ');
    show({
      title: 'How to play: ' + title, paragraphs: paras.concat({ text: 'Page ' + (page + 1) + ' of ' + HOW.length, className: 'note' }), keepId: turned ? 'next' : null, say: read,
      choices: [
        { id: 'next', label: 'Next page: ' + HOW[next][0], act: () => showHowTo(next, back, true) },
        { id: 'read', label: 'Read this page', act: () => speakHeld(read) },
        { id: 'back', label: 'Back', act: back },
      ],
    });
  }

  function exitGame() {
    saveRun(); scanner.stop(); speech.cancel();
    if (hub.embedded) { hub.exit(); return; }
    const said = 'Game closed.' + (run ? ' Your game is saved.' : '') + ' You can close this tab now.';
    show({ title: 'Game closed', paragraphs: [said], say: said, choices: [{ id: 'menu', label: 'Back to main menu', act: () => showMain() }] });
  }

  // ── Input ─────────────────────────────────────────────────
  document.addEventListener('keydown', e => { if (!e.altKey && !e.ctrlKey && !e.metaKey && scanner.keyDown(e.code, e.repeat)) e.preventDefault(); });
  document.addEventListener('keyup', e => { if (scanner.keyUp(e.code)) e.preventDefault(); });
  window.addEventListener('blur', () => scanner.clearKeys());
  document.addEventListener('visibilitychange', () => { if (document.hidden) speech.cancel(); else hub.request(); scanner.visibility(); });
  // Tab users: the scan highlight follows keyboard focus, so Enter chooses the button they're on.
  document.addEventListener('focusin', e => {
    if (!current || !e.target.matches || !e.target.matches('.btn:focus-visible')) return;
    const i = [...$('choices').children].indexOf(e.target);
    if (i >= 0) scanner.focusItem(current.choices[i].id);
  });

  hub.start();
  applyDisplay();
  showMain();
  // The note's colour swatches need the picture: redraw if a night was opened before it arrived.
  sheet.addEventListener('load', () => { if (current && current.night) drawNight(current); });
})();
