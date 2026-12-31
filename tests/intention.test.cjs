'use strict';
const {R,test,assert}=require('./play.cjs');
const S=require('../js/story.js');

test('rescue intention is a saved bookmark and does not change seeded rules or retry',()=>{
 const ordinary=R.newRun('standard',42), chosen=R.newRun('standard',42,'pip');
 const clone=structuredClone(chosen);delete clone.intention;
 assert.deepEqual(clone,ordinary);
 assert.ok(R.validRun(ordinary));assert.ok(R.validRun(JSON.parse(JSON.stringify(chosen))));
 assert.equal(R.intentionWaiting(chosen),'pip');
 assert.equal(R.intentionWaiting(ordinary),null);
 assert.equal(R.newRun('standard',42,'unknown').intention,undefined);
 R.retryNight(chosen);assert.equal(chosen.intention,'pip');
 assert.equal(R.intentionWaiting(chosen),'pip');
});

test('whisper reminder is identical for spies and friends, not a hidden identity check',()=>{
 let run, target, spy;
 for(let seed=0;seed<100;seed++){
  const r=R.newRun('tricky',seed,'pickle');
  while(r.night<5)R.nextNight(r);
  const i=r.queue.findIndex(f=>f.who==='pickle'),j=r.queue.findIndex(f=>f.role==='spy');
  if(j>=0&&j<i){run=r;target=i;spy=j;break;}
 }
 assert.ok(run,'fixture has a spy before the intended toad');
 run.phase='play';run.index=spy;
 assert.equal(R.intentionCue(run),'Intention: Pickle.');
 run.index=target;assert.equal(R.intentionCue(run),'Intention: Pickle.');
 const snapshot=structuredClone(run);R.intentionWaiting(run);R.intentionCue(run);assert.deepEqual(run,snapshot);
 run.index=target+1;assert.equal(R.intentionWaiting(run),null);assert.equal(R.intentionCue(run),'');
});

test('crocodiles and the disguised boat explain the river before the first choice',()=>{
 const r=R.newRun('standard',42);
 const intro=S.scenes(r,R).flatMap(s=>s.paras).join(' ');
 assert.match(intro,/crocodiles patrol the water/);
 assert.match(intro,/not faster than a crocodile/);
 assert.match(intro,/disguised as a log/);
 R.nextNight(r);
 assert.match(S.scenes(r,R).flatMap(s=>s.paras).join(' '),/crocodiles will see a floating log/);
 assert.match(S.DEEDS.nettle.no.later.join(' '),/back on duty/);
 assert.doesNotMatch(S.DEEDS.nettle.no.later.join(' '),/back in the queue/);
});
