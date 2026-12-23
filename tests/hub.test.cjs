'use strict';
const test = require('node:test'), assert = require('node:assert'), fs = require('fs'), path = require('path');
const root = path.join(__dirname, '..'), read = f => JSON.parse(fs.readFileSync(path.join(root, f), 'utf8'));
test('the hub manifest is valid, and matches the game', () => {
  const m = read('hub.config.json');
  assert.equal(m.schemaVersion, 1); assert.equal(m.id, require('../js/store.js').GAME_ID); assert.equal(m.profileSaves, 1);
  assert.equal(typeof m.hubs.switch, 'boolean'); assert.equal(typeof m.hubs.benny, 'boolean');
  assert.ok(m.title.length <= 80 && m.description.length <= 200); assert.ok(read('package.json').version.startsWith(m.version));
  assert.ok(fs.existsSync(path.join(root, m.image)));
});
