// The Swamp Gate's endings. Who is in the boat decides the story: how the escape goes, who does what
// together on the far shore, who was missed, and what becomes of the swamp.
// tell(crew, {plan, named}) always gives the same story for the same crew. Words only, no rules.
(function (root, factory) {
  if (typeof module === 'object' && module.exports) module.exports = factory();
  else root.GateEndings = factory();
})(typeof self !== 'undefined' ? self : this, function () {
  'use strict';
  const ORDER = ['pip', 'fennel', 'bramble', 'moss', 'reed', 'dot', 'biscuit', 'marsh', 'tansy', 'pickle', 'sprout'];
  const NAME = Object.fromEntries(ORDER.map(w => [w, w[0].toUpperCase() + w.slice(1)]));

  const TOWER = {
    lock: { by: ['reed'], text: 'Reed\'s smallest key turned without a sound. The tower door swung open, and Reed oiled the hinge on the way out, to be polite.' },
    letter: { by: ['marsh'], text: 'Marsh\'s letter said “Let her out. Signed, me.” The guard thought it sounded just like the king, and asked to keep it.' },
    song: { by: ['fennel'], text: 'Fennel sang in the square until every guard had come down to listen. Nobody was left to watch the tower door.' },
    crowd: { by: [], text: 'The toadz who had nothing to offer filled the square, and all of them said they were Tilly. The guards gave up at the ninth one.' },
    run: { by: [], text: 'Tilly climbed down the tower with one dagger and no plan at all. She says she did have a plan. It was “down”.' },
  };
  // Three troubles on the way out. Someone in the boat deals with each (yes). If nobody can, someone is missed (no).
  const TROUBLES = [
    { // guards on the stairs
      fennel: { yes: 'Two guards were on the stairs. Fennel hummed the first line of their favourite song, and they had to stop and finish it.', no: 'Two guards were on the stairs. A song might have stopped them, but Fennel was not there to sing it. Tilly went out of a window instead.' },
      pickle: { yes: 'Two guards were on the stairs. Pickle had put extra chilli in their soup, and they had other things to think about.', no: 'Two guards were on the stairs, wide awake. Nobody had seen to their soup, because Pickle was still in the palace kitchen. Tilly lost a shoe getting past.' },
      biscuit: { yes: 'Two guards were on the stairs. Biscuit, who is very small, walked between their legs and tied their laces together.', no: 'Two guards were on the stairs. Somebody very small could have slipped by, but Biscuit was not there. Tilly had to push, and it was loud.' },
      marsh: { yes: 'Two guards were on the stairs. Marsh showed them a very official note that said they were on holiday.', no: 'Two guards were on the stairs, asking for a pass. Marsh could have made one in a minute. Tilly threw her hat at them and ran.' },
    },
    { // the water
      bramble: { yes: 'Halfway over, a rock tore the boat open. Bramble had it mended before anyone\'s feet were wet.', no: 'Halfway over, a rock tore the boat open. Bramble could have mended it. You all had to bail with your hands until morning.' },
      moss: { yes: 'The fog came down, and nobody could see the bank. Moss had crossed here as a tadpole, and pointed the way with a stick.', no: 'The fog came down, and nobody could see the bank. Moss had known these waters for eighty years. You went in circles until dawn.' },
      pip: { yes: 'The channel was blocked with the king\'s old boots. Pip dived in and cleared them, one at a time, and enjoyed it very much.', no: 'The channel was blocked with the king\'s old boots. Pip knew every pool and side stream. You had to carry the boat through the mud.' },
    },
    { // the chase
      dot: { yes: 'Dot saw the king\'s boats first, and knew which one had the good rowers in it. You were gone before they turned round.', no: 'Nobody saw the king\'s boats until they were very close. Dot would have. One of the oars broke before you got away.' },
      sprout: { yes: 'When the king\'s boats came, Sprout knew a gap in the reeds, and exactly how quiet everyone had to be.', no: 'When the king\'s boats came, there was nowhere to hide. Sprout knew all the good places. You lay flat in the cold water and hoped.' },
      tansy: { yes: 'The king\'s boats came alongside. Tansy held up the basket and shouted “Eggs!” Even the Henchman stopped rowing.', no: 'The king\'s boats came alongside, and there was nobody like Tansy to shout at them. The Adventurer turned back to lead them away. It was a long wait before that blue cap came home.' },
      reed: { yes: 'The king had put a chain across the river. Reed leaned out, did something to the padlock, and it sank.', no: 'The king had put a chain across the river, with a padlock on it. Reed would have laughed at it. It took Tilly an hour, and her last dagger.' },
    },
  ];

  // What two toadz do together on the far shore. One for every pair.
  const PAIRS = {
    'pip fennel': 'Pip found a pond with an echo. Fennel sings one half of a song there every night, and the pond sings the other.',
    'pip bramble': 'Bramble built Pip a boat for a pond that is four steps wide. Pip has crossed it eleven hundred times.',
    'pip moss': 'Pip digs and Moss tells Pip where. The new pond is exactly the shape of the one Moss was born in.',
    'pip reed': 'Reed put a lock on Pip\'s new pond, so nobody could drain it. Then Reed gave everybody a key.',
    'pip dot': 'Dot keeps watch over Pip\'s pond at night. Pip sleeps the whole way through, for the first time in a year.',
    'pip biscuit': 'Pip taught Biscuit to swim. The first thing Biscuit ever said out loud was “Again!”',
    'pip marsh': 'Marsh drew up papers to say the pond is Pip\'s for ever. They are real papers. Marsh was very nervous.',
    'pip tansy': 'Tansy needed quiet water, and Pip had some. Two hundred eggs hatched in it on the same morning. It is not quiet now.',
    'pip pickle': 'Pip grows the watercress, and Pickle makes the soup. They argue about salt, and neither would change a thing.',
    'pip sprout': 'Pip and Sprout keep a spare pond ready. There is a towel, a lamp, and a sign that says “You can stop here.”',
    'fennel bramble': 'Fennel sings while Bramble hammers. All of Bramble\'s boats now have a slight rhythm to them.',
    'fennel moss': 'Moss remembers the old songs, from before the king. Fennel is writing every one of them down.',
    'fennel reed': 'Reed made a music box that plays Fennel\'s song. It has no lock on it. Reed says that was the hardest part.',
    'fennel dot': 'Dot spots boats in the dark, and Fennel sings them in to land. Nobody has hit the rocks since.',
    'fennel biscuit': 'Biscuit will not talk about what happened. Biscuit hums, though, and Fennel hums the other part.',
    'fennel marsh': 'Marsh painted Fennel singing. You can almost hear it. Marsh signed it with a real name, twice, to be sure.',
    'fennel tansy': 'Fennel sings to Tansy\'s eggs each evening. When they hatched, all two hundred of them were in tune.',
    'fennel pickle': 'Fennel sings at Pickle\'s table on Fridays. The queue goes twice round the pond, and it is partly for the soup.',
    'fennel sprout': 'Sprout went quiet for months, to keep others safe. Fennel is teaching Sprout to be very, very loud.',
    'bramble moss': 'Bramble built Moss a chair with a boat underneath. Moss sits down in the morning, and sees where the day goes.',
    'bramble reed': 'Bramble and Reed are building a ferry. Bramble does the wood, Reed does the metal, and nobody does the paperwork.',
    'bramble dot': 'Bramble put a tall mast on the biggest boat, and Dot lives at the top of it. Meals go up on a rope.',
    'bramble biscuit': 'Biscuit can crawl into places in a boat that Bramble cannot reach. Bramble says Biscuit is now the boss.',
    'bramble marsh': 'Marsh paints the names on Bramble\'s boats. One of them is called “The Gate”. They did not tell you. You had to find it.',
    'bramble tansy': 'Bramble built two hundred very small boats for Tansy\'s little ones. It took all winter. They were sunk by lunchtime.',
    'bramble pickle': 'Pickle\'s kitchen floats, thanks to Bramble. When someone is hungry and too far away, the kitchen goes to them.',
    'bramble sprout': 'Bramble builds every boat with a secret space for hiding in. Sprout tests them. There are biscuits in there now.',
    'moss reed': 'Moss locked the door at night, out of habit. Reed sat outside until Moss was ready to try leaving it open.',
    'moss dot': 'Dot\'s eyes are sharp and Moss\'s are not. Dot describes the sunset every evening, and Moss says how it used to look.',
    'moss biscuit': 'Moss had no family left, and Biscuit had nobody. They have breakfast together now. Nobody ever said it out loud.',
    'moss marsh': 'Marsh needed to know what the swamp looked like before the king. Moss told it, and Marsh painted it on a wall.',
    'moss tansy': 'Moss tells stories to all two hundred of Tansy\'s little ones. They sit still for it. Tansy cries with relief.',
    'moss pickle': 'Pickle cooked Moss a birthday dinner with nine courses. Moss had gone hungry for days, and ate all nine.',
    'moss sprout': 'Moss had said to take someone younger. Sprout had said the same. They still tell each other off about it.',
    'reed dot': 'Dot remembers every face, and Reed remembers every lock. Together, they are working out who is still shut in.',
    'reed biscuit': 'Reed gave Biscuit a box with a tiny lock. Biscuit keeps something in it. Reed has never once asked, or looked.',
    'reed marsh': 'Reed and Marsh opened a shop. Doors on the left, letters on the right. The sign says “Honest Work”, in excellent writing.',
    'reed tansy': 'Tansy\'s little ones can now open any door in the village. Reed says this was not on purpose.',
    'reed pickle': 'Pickle\'s larder is never locked. Reed took the lock off as a present. It is the best present Pickle ever had.',
    'reed sprout': 'Sprout spent months behind bolted doors. Reed came round and took off every bolt, and they had tea in the draught.',
    'dot biscuit': 'Dot saw at once that Biscuit was not all right. Dot did not say so. Dot just sat a little closer every day.',
    'dot marsh': 'Dot describes the lost, and Marsh draws them. Four families have found each other from the pictures so far.',
    'dot tansy': 'Tansy has two hundred little ones, and Dot can tell every one apart. They take it in turns to do bath time.',
    'dot pickle': 'Dot tastes nothing but sees everything. Pickle has stopped trying to hide the turnip.',
    'dot sprout': 'Dot watches the river and Sprout keeps the beds made. When someone gets across, there is already a lamp lit.',
    'biscuit marsh': 'Biscuit could not say what happened, so Marsh handed over a brush. The pictures are dark at first. The newest has a sun in it.',
    'biscuit tansy': 'Biscuit is the oldest of two hundred and one now. Tansy counted Biscuit in without a word about it.',
    'biscuit pickle': 'Pickle leaves a small plate by the back door every night. Biscuit has started coming in to eat it at the table.',
    'biscuit sprout': 'Sprout had one more bed made up, and did not know why. Then Biscuit got out of the boat.',
    'marsh tansy': 'Marsh is writing out two hundred birth papers, all of them true. Tansy keeps changing the names.',
    'marsh pickle': 'Marsh writes Pickle\'s menus. They are so well done that people have tried to frame them. One tried to eat one.',
    'marsh sprout': 'Marsh made the false names that Sprout\'s guests used. Together, they are giving everyone their real names back.',
    'tansy pickle': 'Pickle feeds Tansy\'s two hundred. Breakfast ends just as lunch begins, and Pickle has never been happier.',
    'tansy sprout': 'Sprout knows how to keep a full house quiet. Tansy says that is lovely, and hands over forty of the little ones.',
    'pickle sprout': 'Sprout has the beds and Pickle has the pot. Nobody who comes over that water goes cold or hungry.',
  };
  const SINGLE = {
    pip: 'Pip found a new pond, and named it after you.', fennel: 'Fennel wrote a song about a gate. You are in the third verse.',
    bramble: 'Bramble is building a boat with forty seats, just in case.', moss: 'Moss had a birthday, with cake. There was no room for all the candles.',
    reed: 'Reed has a shop, and leaves the door unlocked.', dot: 'Dot watches the stars now. It is a nicer thing to look out for.',
    biscuit: 'Biscuit slept for three days. Then Biscuit started to talk, and has not stopped.', marsh: 'Marsh paints pictures now, and signs them with the right name.',
    tansy: 'Tansy\'s eggs hatched. All two hundred are learning to swim.', pickle: 'Pickle opened a soup kitchen. The soup is much better without the king\'s boots in it.',
    sprout: 'Sprout\'s new house has no locks, and a great many spare beds.',
  };
  // The night of the escape, for those who were not in the boat.
  const BEHIND = {
    pip: 'Pip watched from the bed of a dry pond, and waved with both hands.', fennel: 'Somebody was singing behind the wall as you rowed. It was Fennel. It got quieter and quieter.',
    bramble: 'Bramble heard the oars, and knew from the sound that one was loose. There was nobody to tell.', moss: 'Moss had given the last blanket away, and stood at the wall without one to see you go.',
    reed: 'Reed could open any lock in the swamp. The gate has no lock. It only had you.', dot: 'Dot saw you leave. Dot sees everything. Dot told the guards the river was empty.',
    biscuit: 'There was a very small shape by the gate, all on its own. It was still there when you could not see the gate any more.', marsh: 'Marsh had papers ready with a new name on them. They are still in a drawer.',
    tansy: 'Tansy\'s eggs hatched that night, on the wrong side of the wall.', pickle: 'Pickle was in the king\'s kitchen, washing a bucket, and listening for a shout that did not come.',
    sprout: 'Sprout had one more night to hide, and nowhere left to do it.',
  };
  // What becomes of the swamp. by: who makes it happen. Pairs are used if there are any, or one toad alone.
  const FATES = [
    { id: 'signed', by: ['marsh', 'pickle'], who: 'king', title: 'The king signs his soup', paras: ['Marsh wrote a letter that said “I quit”. Pickle sent it back over the water, tucked under a bowl of soup.', 'King Gremplin signs anything that comes with soup. By the time he had finished the bowl, he was not the king.'] },
    { id: 'oldsong', by: ['fennel', 'moss'], who: 'colonel', title: 'The old song', paras: ['Moss taught Fennel a song that was older than the king. Fennel sang it over the water, and somebody on the other side joined in.', 'By midnight it was the whole swamp. The Colonel walked home through the middle of it, and nobody stopped him.'] },
    { id: 'crown', by: ['bramble', 'reed'], who: 'king', title: 'The missing crown', paras: ['Bramble built a boat that made no noise. Reed opened eleven locks. In the morning, the king had no crown.', 'He told everyone he was still the king. They looked at his bare head, and they were not sure. They have been less sure every day since.'] },
    { id: 'lamps', by: ['dot', 'sprout'], who: 'adventurer', title: 'The lamp road', paras: ['Dot knew which guards looked away. Sprout knew which doors would open. They put a lamp in every safe window, all the way to the water.', 'Three or four toadz come along the lamp road each night. The king cannot work out where everybody is going.'] },
    { id: 'tide', by: ['pip', 'tansy'], who: 'king', title: 'Two hundred tadpoles', paras: ['Pip showed Tansy\'s two hundred how the old streams ran. They swam back under the wall and pulled out every plug in the palace.', 'The water came home to Pip\'s old pond. The king was last seen going past it on a table.'] },
    { id: 'small', by: ['fennel', 'biscuit'], who: 'tilly', title: 'A small voice', paras: ['Fennel was about to sing to the whole shore. Biscuit stood up instead, and told everybody what the king had done.', 'It took a long time, and nobody made a sound. The next night, every boat on the shore went back for the others.'] },
    { id: 'party', by: ['reed', 'pickle'], who: 'henchman', title: 'The open larder', paras: ['Pickle knew what was in the king\'s larder. Reed knew how to open it. They put it all on a long table outside the palace gate.', 'The guards had been living on grey soup. They put down their spears and sat down. The Henchman had thirds.'] },
    { id: 'faces', by: ['dot', 'marsh'], who: 'henchman', title: 'Every spy in the swamp', paras: ['Dot remembered every spy\'s face, and Marsh drew them. By morning there was a picture on every tree.', 'A spy that everyone waves to is not much use. Most of them have taken up fishing. The Henchman says his picture made his nose too big.'] },
    { id: 'fleet', by: ['bramble', 'tansy'], who: 'colonel', title: 'The smallest navy', paras: ['Tansy\'s two hundred wanted to help. Bramble gave each of them a boat, a lamp, and strict orders to stay near the shore.', 'From the palace it looked like a mighty fleet. The Colonel accepted the king\'s surrender, and did not explain.'] },
    { id: 'grandchild', by: ['moss', 'biscuit'], who: 'hero', title: 'Moss goes back', paras: ['Moss and Biscuit rowed back to the king\'s gate, in daylight, and sat down in front of it. Moss had brought a flask.', 'No guard wanted to be the one to move them. The next day there were ten toadz sitting there. The day after, nobody could count them.'] },
    { id: 'flood', by: ['pip', 'bramble'], who: 'adventurer', title: 'The new river', paras: ['Pip knew where the water wanted to go, and Bramble knew how to help it. They dug all spring.', 'Now the river runs behind the gate as well as in front. The gate still stands, on a small island, guarding nothing.'] },
    { id: 'doors', by: ['reed', 'sprout'], who: 'hero', title: 'No more locked doors', paras: ['Sprout had a list of everyone still hiding, and everyone locked up. Reed had a pocket full of keys.', 'It took nineteen nights. On the twentieth the king went to check his tower, and found it empty, with the kettle still warm.'] },
    { id: 'anthem', by: ['fennel', 'marsh'], who: 'king', title: 'By order of the king', paras: ['Marsh wrote a royal order that everyone must sing Fennel\'s song at breakfast. It looked so real that the king thought he had written it.', 'It is a very rude song, and he is in every verse. It is hard to be afraid of someone after that.'] },
    { id: 'school', by: ['moss', 'tansy'], who: 'tilly', title: 'Two hundred questions', paras: ['Moss taught Tansy\'s two hundred how the swamp used to be shared. They had a lot of questions, so they went and asked the king.', 'They asked him why, two hundred times, every day. He lasted until Thursday.'] },
    { id: 'pip', by: ['pip'], who: 'adventurer', title: 'A pond of your own', paras: ['The king still has his swamp. But Pip digs one new pond every week on this side, and leaves it empty, with the gate open.', 'None of them has stayed empty for long.'] },
    { id: 'fennel', by: ['fennel'], who: 'colonel', title: 'A song that gets about', paras: ['Fennel\'s song crossed the water without a boat. The guards hum it on the wall at night, and do not know where they heard it.', 'The Colonel says that is how it starts.'] },
    { id: 'bramble', by: ['bramble'], who: 'adventurer', title: 'Forty seats', paras: ['Bramble finished the big boat. It has forty seats, and a bell on the front.', 'The king has heard the bell. He has doubled the guards, and half of them have asked if there is a queue.'] },
    { id: 'moss', by: ['moss'], who: 'colonel', title: 'Moss remembers', paras: ['The king says it has always been his swamp. Moss is old enough to know that is not true, and tells everybody who asks.', 'More of them ask every week. The Colonel has started bringing chairs.'] },
    { id: 'reed', by: ['reed'], who: 'henchman', title: 'One lock a night', paras: ['Reed goes back over the water once a night, opens one lock, and comes home for supper.', 'The Henchman has changed the locks nine times. He has begun leaving Reed small notes, asking what is wrong with them.'] },
    { id: 'dot', by: ['dot'], who: 'hero', title: 'Somebody saw', paras: ['The king has always said nobody saw. Dot saw. Dot has written down every name and every night, in a small blue book.', 'One day somebody will ask what happened here, and there will be an answer.'] },
    { id: 'biscuit', by: ['biscuit'], who: 'tilly', title: 'One is not nothing', paras: ['The swamp is still the king\'s. You got one very small toad out of it, and Biscuit laughs in the mornings now.', 'Tilly says that if that was all you ever did, it was still worth a job at a gate.'] },
    { id: 'marsh', by: ['marsh'], who: 'henchman', title: 'A great many cousins', paras: ['Marsh sends papers back over the water, inside loaves of bread. The guards have noticed that everybody is now the king\'s cousin.', 'Nobody dares to ask. You cannot turn away the royal family.'] },
    { id: 'tansy', by: ['tansy'], who: 'hero', title: 'The ones who come next', paras: ['The king is still the king. But Tansy\'s two hundred are growing up on this side, and they have never bowed to anybody.', 'They have started asking what is over the wall. Tansy is telling them.'] },
    { id: 'pickle', by: ['pickle'], who: 'king', title: 'Nobody left to cook', paras: ['The king has the swamp, the crown and the tower. He does not have a cook.', 'He has eaten slime from the bucket for a month. Pickle sends him a menu every Monday, and nothing else.'] },
    { id: 'sprout', by: ['sprout'], who: 'adventurer', title: 'The house with the light on', paras: ['Sprout\'s house is the first one you see from the water. The light in the window never goes out.', 'The king has moved his guards twice. They keep seeing the light, too. Last week, two of them knocked.'] },
    { id: 'alone', by: [], who: 'tilly', title: 'Two in a small boat', paras: ['There is nobody waiting on the far shore. It is just the two of you, and the swamp behind you is still the king\'s.', '“We could go back,” says Tilly, after a while. “I am only saying. We could.”'] },
  ];
  // Who Tilly takes to, and how it all ends.
  const TILLY = {
    pip: 'Tilly is learning to dive with Pip. She keeps the dagger in her teeth, and nobody can talk her out of it.', fennel: 'Tilly plays the drum for Fennel. She has not been asked to, and she is not going to stop.',
    bramble: 'Tilly helps Bramble with the boats. She does the carving. Every one of them now has teeth.', moss: 'Tilly reads to Moss in the evenings. She does all the voices, and the king\'s voice is very silly.',
    reed: 'Tilly asked Reed to teach her locks. She can already open your door, and does, at five in the morning.', dot: 'Tilly has tried to sneak up on Dot forty-one times. She has never managed it. She is keeping score.',
    biscuit: 'Tilly gave Biscuit her second-best dagger. It is made of wood. Biscuit sleeps with it under the pillow.', marsh: 'Tilly asked Marsh for a paper to say she is a pirate. It has a stamp on it, so there is nothing you can do.',
    tansy: 'Tilly is in charge of forty of Tansy\'s little ones. She has made them into an army. They are very sweet about it.', pickle: 'Tilly has soup at Pickle\'s table every night. It is never grey. She always has seconds.',
    sprout: 'Tilly sleeps at Sprout\'s when it rains. She says it is the safest house in the world, and she has checked.',
  };

  // The same crew always gives the same numbers, and a crew that differs by one toad gives quite different ones.
  const maskOf = crew => ORDER.reduce((m, w, i) => m | (crew.includes(w) ? 1 << i : 0), 0);
  function dice(mask) { let a = Math.imul(mask + 1, 2654435761) >>> 0; return n => { a = a + 0x6D2B79F5 | 0; let t = Math.imul(a ^ a >>> 15, 1 | a); t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0) % n; }; }
  const pairKey = (a, b) => ORDER.indexOf(a) < ORDER.indexOf(b) ? a + ' ' + b : b + ' ' + a;

  function fateOf(crew) {
    const fits = n => FATES.filter(f => f.by.length === n && f.by.every(w => crew.includes(w))), two = fits(2), one = fits(1), roll = dice(maskOf(crew) + 5000);
    const from = two.length ? two : one.length ? one : fits(0);
    return from[roll(from.length)];
  }
  function tell(crewIn, { plan = 'run', named = null, result = '' } = {}) {
    const crew = ORDER.filter(w => crewIn.includes(w)), roll = dice(maskOf(crew)), out = [], used = new Set(TOWER[plan].by);
    const mixed = list => { const a = list.slice(); for (let i = a.length - 1; i > 0; i--) { const j = roll(i + 1); [a[i], a[j]] = [a[j], a[i]]; } return a; };
    const trouble = t => {
      const can = mixed(Object.keys(t).filter(w => crew.includes(w))), w = can.find(x => !used.has(x)) || can[0];
      if (w) { used.add(w); return t[w].yes; }
      return t[mixed(Object.keys(t).filter(x => x !== named))[0]].no;
    };
    const [stairs, water, chase] = TROUBLES.map(trouble);
    out.push({ who: 'tilly', title: 'Out of the tower', paras: [result, TOWER[plan].text, stairs].filter(Boolean) });
    out.push({ who: 'adventurer', title: 'Over the water', paras: [water, chase] });
    // Everyone in the boat, two by two.
    const mix = mixed(crew), life = [];
    while (mix.length > 1) life.push(PAIRS[pairKey(mix.pop(), mix.pop())]);
    if (mix.length) life.push(SINGLE[mix[0]]);
    for (let i = 0; i < life.length; i += 3) out.push({ pond: true, title: i ? 'More from the far shore' : 'On the far shore', paras: life.slice(i, i + 3) });
    const gone = mixed(ORDER.filter(w => !crew.includes(w) && w !== named));
    if (gone.length) out.push({ who: 'colonel', title: 'Still behind the wall', paras: gone.slice(0, 2).map(w => BEHIND[w]).concat(gone.length > 2 ? ['The Colonel keeps a list of those still to bring home: ' + list(gone.map(w => NAME[w]).sort()) + '.'] : []) });
    if (named) out.push({ who: 'king', title: 'The name you gave', paras: [`Tilly looks along the shore, counting faces. “Where is ${NAME[named]}?” she asks.`, 'You tell her. She does not say anything for a long time. Then she takes your hand, and holds it very hard.'] });
    const fate = fateOf(crew), friend = crew.length ? mixed(crew)[0] : null;
    const last = { who: fate.who, title: fate.title, paras: fate.paras.concat(friend ? TILLY[friend] : []) };
    return { id: fate.id, pages: out, last };
  }
  // A nudge towards an ending not seen yet. Moves on to another one each time.
  function hint(found, turn) {
    const left = FATES.filter(f => !found.includes(f.id)), two = left.filter(f => f.by.length === 2), from = two.length ? two : left;
    if (!from.length) return 'You have found every ending. The swamp has no more secrets from you.';
    const f = from[turn % from.length], who = f.by.map(w => NAME[w]);
    return 'An ending you have not seen: ' + (who.length === 2 ? `${who[0]} and ${who[1]} lead the way. The fewer others you save, the more likely it is.` : who.length ? `${who[0]} is the only one in the boat.` : 'nobody is in the boat but you and Tilly.');
  }
  const list = a => a.length < 2 ? a.join('') : a.slice(0, -1).join(', ') + ' and ' + a[a.length - 1];
  return { ORDER, FATES, PAIRS, TROUBLES, BEHIND, TILLY, SINGLE, maskOf, fateOf, tell, hint };
});
