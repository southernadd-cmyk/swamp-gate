// The Swamp Gate's endings. Who is in the boat decides the story: how the escape goes, who does what
// together on the far shore, who was missed, and what becomes of the swamp.
// It runs: the tower, the Henchman at the gate, the river, the far shore, those left behind, what the crew
// did about the king, and supper. tell(crew, {plan, named, doubted}) gives the same story for the same crew and choices. Words only, no rules.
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
  // Everybody who was not in the boat still has a story. If the right friend was saved (by), that friend goes back
  // for them. If not, it depends on the king: he is gone, but it was hard (free), or he is still there (held).
  const LEFT = {
    pip: { by: { bramble: 'Bramble went back for Pip with a barrel of pond water, so that Pip could travel in comfort. Pip has not stopped talking since.',
      sprout: 'Sprout knew about a dry well behind the tannery, and went back to look in it. Pip was at the bottom. Sprout had brought a ladder.' },
      free: 'Pip came out of the king\'s cells thin and quiet. The old pond has been filled again. Pip sits beside it, and has not gone in yet.',
      held: 'Pip was arrested in the morning, for asking for a pond. Nobody has heard from Pip since. There is still a towel on Pip\'s gate.' },
    fennel: { by: { moss: 'Moss knew that Fennel would hide where the echo was best. They found Fennel in the old bell tower, a little hoarse, and brought everybody home singing.',
      marsh: 'Marsh sent the palace a letter, asking for Fennel to sing at a royal wedding on this side of the river. There was no wedding. Fennel sang anyway.' },
      free: 'The king had made Fennel shout his orders all day, every day. Fennel is home now. The singing has not come back.',
      held: 'Fennel was told to sing for the king, or not at all. Fennel chose not at all. The road by the gate is very quiet now.' },
    bramble: { by: { reed: 'Reed opened the king\'s boatyard one night, and Bramble sailed out of it in the king\'s own barge, waving.',
      pip: 'Pip swam back, and showed Bramble the old stream under the wall. Bramble came out on this side with a hammer in each hand.' },
      free: 'The king had made Bramble burn every boat in the swamp. When the gate opened, Bramble asked for some wood, and some time alone.',
      held: 'Bramble has to build walls for the king now. Every one has a small gap left at the bottom, just big enough for somebody thin.' },
    moss: { by: { pickle: 'Pickle would not eat a thing until somebody went back for Moss. So somebody did. Moss had two bowls, and fell asleep at the table.',
      biscuit: 'Biscuit pulled at your sleeve and pointed over the river, until you went back for Moss. They have not let go of each other since.' },
      free: 'The gate opened too late for Moss, who had given away the last of the food. Moss\'s chair is by the water now. People leave flowers on it.',
      held: 'Moss did not last the winter. A neighbour sent you the note that Moss had left. It said that you were right to take the young ones.' },
    reed: { by: { dot: 'Dot had seen which cell they put Reed in. One night, Dot threw a hairpin through the window. Reed was home by breakfast.',
      tansy: 'Tansy\'s two hundred carried a key under the gate, a few of them at a time. Reed says that it is the finest break-in ever done.' },
      free: 'The king had shut Reed in a room with no keyhole. When they got the door down, Reed asked them to leave it off. Reed sleeps outside now.',
      held: 'The king shut Reed in a room with no keyhole. Every night, somebody on the road hears tapping. It has not stopped yet.' },
    dot: { by: { fennel: 'Fennel sang from the bank every night, so that Dot would know which way to row in the fog. On the ninth night, Dot did.',
      sprout: 'Sprout wrote to an old friend with a cellar. Dot came out through it, and told them about two guards they had not noticed.' },
      free: 'The king had kept Dot in the dark, so that there was nothing to see. Dot is home, and wears a wide hat, and says that the sun is very loud.',
      held: 'The king makes Dot watch the queue for him. Dot sees everybody who is trying to get away, and says nothing. It cannot last.' },
    biscuit: { by: { moss: 'Moss went back, and sat by the wall every night, until a small hand came out of the dark and held on. Biscuit is home.',
      tansy: 'Tansy counted the little ones at bedtime, and made it two hundred and one. Biscuit had crept over on the milk boat.' },
      free: 'When the gate opened, Biscuit was still sitting beside it, waiting. Biscuit is home now, but will not go near a wall, not even a low one.',
      held: 'You looked for Biscuit every time you rowed back. There was a small coat by the wall, neatly folded. Nobody could tell you any more than that.' },
    marsh: { by: { pickle: 'Pickle sent over a loaf with a pen in it. Marsh wrote “Let Marsh go”, signed it as the king, and walked out through the gate.',
      reed: 'Reed let Marsh out of the king\'s writing room. Marsh had left the king a very rude letter, in the king\'s own handwriting.' },
      free: 'The king had made Marsh sign the orders for every arrest. He is gone, but the names are not. Marsh is visiting each family, one by one.',
      held: 'Marsh has to write out the king\'s orders now. There is a mistake in every one, on purpose. One day, somebody will check.' },
    tansy: { by: { pip: 'Pip dug a channel under the wall, just wide enough for an egg. Two hundred came through, and then it was Tansy\'s turn. Pip had to keep digging.',
      bramble: 'Bramble built a boat with a nest in it, and went back for Tansy. All two hundred hatched halfway over. It was a noisy crossing.' },
      free: 'It was a cold night, and Tansy had no shelter. Some of the eggs did not hatch. Tansy is home with the others, and always knows how many there should be.',
      held: 'The eggs hatched on the wrong side of the wall. At bedtime Tansy tells them all about the river, as if it were only a story.' },
    pickle: { by: { marsh: 'Marsh wrote to the king that Pickle had something green, and catching. The palace rowed Pickle over the river themselves, at arm\'s length.',
      fennel: 'Fennel sang the old supper song over the water. Pickle put down the king\'s bucket and walked out, and did not stop to shut the door.' },
      free: 'The king had shut Pickle in a cold cellar. Pickle is home, but shaky hands cannot hold a knife. Pickle sits in the kitchen, and tells the others how.',
      held: 'The king has put a guard on the kitchen door. Pickle cooks, and the king eats, and Pickle goes to bed hungry.' },
    sprout: { by: { dot: 'Dot knew every cupboard on the road, and which one was breathing. Sprout came out blinking, and asked who else still needed hiding.',
      reed: 'Reed unlocked forty doors in one night, and found Sprout behind the last one, with the kettle on. They were home by morning.' },
      free: 'They found Sprout in the king\'s cells. Sprout had never told him one name. It took a long time for Sprout to believe that it was over.',
      held: 'The guards found Sprout\'s last cupboard. Sprout has not told them a single name. Forty toadz are safe because of that, and Sprout is not.' },
  };
  // Being rescued does not mend everything. One of these in every story.
  const SCAR = {
    pip: 'Pip still wakes up thinking that the pond has gone, and has to go outside and put one foot in it.',
    fennel: 'There is one verse that Fennel will not sing. It has the names in it, of the ones who used to know the words.',
    bramble: 'Bramble went home once, to look. The yard was ashes. Bramble brought back one nail, and keeps it in a pocket.',
    moss: 'Moss gets tired now, and forgets things. Some days Moss asks when the boat is coming. Somebody always sits down, and says that it came.',
    reed: 'Reed was caught once, before all this, and still checks every room for a second way out.',
    dot: 'Dot remembers every face, and that means all of them. Some nights, Dot sits by the river until it gets light.',
    biscuit: 'Biscuit kept one shoe from before. It is not Biscuit\'s size. Nobody has asked whose it was.',
    marsh: 'Marsh once signed a paper that got somebody taken away. Marsh writes to them every week. There has never been an answer.',
    tansy: 'Tansy had a brother who was meant to be in the queue that night. Tansy still looks up whenever a boat comes in.',
    pickle: 'Pickle burned a hand on the king\'s stove once, and hid it. It still shakes when somebody shouts.',
    sprout: 'Sprout hid forty toadz, and all forty got away. There was one more. Sprout says the name sometimes, and nothing else.',
  };
  // How Tilly is, afterwards. It depends on how she got out.
  const AFTER = {
    lock: 'Tilly sleeps with her door open. She says that it is to hear the river. You leave the lamp lit on the stairs, and neither of you mentions it.',
    letter: 'Tilly has kept Marsh\'s forged letter. On bad nights, she gets it out and reads it, to check that it still says she can go.',
    song: 'Tilly hums on the stairs, going up and coming down. She did it in the tower, so that she would know she was still there.',
    crowd: 'Tilly does not like to be on her own yet. That is all right. There is always somebody who says “I am Tilly too,” and moves up to make room.',
    run: 'Tilly hurt her leg, jumping down from the tower. It has not mended straight. She tells everybody that a shark did it.',
  };
  // The Henchman was once locked in the tower himself. He looks in the boat, and sees somebody he remembers.
  const SEEN = {
    pip: '“That is the one who asked for a pond back,” he says. “I wrote that down. It did not look like much of a crime, written down.”', fennel: '“That is the singer,” he says. “I have had that song in my head for a week.”',
    bramble: '“That is the boat builder,” he says. “Is that boat new? It is a very good boat.”', moss: '“Moss used to give me apples,” he says. “When I was small.”',
    reed: '“I have changed the locks four times because of that one,” he says. He sounds almost proud.', dot: '“Dot knows me,” he says. “From before the glasses.” He takes them off, and puts them on again.',
    biscuit: 'He sees Biscuit, and stops. “I did not know that one was so small,” he says.', marsh: '“Those were your papers?” he says to Marsh. “I thought so. The king cannot spell ‘majesty’.”',
    tansy: '“The one with the eggs,” he says. “Did they—” He stops. “I only wondered if they were all right.”', pickle: '“So that is why the soup got worse,” he says.',
    sprout: '“I searched Sprout\'s house six times,” he says. “I looked in every cupboard but one. I think I knew.”',
  };
  const GATE = {
    trust: 'He has written down everything you told him, and it was all true. He turns to tonight\'s page. He writes: “Nobody came through.” Then he goes to look at the moon, for as long as it takes.',
    doubt: '“You lied to me,” he says. He has his whistle in his hand. Then Tilly gives him her last playing card. “It is your turn,” she says. “It has been your turn for ages.” He puts the whistle down.',
    told: '“You gave me a message,” he says. “I did not know what to do with it. I still do not.” He takes off his glasses, and opens the gate. “Tell him I am thinking about it.”',
    named: '“You gave the king a name,” he says. “I gave him plenty. The first one is the hardest.” He opens the gate himself. “Go on. Do not be like me.”',
  };
  // What becomes of the swamp. by: who makes it happen. Pairs are used if there are any, or one toad alone.
  const FATES = [
    { id: 'signed', free: true, also: 'Marsh and Pickle kept the guards well fed, and gave them all a day off, in writing.', by: ['marsh', 'pickle'], who: 'king', title: 'The king signs his soup', paras: ['Marsh wrote a letter that said “I quit”. Pickle sent it back over the water, tucked under a bowl of soup.', 'King Gremplin signs anything that comes with soup. By the time he had finished the bowl, he was not the king.'] },
    { id: 'oldsong', free: true, also: 'Fennel and Moss sang from the bank the whole time, so that everybody knew which way was home.', by: ['fennel', 'moss'], who: 'colonel', title: 'The old song', paras: ['Moss taught Fennel a song that was older than the king. Fennel sang it over the water, and somebody on the other side joined in.', 'By midnight it was the whole swamp. The Colonel walked home through the middle of it, and nobody stopped him.'] },
    { id: 'crown', also: 'Reed and Bramble went over the night before, and borrowed all the king\'s oars.', by: ['bramble', 'reed'], who: 'king', title: 'The missing crown', paras: ['Bramble built a boat that made no noise. Reed opened eleven locks. In the morning, the king had no crown.', 'He told everyone he was still the king. They looked at his bare head, and they were not sure. They have been less sure every day since.'] },
    { id: 'lamps', also: 'Dot and Sprout had a lamp in every window by then, so nobody got lost in the dark.', by: ['dot', 'sprout'], who: 'adventurer', title: 'The lamp road', paras: ['Dot knew which guards looked away. Sprout knew which doors would open. They put a lamp in every safe window, all the way to the water.', 'Three or four toadz come along the lamp road each night. The king cannot work out where everybody is going.'] },
    { id: 'tide', free: true, also: 'Pip and Tansy\'s little ones let the river into the palace cellar. It is hard to be fierce in wet socks.', by: ['pip', 'tansy'], who: 'king', title: 'Two hundred tadpoles', paras: ['Pip showed Tansy\'s two hundred how the old streams ran. They swam back under the wall and pulled out every plug in the palace.', 'The water came home to Pip\'s old pond. The king was last seen going past it on a table.'] },
    { id: 'small', free: true, also: 'Fennel and Biscuit went from door to door, telling people what had happened. Biscuit did most of the talking.', by: ['fennel', 'biscuit'], who: 'tilly', title: 'A small voice', paras: ['Fennel was about to sing to the whole shore. Biscuit stood up instead, and told everybody what the king had done.', 'It took a long time, and nobody made a sound. The next night, every boat on the shore went back for the others.'] },
    { id: 'party', free: true, also: 'Reed left the king\'s larder open, and Pickle put out plates. Half of the guards never made it back to work.', by: ['reed', 'pickle'], who: 'henchman', title: 'The open larder', paras: ['Pickle knew what was in the king\'s larder. Reed knew how to open it. They put it all on a long table outside the palace gate.', 'The guards had been living on grey soup. They put down their spears and sat down. The Henchman had thirds.'] },
    { id: 'faces', also: 'Dot and Marsh had put up a picture of every spy, so nobody was listening who should not have been.', by: ['dot', 'marsh'], who: 'henchman', title: 'Every spy in the swamp', paras: ['Dot remembered every spy\'s face, and Marsh drew them. By morning there was a picture on every tree.', 'A spy that everyone waves to is not much use. Most of them have taken up fishing. The Henchman says his picture made his nose too big.'] },
    { id: 'fleet', free: true, also: 'Out on the river, Bramble and Tansy\'s two hundred sailed up and down with lamps, looking like a lot more.', by: ['bramble', 'tansy'], who: 'colonel', title: 'The smallest navy', paras: ['Tansy\'s two hundred wanted to help. Bramble gave each of them a boat, a lamp, and strict orders to stay near the shore.', 'From the palace it looked like a mighty fleet. The Colonel accepted the king\'s surrender, and did not explain.'] },
    { id: 'grandchild', free: true, also: 'Moss and Biscuit sat in front of the gate, holding hands, so that nobody dared to shut it.', by: ['moss', 'biscuit'], who: 'hero', title: 'Moss goes back', paras: ['Moss and Biscuit rowed back to the king\'s gate, in daylight, and sat down in front of it. Moss had brought a flask.', 'No guard wanted to be the one to move them. The next day there were ten toadz sitting there. The day after, nobody could count them.'] },
    { id: 'flood', free: true, also: 'Pip and Bramble turned the stream a little, so that the boats could come right up to the door.', by: ['pip', 'bramble'], who: 'adventurer', title: 'The new river', paras: ['Pip knew where the water wanted to go, and Bramble knew how to help it. They dug all spring.', 'Now the river runs behind the gate as well as in front. The gate still stands, on a small island, guarding nothing.'] },
    { id: 'doors', free: true, also: 'Reed and Sprout went along the road, opening every door that had been locked from the outside.', by: ['reed', 'sprout'], who: 'hero', title: 'No more locked doors', paras: ['Sprout had a list of everyone still hiding, and everyone locked up. Reed had a pocket full of keys.', 'It took nineteen nights. On the twentieth the king went to check his tower, and found it empty, with the kettle still warm.'] },
    { id: 'anthem', also: 'Marsh and Fennel had already got the whole palace singing the rude song. It helped the mood.', by: ['fennel', 'marsh'], who: 'king', title: 'By order of the king', paras: ['Marsh wrote a royal order that everyone must sing Fennel\'s song at breakfast. It looked so real that the king thought he had written it.', 'It is a very rude song, and he is in every verse. It is hard to be afraid of someone after that.'] },
    { id: 'school', free: true, also: 'Moss had Tansy\'s two hundred ask the guards why, over and over. Most of them could not think of a reason.', by: ['moss', 'tansy'], who: 'tilly', title: 'Two hundred questions', paras: ['Moss taught Tansy\'s two hundred how the swamp used to be shared. They had a lot of questions, so they went and asked the king.', 'They asked him why, two hundred times, every day. He lasted until Thursday.'] },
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
    { id: 'alone', by: [], who: 'tilly', title: 'Two in a small boat', paras: ['The far shore is very quiet. You kept the rules, and you kept your head down, and you got your sister out. It is only the two of you.', '“There were others,” says Tilly, after a while. “We could go back. I am only saying. We could.”'] },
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

  const FETCHED = 2;
  const NUMBER = ['no', 'one', 'two', 'three', 'four', 'five', 'six', 'seven', 'eight', 'nine', 'ten', 'eleven', 'twelve', 'thirteen', 'fourteen'];
  // For when everybody has had a happy ending, over any number of games.
  const EVERYONE = [
    { pond: true, title: 'Everybody home', paras: ['You have told this story a good many ways now. In every one of them, somebody was left on the wrong side of the wall.', 'But put them all together, and there is not one toad who never got away. Pip, Fennel, Bramble, Moss, Reed, Dot, Biscuit, Marsh, Tansy, Pickle and Sprout: every one of them made it home, because of you.'] },
    { who: 'tilly', title: 'The longest table', paras: ['Tonight they are all here at once. Do not ask how. Tilly says that it is her story too, and she is allowed.', 'It takes four tables, end to end. Tansy\'s two hundred have the floor. The Henchman deals the cards. He has got better at it.'] },
    { who: 'colonel', title: 'The gate', paras: ['Somebody has taken the gate off its hinges. The Colonel wanted to burn it. Bramble said that it was good wood.', 'So it is a table now. It is the one that you are sitting at. Tilly passes you a bowl. “You did it,” she says. “Every single one.”'] },
  ];
  // The same crew always gives the same numbers, and a crew that differs by one toad gives quite different ones.
  const maskOf = crew => ORDER.reduce((m, w, i) => m | (crew.includes(w) ? 1 << i : 0), 0);
  function dice(mask) { let a = Math.imul(mask + 1, 2654435761) >>> 0; return n => { a = a + 0x6D2B79F5 | 0; let t = Math.imul(a ^ a >>> 15, 1 | a); t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0) % n; }; }
  const pairKey = (a, b) => ORDER.indexOf(a) < ORDER.indexOf(b) ? a + ' ' + b : b + ' ' + a;

  function fateOf(crew) {
    const fits = n => FATES.filter(f => f.by.length === n && f.by.every(w => crew.includes(w))), two = fits(2), one = fits(1), roll = dice(maskOf(crew) + 5000);
    const big = crew.length >= 7 ? two.filter(f => f.free) : [];   // a full boat can finish the job
    const from = big.length ? big : two.length ? two : one.length ? one : fits(0);
    return from[roll(from.length)];
  }
  function tell(crewIn, { plan = 'run', named = null, doubted = 0, deeds = {}, result = '' } = {}) {
    const crew = ORDER.filter(w => crewIn.includes(w)), roll = dice(maskOf(crew)), out = [], used = new Set(TOWER[plan].by);
    const mixed = list => { const a = list.slice(); for (let i = a.length - 1; i > 0; i--) { const j = roll(i + 1); [a[i], a[j]] = [a[j], a[i]]; } return a; };
    const trouble = t => {
      const can = mixed(Object.keys(t).filter(w => crew.includes(w))), w = can.find(x => !used.has(x)) || can[0];
      if (w) { used.add(w); return t[w].yes; }
      return t[mixed(Object.keys(t).filter(x => x !== named))[0]].no;
    };
    const [stairs, water, chase] = TROUBLES.map(trouble);
    out.push({ who: 'tilly', title: 'Out of the tower', paras: [result, TOWER[plan].text, stairs].filter(Boolean) });
    const seen = crew.length ? SEEN[mixed(crew)[0]] : 'He looks in the boat, and there is nobody in it. “Just you two?” he says. “It was just the two of us, once.”';
    out.push({ who: 'henchman', title: 'The Henchman at the gate', paras: ['The last thing between Tilly and the river is the gate. The Henchman is leaning on it.', seen, GATE[named ? 'named' : deeds.tell === 'yes' ? 'told' : doubted ? 'doubt' : 'trust']] });
    out.push({ who: 'adventurer', title: 'Over the river', paras: [water, chase] });
    const hurt = crew.length > 1 ? mixed(crew)[0] : null;   // never somebody who came alone, or they could never be happy
    // Everyone in the boat, two by two.
    const mix = mixed(crew), life = [];
    while (mix.length > 1) life.push(PAIRS[pairKey(mix.pop(), mix.pop())]);
    if (mix.length) life.push(SINGLE[mix[0]]);
    if (hurt) life.push(SCAR[hurt]);
    for (let i = 0; i < life.length; i += 3) out.push({ pond: true, title: i ? 'Settling in' : 'On the free shore', paras: life.slice(i, i + 3) });
    const gone = mixed(ORDER.filter(w => !crew.includes(w) && w !== named)), fate = fateOf(crew), roll2 = dice(maskOf(crew) + 9000);
    // What they did about it: one pair leads, and another pair, if there is one, helps.
    const helpers = FATES.filter(f => f.also && f.id !== fate.id && f.by.every(w => crew.includes(w) && !fate.by.includes(w)));
    out.push({ who: fate.who, title: fate.title, paras: fate.paras.concat(helpers.length ? helpers[roll2(helpers.length)].also : []) });
    // Everybody who was left behind: first those a friend went back for, then the others.
    // Only two can ever be fetched, so who had a seat matters.
    const byFriend = gone.filter(w => Object.keys(LEFT[w].by).some(h => crew.includes(h))).slice(0, FETCHED), alone = gone.filter(w => !byFriend.includes(w));
    const pages = (titles, who, paras) => { for (let i = 0; i < paras.length; i += 3) out.push({ who, title: titles[Math.min(i / 3, titles.length - 1)], paras: paras.slice(i, i + 3) }); };
    pages(['Going back'], 'adventurer', byFriend.map(w => { const h = Object.keys(LEFT[w].by).filter(x => crew.includes(x)); return LEFT[w].by[h[roll2(h.length)]]; }).concat(byFriend.length && alone.length ? 'After that, the king put nets across the river. Nobody else could be fetched.' : []));
    pages(fate.free ? ['When the gate opened', 'What the king left behind'] : ['The ones still over there', 'What the letters said', 'Nobody could reach them'], fate.free ? 'hero' : 'colonel', alone.map(w => LEFT[w][fate.free ? 'free' : 'held']));
    if (named) out.push({ who: 'king', title: 'The name you gave', paras: [`Tilly looks along the shore, counting faces. “Where is ${NAME[named]}?” she asks.`, 'You tell her. She does not say anything for a long time. Then she takes your hand, and holds it very hard.',
      fate.free ? `${NAME[named]} was in the deepest cell when the gate opened, and walked out past you without a word. You have written to say that you are sorry. You have not had an answer.` : `Nobody has seen ${NAME[named]} since the night that you said the name. You look, every time you row over.`] });
    const chose = ['warn', 'nettle', 'tell'].filter(d => deeds[d]).map(d => stories()[d][deeds[d]].end);
    if (chose.length) out.push({ who: 'colonel', title: 'What you chose', paras: chose });
    out.push({ who: 'tilly', title: 'Tilly', paras: [AFTER[plan], crew.length ? TILLY[mixed(crew)[0]] : 'She has cut half a biscuit in two, and given you the big piece. She says that it is a tradition now.'] });
    // Supper: where the story began. A bowl for everybody who is home, and one for everybody who is not.
    const lost = alone.filter(w => !fate.free || w === 'moss'), home = 2 + crew.length + byFriend.length + (fate.free ? alone.length - lost.length : 0), empty = lost.length + (named ? 1 : 0);
    const brothers = deeds.tell === 'yes' && !named ? 'There is a knock at the door. The Henchman is there, with no glasses on, and a list of three hundred things to say. The Colonel says that he can start with any of them.'
      : named ? 'The Colonel lays a place for his brother every night. It is still empty. You know a little about how that feels.'
      : doubted ? 'A pack of cards came over the river today, with no note. The Colonel has read the box twice. He has laid an extra place at the table.'
      : 'There is a knock at the door. It is a toad with red glasses in his hand. The Colonel looks at his brother for a long time, and then gets him a bowl.';
    const bowls = `There ${home === 2 ? 'are only two bowls' : `are ${NUMBER[home]} bowls`} on the table for all of you who are home` + (empty ? `, and ${NUMBER[empty]} empty ${empty === 1 ? 'one' : 'ones'}, so that nobody is forgotten.` : '. There is not one empty place.');
    const next = fate.free ? 'Outside, the gate is open. It squeaks.' : lost.length || named ? 'Tomorrow you will take the boat back over, and look for them again.' : 'Tomorrow you will take the boat back over, in case somebody else is waiting.';
    const last = { who: 'colonel', title: 'Hot soup', paras: [brothers, bowls, next + ' But first, there is soup. It is hot, and there is plenty.'] };
    // A happy ending: got away in the boat, or was fetched by a friend, and is not the one still hurting (SCAR). Tilly needs one thing more: that you never gave a name.
    const happy = crew.filter(w => w !== hurt).concat(byFriend, named ? [] : ['tilly']);
    return { id: fate.id, title: fate.title, free: !!fate.free, happy, fetched: byFriend, pages: out, last };
  }
  // The two core paragraphs of a fate are the same in every playthrough.
  // Album entries therefore work even for older saves which only keep fate IDs.
  // Do not expose helper lines, cast combinations or other undiscovered details.
  function album(found) {
    const ids = new Set(Array.isArray(found) ? found : []);
    const entries = FATES.filter(f => ids.has(f.id)).map(({ id, title, who, paras }) => ({
      id, title, who, paras: paras.slice(),
    }));
    return { entries, total: FATES.length, remaining: FATES.length - entries.length };
  }
  // A nudge towards an ending not seen yet. Moves on to another one each time.
  function hint(found, turn) {
    const left = FATES.filter(f => !found.includes(f.id)), two = left.filter(f => f.by.length === 2), from = two.length ? two : left;
    if (!from.length) return 'You have found every ending. The swamp has no more secrets from you.';
    const f = from[turn % from.length], who = f.by.map(w => NAME[w]);
    return 'An ending you have not seen: ' + (who.length === 2 ? `${who[0]} and ${who[1]} lead the way. The fewer others you save, the more likely it is.` : who.length ? `${who[0]} is the only one in the boat.` : 'nobody is in the boat but you and Tilly.');
  }
  const stories = () => (typeof module === 'object' && module.exports ? require('./story.js') : self.GateStory).DEEDS;
  const list = a => a.length < 2 ? a.join('') : a.slice(0, -1).join(', ') + ' and ' + a[a.length - 1];
  return { ORDER, FATES, PAIRS, TROUBLES, TILLY, SINGLE, SEEN, GATE, LEFT, FETCHED, SCAR, AFTER, EVERYONE, maskOf, fateOf, tell, hint, album };
});
