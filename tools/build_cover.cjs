// Makes cover.webp, the picture the hub shows: the game's own title scene and lettering.
// Usage: node tools/build_cover.cjs <folder with node_modules/playwright>
'use strict';
const fs = require('fs'), path = require('path'), { spawn } = require('child_process'), { createRequire } = require('module');
const { chromium } = createRequire(path.resolve(process.argv[2] || path.join(__dirname, '../../switch'), 'x.js'))('playwright');
(async () => {
  const server = spawn(process.execPath, [path.join(__dirname, 'serve.cjs'), 8153], { stdio: ['ignore', 'pipe', 'inherit'] });
  await new Promise(r => server.stdout.once('data', r));
  const browser = await chromium.launch(), page = await (await browser.newContext({ viewport: { width: 1280, height: 720 }, reducedMotion: 'reduce' })).newPage();
  await page.goto('http://localhost:8153/'); await page.evaluate(() => document.fonts.ready); await page.waitForTimeout(500);
  const url = await page.evaluate(async () => {
    await document.fonts.load('140px Toadstool');
    const c = document.createElement('canvas'); c.width = 1280; c.height = 720;
    const g = c.getContext('2d'), k = 12; g.imageSmoothingEnabled = false;
    g.drawImage(document.getElementById('canvas'), -64, -9 * k, 112 * k, 70 * k);
    g.font = '104px Toadstool'; g.textAlign = 'center'; g.textBaseline = 'top';
    const text = 'The Swamp Gate', x = 760, y = 34;
    g.fillStyle = '#0a1518'; for (let dx = -12; dx <= 12; dx += 6) for (let dy = -12; dy <= 18; dy += 6) g.fillText(text, x + dx, y + dy);
    g.fillStyle = '#ffd23f'; g.fillText(text, x, y);
    return c.toDataURL('image/webp', .9);
  });
  fs.writeFileSync(path.join(__dirname, '../cover.webp'), Buffer.from(url.split(',')[1], 'base64'));
  await browser.close(); server.kill();
})();
