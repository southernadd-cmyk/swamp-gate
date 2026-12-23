// The picture: a moonlit gate drawn on a 112 x 70 pixel canvas, shown at a whole-number scale so the
// toadz (36 x 36) and the swamp share the same pixels. While a toad is being judged the view moves in close,
// so it is as large as the space allows. Decorative: everything here is also in words.
(function (root) {
  'use strict';
  const W = 112, H = 70, PW = 168, PH = 105, S = 36, COLS = 20, FLOOR = 60, FEET = 29;
  // The close view: the smallest piece of the picture that holds the toad, the gate and some goods.
  const CLOSE_W = 72, CLOSE_H = 41, CLOSE_HOME = 34, GOODS_X = 71, GOODS_END = 85;
  const C = { sky: '#10262c', sky2: '#17353a', far: '#1d4341', moon: '#e8e2b4', moon2: '#d3cc98', water: '#1b4a4c', glint: '#3c7a72',
    stone: '#4b5a58', stone2: '#394745', edge: '#0a1518', wood: '#6d4f35', wood2: '#513823', bar: '#1a2526', lamp: '#ffc95c', banner: '#7b3f86', crown: '#ffd23f', reed: '#0c1c1e', free: '#2f6d4f', lily: '#4f9a53', lily2: '#38773f' };

  // Small goods from assets/props.png: [x, width, height]. CC BY-SA 3.0, see CREDITS.md.
  const ITEM = { cabbages: [0, 14, 17], potatoes: [14, 14, 16], tomatoes: [28, 14, 17], sack: [42, 14, 12], logs: [56, 12, 14], grain: [68, 14, 11], corn: [82, 14, 11], vase: [96, 11, 16], plant: [107, 11, 16], roses: [118, 12, 16], log: [130, 7, 10] };
  // A little group of them on the dock each night: [item, x, height above the dock], back to front.
  const GOODS = [
    [['sack', 92, 8], ['sack', 85, 0], ['sack', 98, 0]], [['plant', 101, 1], ['cabbages', 87, 0], ['log', 99, 0]], [['vase', 100, 1], ['logs', 87, 0], ['log', 98, 0]],
    [['sack', 98, 5], ['grain', 86, 0], ['corn', 98, 0]], [['roses', 101, 1], ['tomatoes', 87, 0], ['log', 99, 0]], [['logs', 92, 8], ['logs', 86, 0], ['logs', 98, 0]], [['potatoes', 98, 1], ['vase', 88, 0], ['corn', 96, 0]],
  ];
  function create(canvas, sheet, reduced, props) {
    const g = canvas.getContext('2d');
    let state = { mode: 'title', toadz: [] }, mover = null, arrive = 0, raf = 0, last = 0, night = 1, view = [0, 0];
    function size(w, h) { view = [0, 0]; if (canvas.width !== w || canvas.height !== h) { canvas.width = w; canvas.height = h; g.imageSmoothingEnabled = false; fit(); } }
    const px = (c, x, y, w = 1, h = 1) => { g.fillStyle = c; g.fillRect(Math.round(x), Math.round(y), w, h); };
    const disc = (c, cx, cy, r) => { for (let y = -r; y <= r; y++) { const w = Math.floor(Math.sqrt(r * r - y * y)); px(c, cx - w, cy + y, w * 2 + 1, 1); } };
    function toad(sprite, x, feet, flip) {
      x = Math.round(x); const y = Math.round(feet) - FEET;
      g.save(); if (flip) { g.translate(x * 2 + S, 0); g.scale(-1, 1); }
      g.drawImage(sheet, sprite % COLS * S, Math.floor(sprite / COLS) * S, S, S, x, y, S, S); g.restore();
    }
    function sky(t) {
      px(C.sky, 0, 0, W, H); px(C.sky2, 0, 24, W, 18);
      for (const [x, y] of [[34, 5], [47, 11], [98, 6], [106, 17], [29, 20], [92, 27], [40, 30]]) px('#7fa39b', x, y);
    }
    function swamp(t, floor) {
      for (let x = 0; x < W; x++) px(C.far, x, 41 - Math.round(3 * Math.sin(x / 7) + 2 * Math.sin(x / 3.1)), 1, 16);
      px(C.water, 0, 50, W, 20);
      for (let i = 0; i < 12; i++) px(C.glint, (i * 29 + Math.floor(t / 900) * (i % 2 ? 1 : -1) + 200) % W, 52 + i * 5 % 17, 3 + i % 4);
    }
    function reeds(x, n) { for (let i = 0; i < n; i++) { const h = 14 + i * 7 % 11; px(C.reed, x + i * 3, H - h, 1, h); px(C.reed, x + i * 3 - (i % 2), H - h - 4, 2, 5); } }
    function fireflies(t) {
      for (let i = 0; i < 6; i++) { const a = .35 + .3 * Math.sin(t / 1400 + i * 2); g.globalAlpha = a; px('#d9f27a', 38 + i * 13 + 3 * Math.sin(t / 2100 + i), 20 + i * 11 % 25 + 2 * Math.cos(t / 1700 + i)); }
      g.globalAlpha = 1;
    }
    function gate(open) {
      px(C.edge, 0, 4, 29, 60); px(C.stone, 0, 5, 28, 58);
      for (let y = 5, r = 0; y < 62; y += 5, r++) { px(C.stone2, 0, y + 4, 28, 1); for (let x = r % 2 ? 4 : 9; x < 28; x += 10) px(C.stone2, x, y, 1, 4); }
      for (let x = 0; x < 29; x += 8) { px(C.edge, x - 1, 0, 6, 6); px(C.stone, x, 1, 4, 5); }
      // The arch, with the free swamp beyond it.
      px(C.edge, 3, 29, 22, 32); px(C.edge, 6, 26, 16, 4); px(C.free, 5, 31, 18, 30); px(C.free, 8, 28, 12, 4); px(C.lily, 5, 52, 18, 9); px(C.lamp, 16, 36, 2, 2);
      const lift = Math.round(open * 24);
      for (let x = 6; x < 23; x += 4) px(C.bar, x, 28, 2, Math.max(2, 33 - lift));
      for (let y = 33; y < 61 - lift; y += 7) px(C.bar, 5, y, 18, 2);
      // The king's banner and a lamp.
      px(C.banner, 8, 9, 12, 13); px(C.banner, 8, 22, 4, 3); px(C.banner, 16, 22, 4, 3);
      px(C.crown, 10, 16, 8, 2); px(C.crown, 10, 13, 1, 3); px(C.crown, 13, 12, 2, 4); px(C.crown, 17, 13, 1, 3);
      px(C.edge, 27, 26, 5, 1); px(C.edge, 30, 27, 4, 6); px(C.lamp, 31, 28, 2, 4);
    }
    function dock() {
      px(C.edge, 24, FLOOR, 88, 1); px(C.wood, 24, FLOOR + 1, 88, 4); px(C.wood2, 24, FLOOR + 4, 88, 2);
      for (let x = 32; x < W; x += 11) px(C.wood2, x, FLOOR + 1, 1, 4);
      for (let x = 36; x < W; x += 28) px(C.wood2, x, FLOOR + 6, 3, 8);
    }
    // A moon of radius r behind the toad, so its outline stays clear.
    function moon(cx, cy, r) {
      disc(C.moon2, cx + 1, cy + 1, r); disc(C.moon, cx, cy, r);
      px(C.moon2, cx - 15, cy - 14, 5, 3); px(C.moon2, cx + 14, cy + 9, 4, 3); px(C.moon2, cx + 8, cy - 18, 3, 2);
    }
    function draw(t) {
      if (state.mode === 'pond') {
        // A wider view, so ten toadz fit in three rows.
        px(C.sky, 0, 0, PW, PH); px(C.sky2, 0, 14, PW, 14);
        for (const [x, y] of [[12, 5], [51, 9], [88, 4], [116, 12], [30, 14]]) px('#7fa39b', x, y);
        disc(C.moon2, 151, 13, 9); disc(C.moon, 150, 12, 9);
        for (let x = 0; x < PW; x++) px(C.far, x, 25 - Math.round(3 * Math.sin(x / 9) + 2 * Math.sin(x / 4)), 1, 14);
        px(C.water, 0, 30, PW, PH - 30);
        for (let i = 0; i < 18; i++) px(C.glint, (i * 47 + 9) % PW, 34 + i * 11 % 68, 4 + i % 4);
        const spots = [[4, 41], [45, 41], [86, 41], [127, 41], [24, 71], [66, 71], [108, 71], [4, 101], [45, 101], [86, 101], [127, 101]];
        state.toadz.slice(0, spots.length).forEach((sp, i) => {
          const [x, y] = spots[i], bob = reduced() ? 0 : -Math.round(Math.max(0, Math.sin(t / 700 + i * 1.7) * 4 - 3));
          px(C.lily2, x + 2, y, 32, 3); px(C.lily, x + 4, y - 1, 28, 3); toad(sp, x, y + bob, i % 2);
        });
        fireflies(t); return;
      }
      const close = state.close, HOME = close ? CLOSE_HOME : 49, right = view[0] + canvas.width;
      g.save(); g.translate(-view[0], -view[1]);
      sky(t); swamp(t);
      g.save(); g.beginPath(); g.rect(29, 8, 81, 52); g.clip(); if (close) moon(CLOSE_HOME + 18, 45, 21); else moon(67, 36, 26); g.restore();
      dock(); reeds(100, 4);
      // Beyond the toad's edge, so goods never sit behind a hat or a fly.
      if (state.mode === 'gate' && props.naturalWidth) {
        const group = GOODS[(night - 1) % GOODS.length], shift = close ? Math.min(...group.map(i => i[1])) - GOODS_X : 0;
        for (const [name, gx, up] of group) { const [sx, w, h] = ITEM[name], x = gx - shift; if (x + w <= right) g.drawImage(props, sx, 0, w, h, x, FLOOR + 1 - h - up, w, h); }
      }
      let open = 0;
      if (mover) {
        const p = Math.min(1, (t - mover.at) / mover.ms), hop = -Math.abs(Math.sin(p * Math.PI * 3)) * 7;
        if (mover.letIn) {
          open = p < .25 ? p * 4 : p > .85 ? (1 - p) / .15 : 1; gate(open);
          g.save(); g.beginPath(); g.rect(5, 0, W, H); g.clip(); toad(mover.sprite, HOME - p * 62, FLOOR + hop, false); g.restore();
        } else { gate(0); toad(mover.sprite, HOME + p * 66, FLOOR + hop, true); }
        if (p >= 1) { mover = null; arrive = t; }
      } else gate(0);
      if (state.mode === 'title') { toad(state.toadz[0], 32, FLOOR); toad(state.toadz[1], 57, FLOOR); toad(state.toadz[2], 82, FLOOR); }
      else if (state.sprite !== null && !mover) {
        const p = reduced() ? 1 : Math.min(1, (t - arrive) / 420);
        toad(state.sprite, HOME + (1 - p) * 60, FLOOR - Math.abs(Math.sin(p * Math.PI * 2)) * 7 * (p < 1), false);
      }
      fireflies(t);
      g.restore();
    }
    function loop(t) { raf = 0; if (t - last > 32) { last = t; draw(t); } if (!reduced() && !document.hidden) raf = requestAnimationFrame(loop); }
    function refresh() { if (!sheet.complete || !sheet.naturalWidth) return; if (reduced()) { mover = null; arrive = -1e9; } draw(performance.now()); if (!raf && !reduced() && !document.hidden) raf = requestAnimationFrame(loop); }
    sheet.addEventListener('load', refresh); props.addEventListener('load', refresh);
    document.addEventListener('visibilitychange', refresh);
    function fit() {
      const box = canvas.parentElement.getBoundingClientRect(), d = window.devicePixelRatio || 1;
      if (!box.width) return;   // hidden behind a comparison page: keep the last size
      if (state.close) { fitClose(box.width - 8, box.height - 6, d); return; }   // less the frame
      const w = canvas.width, h = canvas.height, k = Math.max(1, Math.floor(Math.min(box.width / w, box.height > 40 ? box.height / h : 1e9) * d));
      canvas.style.width = w * k / d + 'px'; canvas.style.height = h * k / d + 'px';
    }
    // The largest whole-number scale at which the close view fits. Any space left over shows more of the
    // scene, so the picture always reaches down to the papers.
    function fitClose(bw, bh, d) {
      const k = Math.max(1, Math.floor(Math.min(bw / CLOSE_W, bh / CLOSE_H) * d));
      const w = Math.max(CLOSE_W, Math.min(W, Math.floor(bw * d / k))), h = Math.max(CLOSE_H, Math.min(H, Math.floor(bh * d / k)));
      const bottom = Math.min(H, H - 3 + Math.max(0, h - 44));
      view = [Math.max(0, GOODS_END - w), bottom - h];
      canvas.style.width = w * k / d + 'px'; canvas.style.height = h * k / d + 'px';
      if (canvas.width === w && canvas.height === h) return;
      canvas.width = w; canvas.height = h; g.imageSmoothingEnabled = false;
      if (sheet.complete && sheet.naturalWidth) draw(performance.now());   // a new size clears the canvas
    }
    size(W, H);
    new ResizeObserver(fit).observe(canvas.parentElement);
    return {
      fit, refresh,
      night(n) { night = n; },
      title(sprites) { state = { mode: 'title', toadz: sprites, sprite: null }; size(W, H); mover = null; refresh(); },
      pond(sprites) { state = { mode: 'pond', toadz: sprites, sprite: null }; size(PW, PH); mover = null; refresh(); },
      empty() { state = { mode: 'gate', sprite: null }; size(W, H); refresh(); },
      // The toad at the window. leaving: {sprite, letIn} for the one that has just been dealt with.
      // close: move in, for judging it.
      show(sprite, leaving, close = false) {
        const same = state.mode === 'gate' && state.sprite === sprite && !leaving;
        state = { mode: 'gate', sprite, close };
        if (close) fit(); else size(W, H);
        if (!same) { arrive = performance.now(); mover = leaving && !reduced() ? { ...leaving, at: performance.now(), ms: 700 } : null; }
        refresh();
      },
    };
  }
  root.GateScene = { create };
})(self);
