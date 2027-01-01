const test = require('node:test');
const assert = require('node:assert/strict');
const R = require('../js/rules.js');

test('night review records the exact feedback and suspicion from resolved gate calls', () => {
  for (const level of R.LEVELS) {
    for (let seed = 0; seed < 40; seed++) {
      const run = R.newRun(level, seed);
      run.phase = 'play';
      const expected = [];
      while (run.phase === 'play') {
        const e = R.tonight(run);
        const letIn = !R.brokenBy(e, R.decreesOf(run)).length || e.role === 'friend';
        const before = run.suspicion, number = run.index + 1;
        const result = R.decide(run, letIn);
        expected.push({
          number,
          decision: letIn ? 'You chose to let them through.' : 'You chose to turn them away.',
          feedback: result.text,
          suspicion: 'Suspicion: ' + before + ' to ' + run.suspicion + ' of ' + R.MAX_SUSPICION + '.',
        });
        if (run.phase === 'play') assert.deepEqual(R.gateReview(run), []);
      }
      const restored = JSON.parse(JSON.stringify(run));
      assert(R.validRun(restored));
      assert.equal(run.phase, 'night-over');
      const saved = JSON.stringify(restored);
      assert.deepEqual(R.gateReview(restored), expected);
      assert.equal(JSON.stringify(restored), saved);
      R.nextNight(restored);
      assert.equal(restored.log.length, 0);
      assert.deepEqual(R.gateReview(restored), []);
    }
  }
});

test('caught review only includes completed encounters, and retry clears it', () => {
  const run = R.newRun('standard', 123);
  run.phase = 'play';
  run.suspicion = R.MAX_SUSPICION - 1;
  const entry = R.tonight(run);
  assert.notEqual(entry.role, 'friend');
  const wrong = !!R.brokenBy(entry, R.decreesOf(run)).length;
  const result = R.decide(run, wrong);
  assert.equal(run.phase, 'caught');
  assert.equal(run.index, 1);
  assert.equal(R.gateReview(run).length, 1);
  assert.equal(R.gateReview(run)[0].feedback, result.text);
  R.retryNight(run);
  assert.equal(run.log.length, 0);
  assert.deepEqual(R.gateReview(run), []);
});

test('older saves report only passage without invented decisions or feedback', () => {
  const run = R.newRun('standard', 1);
  run.phase = 'night-over';
  run.index = 2;
  run.log = [{ i: 0, letIn: true }, { i: 1, letIn: false }];
  const restored = JSON.parse(JSON.stringify(run));
  assert(R.validRun(restored));
  assert.deepEqual(R.gateReview(restored), [
    { number: 1, decision: 'This toad passed the gate.', feedback: 'Earlier save: feedback was not recorded.', suspicion: null },
    { number: 2, decision: 'This toad did not pass the gate.', feedback: 'Earlier save: feedback was not recorded.', suspicion: null },
  ]);
});
