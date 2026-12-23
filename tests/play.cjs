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
    else if (run.phase === 'intro') { const d = R.pendingDeed(run); if (d && p.deed) { assert.ok(R.doDeed(run, d, p.deed(run, d))); continue; } if (p.night) p.night(run); run.phase = 'play'; }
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
module.exports = { R, E, SEEDS, good, play, test, assert };
