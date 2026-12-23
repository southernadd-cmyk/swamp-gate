'use strict';
const test = require('node:test'), assert = require('node:assert/strict'), fs = require('fs'), path = require('path');
const E = require('../js/endings.js'), { signals } = require('../js/achievements.js');
const { achievements } = JSON.parse(fs.readFileSync(path.join(__dirname, '../hub.config.json'), 'utf8'));
const earned = best => { const s = signals(best); return achievements.filter(a => a.progress ? new Set(s.filter(m => m.eventId === a.progress.event).map(m => m.occurrenceId)).size >= a.progress.target : s.some(m => m.achievementId === a.id)).map(a => a.id); };
const fates = E.FATES.map(f => f.id), everyone = E.ORDER.concat('tilly');
test('achievements are earned by the record of endings', () => {
  assert.deepEqual(earned({}), []);
  assert.deepEqual(earned({ fates: fates.slice(0, 1), ratings: { gentle: 4 } }), ['tilly-is-free']);
  assert.deepEqual(earned({ fates: fates.slice(0, 1), ratings: { gentle: 5 } }), ['tilly-is-free', 'five-lanterns']);
  assert.deepEqual(earned({ fates: fates.slice(0, 6), ratings: { tricky: 0 } }), ['tilly-is-free', 'tricky-escape', 'another-boat']);
  assert.deepEqual(earned({ happy: everyone }), ['happy-ever-after']);
  assert.deepEqual(earned({ fates, happy: everyone, ratings: { tricky: 5 } }), achievements.map(a => a.id));
});
test('the targets match how many there are', () => {
  const target = id => achievements.find(a => a.id === id).progress.target;
  assert.equal(new Set(fates).size, target('every-ending')); assert.equal(everyone.length, target('happy-ever-after'));
});
