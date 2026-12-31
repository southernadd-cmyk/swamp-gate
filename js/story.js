// The Swamp Gate's story: scenes, letters, people, plans and endings. Words only, no rules.
// Scenes react to what the player has done. Each paragraph is short, because it may be read aloud.
(function (root, factory) {
  if (typeof module === 'object' && module.exports) module.exports = factory();
  else root.GateStory = factory();
})(typeof self !== 'undefined' ? self : this, function () {
  'use strict';
  const CAST = { king: 'King Gremplin', tilly: 'Tilly', henchman: 'The Henchman', adventurer: 'The Adventurer', hero: 'The Hero of the Swamp', colonel: 'Colonel Floorbin' };

  // The thread: Colonel Floorbin once had your job. The king had his brother in the same tower. He kept every
  // rule, and it did not help. His brother stopped waiting, and became the Henchman.
  // job: shown in the note. plea: why they need a seat.
  const PEOPLE = {
    pip: { job: 'needs help', plea: 'Your neighbour. The king wants Pip locked up for asking for a pond back.' },
    fennel: { job: 'singer', plea: 'Fennel sings about the king. The guards hum along, then remember they should not. Fennel could keep them calm.' },
    bramble: { job: 'boat builder', plea: 'Bramble builds boats. With Bramble safe, the boat gets two extra seats.' },
    moss: { job: 'needs help', plea: 'Moss is very old and has been hungry for days. Moss says to take someone younger.' },
    reed: { job: 'locksmith', plea: 'Reed can open any lock, including the one on a tower.' },
    dot: { job: 'lookout', plea: 'Dot never forgets a face, and knows every one of the king\'s spies.' },
    biscuit: { job: 'needs help', plea: 'Biscuit is travelling alone, is very small, and will not say what happened.' },
    marsh: { job: 'forger', plea: 'Marsh makes papers so good that the first rider each night will not be noticed.' },
    tansy: { job: 'needs help', plea: 'Tansy is carrying a basket of eggs. They will hatch any day now.' },
    pickle: { job: 'palace cook', plea: 'Pickle cooks for the king, and knows when the tower guards stop for soup.' },
    sprout: { job: 'needs help', plea: 'Sprout hid others for months. Now there is nobody left to hide Sprout.' },
    tilly: { job: 'your sister', plea: 'This is it. Get her to the boat.' },
  };
  // The end of a night: seat is for those who got away, left is for those who did not.
  const PARTING = {
    pip: { seat: 'There is a rustle in the reeds, and a small splash, and a voice saying “Sorry!” Pip is in the boat.', left: 'Pip goes home, to a dry pond and a locked door. The light in the window stays on all night.' },
    fennel: { seat: 'Fennel hums in the reeds all night, very quietly. The frogs join in, so nobody notices.', left: 'Fennel walks back up the road, not singing. You had not noticed how quiet the road was before.' },
    bramble: { seat: 'You can hear hammering from the reeds. Bramble has found out what is wrong with the boat, and there is a list.', left: 'Bramble looks at the little boat for a long time, then goes home to a yard with nothing left in it.' },
    moss: { seat: 'Moss asks three times if somebody else should have the seat. The Adventurer just holds out a hand.', left: '“Quite right,” says Moss. “Take the young ones.” Moss walks home very slowly.' },
    reed: { seat: 'Reed gets in the boat, and drops something in your hand. It is the padlock from the king\'s front door.', left: 'Reed gives you a small salute and goes. In the morning, every lock on the road is open. Reed was cross.' },
    dot: { seat: 'Dot sits at the front of the boat and looks back at the wall. “Four guards,” says Dot. “One asleep.”', left: 'Dot looks at you once, properly. Dot never forgets a face.' },
    biscuit: { seat: 'Biscuit does not say a word. But one small hand comes up out of the boat, and waves.', left: 'Biscuit sits down against the wall to wait, as if somebody might still come.' },
    marsh: { seat: 'Marsh\'s hands have been shaking all night. They stop when Marsh sits down in the boat.', left: 'Marsh folds up a set of perfect papers, and puts them away for another time.' },
    tansy: { seat: 'Tansy puts the basket down in the driest part of the boat. Two hundred eggs, and not one is cracked.', left: 'Tansy puts a shawl over the basket and turns round. “We will try again,” Tansy tells the eggs.' },
    pickle: { seat: 'There is a smell of hot soup from the reeds. Nobody in the boat is hungry tonight.', left: 'Pickle has to be back before breakfast. The king likes his slime at seven.' },
    sprout: { seat: 'Sprout has hidden forty toadz, and never once been the one who was hidden. Sprout sits in the boat and cries.', left: 'Sprout nods. “There is always a cupboard,” says Sprout, and goes to look for one.' },
  };
  const PLANS = {
    lock: { name: 'Pick the lock', needs: 'a locksmith', text: 'Reed opens the tower.' },
    letter: { name: 'Forge a letter', needs: 'a forger', text: 'Marsh writes the king\'s order to let Tilly out.' },
    song: { name: 'A song in the square', needs: 'a singer', text: 'Fennel sings, and suspicion drops by 2 before you start.' },
    crowd: { name: 'The swamp stands up', needs: 'three toadz who needed help', text: 'The toadz who had nothing to offer climb out of the boat, and stand with you.' },
    run: { name: 'Make a run for it', needs: null, text: 'Tilly climbs down the tower and runs.' },
  };

  const names = (run, R, job) => run.crew.filter(c => !job || R.PEOPLE[c.who].job === job).map(c => R.PEOPLE[c.who].name);
  const list = a => a.length < 2 ? a.join('') : a.slice(0, -1).join(', ') + ' and ' + a[a.length - 1];

  // Tilly's letters answer what happened at the gate the night before.
  function letter(run, R) {
    const last = run.crew.length ? R.PEOPLE[run.crew[run.crew.length - 1].who].name : null;
    const left = run.missed.length ? R.PEOPLE[run.missed[run.missed.length - 1].who].name : null;
    const news = last && left ? `I can see your gate from here. I saw ${last} go through, and not come back. I saw ${left} turned away, too. I know you had to choose.`
      : last ? `I can see your gate from here. I saw ${last} go through, and not come back. I waved. I do not think anyone saw me.`
      : 'I can see your gate from here. Everybody who whispers to you goes home again. I am sure you have a reason.';
    return {
      3: ['The tower is cold and the soup is grey. The Henchman brings it. I have taught him to play cards. He is very bad at it.', news],
      4: ['Somebody was in this room before me. They scratched a line on the wall for every day. I counted three hundred. Under the last one, it says “My brother is coming.”', news],
      5: ['The Henchman asked me about you. I said you are boring and always follow rules. You are welcome. He keeps looking at the scratched wall. He never looks for long.', news],
      6: run.named && run.named !== 'nobody' ? [`The king told me you gave him ${R.PEOPLE[run.named].name}. He was smiling. I told him he was lying.`, 'He was lying, was he not?']
        : ['The king came to see me, in a terrible mood. He said you would not give him a name.', 'I have never been so proud of anybody. I scratched it on the wall, under the lines, so that it lasts.'],
      7: ['I asked the Henchman who scratched the wall. He put the cards down and went out. He forgot to lock the door. I was so surprised that I forgot to run.', 'I have packed. It is one dagger and half a biscuit. I am ready when you are.'],
    }[run.night];
  }

  function scenes(run, R) {
    const out = [], add = (who, title, ...paras) => out.push({ who, title, paras }), n = run.night;
    if (n === 1) {
      const pip = R.friendsTonight(run)[0];
      add('tilly', 'No soup again', 'There is nothing for supper but half a biscuit. Your little sister Tilly cuts it in two with a dagger, and gives you the big piece.', 'Pip from next door used to bring watercress. But the king drained Pip\'s pond to wash his boots, so there is no more watercress. “Somebody should do something,” says Tilly.');
      add('king', 'You are hired', '“This is my gate,” says King Gremplin. “It is the only way out of my swamp. Past it is the river and the free shore. My crocodiles patrol the water. Nobody gets out unless they follow my rules.”', '“You will check them. You start tonight. There will be soup.”');
      out.push({ toads: [pip.toad], title: 'Pip at the window', paras: ['Pip knocks on your window just before your shift. “I asked for my pond back,” says Pip. “Now the king wants me locked up. I have to go tonight.”', '“A toad can swim, but not faster than a crocodile. There is a boat hidden past your gate, disguised as a log. It leaves only once. You could let me through, or keep the seat for somebody who needs it more.”'] });
    } else if (n === 2) {
      add('henchman', 'A change of plan', R.has(run, 'kind') ? '“Pip never came home last night,” says the king\'s Henchman. “The king is upset. So he is looking after somebody from every guard\'s family.”' : '“Good first night,” says the king\'s Henchman. “His Majesty likes to be sure of his guards. So he is looking after somebody from each of their families.”', '“Your sister is in the tower. Keep his rules, and she stays safe.” He rubs his nose. It has a small bite on it.');
      add('adventurer', 'The boat in the reeds', R.has(run, 'kind') ? 'You go to see the boat for yourself. A toad in a blue cap is bailing it out. “You let Pip through,” says the Adventurer. “Nobody at that gate has done that in years.”' : 'You go to see the boat for yourself. A toad in a blue cap is bailing it out. “I waited for Pip,” says the Adventurer. “I am sure you had a reason.”', '“We leave on the seventh night. The crocodiles will see a floating log, not a boat. Once we go, the king will double the patrol. There is a place for you and Tilly by the oars. The seats are for you to fill.”');
      add('hero', 'A promise', 'Under the bridge is a toad with a wooden sword. “We can get her out,” says the Hero of the Swamp. “But we need help. The toadz we need are stuck on your side of the gate.”', '“Get them into the boat. On the seventh night, whoever is in it will help us at the tower. Then we all go together.”');
    } else {
      add('tilly', 'A letter from the tower', ...letter(run, R));
      if (n === 3) add('colonel', 'Word from the Colonel', 'The Adventurer brings a message. “I am Colonel Floorbin. I look after the free shore. I had your job, once. I will tell you about it when there is time.”', '“Some toadz can help your sister. Some only need help. Fill a seat now, or keep it for somebody later? I cannot tell you. I chose badly myself.”');
      if (n === 4) add('adventurer', 'Room in the boat', R.has(run, 'builder') ? 'The boat is longer than it was. “Bramble did it,” says the Adventurer. “That is two more seats. There will not be any others.”' : '“Still the same little boat,” says the Adventurer. “More toadz are asking than I have seats for. I am sorry.”', '“If somebody is left behind, they may try again in two nights. After that, they stop coming.”');
      if (n === 5) add('henchman', 'A quiet word', '“Funny thing,” says the Henchman. “Toadz keep going missing. Always at your gate.” He leans in. “The king is coming to see you tonight. I would think about what to say.”', '“And some of the queue work for me. See if you can tell.” He is holding a pack of cards. He puts it away when he sees you looking.');
      if (n === 6) add('colonel', 'What the Colonel did', '“The king had my brother in that tower,” says the Colonel. “I kept every rule for three hundred days, so that he would let him out. He never did. He never lets anybody out.”', '“My brother stopped waiting for me. He works for the king now. He wears red glasses, and he asks you the questions.”');
      if (n === 7) add('hero', 'The seventh night', run.crew.length ? `The boat sits low in the water. ${list(names(run, R))} could stay in it, where it is safe. ${run.crew.length > 1 ? 'They all climb' : 'But they climb'} out to help you.` : 'There is nobody in the boat. “You kept your head down,” says the Hero. “I understand. But it means that there are only a few of us.”', run.crew.length ? '“You opened the gate for them,” says the Hero. “Now they are here for Tilly. What is the plan?”' : '“We are still going,” says the Hero. “What is the plan?”');
    }
    const D = run.deeds || {}, then = { 4: 'warn', 6: 'nettle', 7: 'tell' }[n];
    if (then && D[then]) out.unshift(deedScene(then, D[then]));   // what came of last night's choice
    return out;
  }
  // What is said about tomorrow, so a seat can be weighed against who might need it.
  const RUMOUR = {
    1: 'They say that two are coming tomorrow: a singer who can calm the guards, and a boat builder who could add two more seats.',
    2: 'They say that two are coming tomorrow: a locksmith who could open a tower, and somebody very old who has not eaten for days.',
    3: 'They say that three are coming tomorrow: a lookout who knows every spy, a forger, and somebody very small, all alone.',
    4: 'They say that two are coming tomorrow: the king\'s own cook, who knows the tower, and somebody with a basket of eggs.',
    5: 'Tomorrow is the last night that anybody can ask. They say that somebody is coming who has hidden forty others, and has never once asked for help.',
  };
  // Choices with no right answer. said: straight away. later: the next night. end: in the ending.
  const DEEDS = {
    warn: { who: 'henchman', title: 'The list', paras: ['The Henchman leaves his list on your table while he looks for his gloves. The bakers on Willow Road will be arrested tonight, all five of them.', 'You could get a message to them. But only somebody at this gate could have seen that list, and Tilly is in his tower.'],
      yes: { label: 'Warn the bakers', said: 'You push a note under the bakery door, and run. Suspicion goes up by 1.', who: 'tilly', title: 'An empty bakery', later: ['The guards found the ovens still warm, and nobody there. The king knew that somebody had talked. He had Tilly moved to a room with no window, for two days.', 'She sent you one line. “I do not mind the dark. Were they all right?”'], end: 'The five bakers of Willow Road got away in the night, because of a note under the door. They send bread. Tilly still does not like the dark.' },
      no: { label: 'Keep quiet, for Tilly', said: 'You say nothing. The Henchman finds his gloves, picks up the list, and goes out.', who: 'henchman', title: 'Willow Road', later: ['There is no smell of bread on Willow Road this morning. The door of the bakery is open, and there is one small shoe on the step.', 'Tilly had her soup, and a blanket, and the room with the window. Nobody suspects you of anything.'], end: 'The bakers of Willow Road were never seen again. Tilly was warm and safe that night, because you kept quiet. You have never told her why.' } },
    nettle: { who: 'henchman', title: 'A spy called Nettle', paras: ['You catch one of the Henchman\'s spies behind the gate, crying. Nettle is about as old as Tilly. “I do not want to do it any more,” says Nettle. “Please can I go in the boat?”', 'Nettle has told on eleven toadz, and is sorry. A seat for Nettle is a seat that somebody else will not have.'],
      yes: { label: 'Give Nettle a seat', said: 'Nettle gets into the boat before you can change your mind, and hides under the bench. That is one seat gone.', who: 'adventurer', title: 'Under the bench', later: ['Nettle has not come out from under the bench. Nettle has written down eleven names, and wants to know how you say sorry to each of them.', '“Some of them will not want to sit next to a spy,” says the Adventurer, and looks at the bench for a while. “I will put Nettle next to me.”'], end: 'Nettle goes to see the families of all eleven, one by one. Some of them shut the door. One of them put the kettle on.' },
      no: { label: 'Keep the seat', said: 'You shake your head. Nettle wipes both eyes on one sleeve, and goes back to work.', who: 'henchman', title: 'Nettle\'s notebook', later: ['Nettle is back on duty, with a notebook, beside the Henchman. Nettle does not look at you.', 'The seat is still there. Whoever has it will never know that somebody else asked for it.'], end: 'Nettle grew up to be very good at spying. You kept that seat for somebody who had never hurt anyone, and you still think about it.' } },
    tell: { who: 'colonel', title: 'A message for a brother', paras: ['“Would you tell him something?” says the Colonel. “Tell him that I counted the days, too.” He looks at his hands. “I know what I am asking.”', 'If you say it, the Henchman will know who you have been talking to. If you do not, nobody will ever tell him.'],
      yes: { label: 'Tell the Henchman', said: 'You tell him. He stands very still. “I do not know what you mean,” he says, and writes something down. Suspicion goes up by 1.', who: 'henchman', title: 'What he wrote down', later: ['The Henchman did not come for his supper. He was up in the tower, in front of the scratched wall. Tilly said that he was there all night.', 'The page that he wrote on is lying under your door. It says “How many did he count?”'], end: '“Three hundred,” said the Colonel, when he was asked. “And every one since.” It was not enough, but it was somewhere to start.' },
      no: { label: 'Say nothing to him', said: 'You tell the Colonel that it is too much of a risk. He nods. “Yes,” he says. “That is what I used to say.”', who: 'colonel', title: 'The Colonel does not ask', later: ['The Colonel does not mention it again. He is very kind about it, which is worse.', 'Tonight has to go right, and the Henchman does not suspect a thing. That was the point.'], end: 'You told the Colonel, in the end, that you had never passed his message on. “I would have done the same,” he said. “I did do the same.”' } },
  };
  const deedScene = (id, yes) => { const d = DEEDS[id][yes === 'yes' ? 'yes' : 'no']; return { who: d.who, title: d.title, paras: d.later }; };
  // The last words of a night: one who got away, and one who did not.
  function parting(run) {
    const did = run.queue.filter(e => e.role === 'friend' && PARTING[e.who]), away = did.filter(e => run.log.some(l => l.letIn && l.i === run.queue.indexOf(e))), left = did.filter(e => !away.includes(e));
    return [away.length && PARTING[away[away.length - 1].who].seat, left.length && PARTING[left[left.length - 1].who].left].filter(Boolean);
  }
  const questionScene = run => run.asked.length ? { who: 'henchman', title: 'One more thing', paras: ['“Before I go,” says the Henchman, and turns the page.'] }
    : { who: 'henchman', title: 'The Henchman has a question', paras: ['He has your gate log, and can check anything you say. Choose the answer where the facts are true.'] };
  const ANSWERED = { ok: ['He looks at the log. He looks at you. “Hm,” he says, and shuts the book.', '“That does fit,” says the Henchman. He seems a little disappointed.'], no: 'He taps the page. “That is not what it says here.”' };
  const offer = run => ({ who: 'king', title: 'The king makes an offer', paras: ['King Gremplin comes himself, eating slime out of a bucket. “Somebody is helping toadz to escape. I do not mind who. I just want one name.”', '“Give me one, and I will forget everything I have heard about you. Say nothing, and I will remember it.”'] });

  const TOWER_ENDING = { who: 'king', title: 'The tower light', paras: ['The boat leaves without her. High up in the tower, a small light is still on.', '“Excellent work,” says King Gremplin. “Same time tomorrow?” The Henchman does not say anything. He was in that tower for three hundred days, waiting for somebody at this gate.', 'It does not have to end like this. You can try the last night again.'] };
  // The rating: [lit, not lit]
  const LANTERNS = {
    tilly: ['Tilly is free', 'Tilly is still in the tower'], seats: ['No seat was wasted', 'Seats were left empty, and somebody needed one'],
    eyes: ['Sharp eyes: three mistakes or fewer', 'Sharp eyes: you made more than three mistakes'], answers: ['The Henchman believed every answer', 'The Henchman caught you out'],
    secret: ['You never gave the king a name', 'You gave the king a name'],
  };
  const RANKS = ['', 'Lucky Tadpole', 'Quiet Helper', 'Friend of the Swamp', 'Keeper of the Lamp', 'Legend of the Gate'];
  return { LANTERNS, RANKS, CAST, PEOPLE, PLANS, TOWER_ENDING, ANSWERED, PARTING, RUMOUR, DEEDS, parting, scenes, questionScene, offer };
});
