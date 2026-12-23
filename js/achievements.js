// Achievements for the Switch Game Hub (switch/docs/game-achievements.md): which ones a player's own
// progress has earned, as messages. The list players see is in hub.config.json. Words and rules only;
// hub.js sends them. The hub ignores repeats, so these can be worked out again at any time.
(function (root, factory) {
  if (typeof module === 'object' && module.exports) module.exports = factory();
  else root.GateAchievements = factory();
})(typeof self !== 'undefined' ? self : this, function () {
  'use strict';
  const unlock = id => ({ type: 'hub-achievement-unlocked', achievementId: id });
  const step = (event, id) => ({ type: 'hub-achievement-progress', eventId: event, occurrenceId: String(id) });

  // best: the player's record of endings, happy endings and best rating on each level.
  function signals(best) {
    const list = k => Array.isArray(best[k]) ? best[k] : [], ratings = best.ratings || {};
    const out = [...list('fates').map(f => step('ending-found', f)), ...list('happy').map(w => step('happy-ending', w))];
    if (Object.values(ratings).some(n => n >= 5)) out.push(unlock('five-lanterns'));
    if (ratings.tricky !== undefined) out.push(unlock('tricky-escape'));
    return out;
  }
  return { signals };
});
