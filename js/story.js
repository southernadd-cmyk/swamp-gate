// The Swamp Gate's story: scenes, letters, people, plans and endings. Words only, no rules.
// Scenes react to what the player has done. Each paragraph is short, because it may be read aloud.
(function (root, factory) {
  if (typeof module === 'object' && module.exports) module.exports = factory();
  else root.GateStory = factory();
})(typeof self !== 'undefined' ? self : this, function () {
  'use strict';
  const CAST = { king: 'King Gremplin', tilly: 'Tilly', henchman: 'The Henchman', adventurer: 'The Adventurer', hero: 'The Hero of the Swamp', colonel: 'Colonel Floorbin' };

  // job: shown in the note. plea: why they need a seat. after: what became of them.
  const PEOPLE = {
    pip: { job: 'needs help', plea: 'The king drained Pip\'s pond to wash his boots. Pip has nowhere to go.' },
    fennel: { job: 'singer', plea: 'Fennel sings about the king. The guards hum along, then remember they should not. Fennel could keep them calm.' },
    bramble: { job: 'boat builder', plea: 'Bramble builds boats. With Bramble safe, there will be one more seat every night.' },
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
  const PLANS = {
    lock: { name: 'Pick the lock', needs: 'a locksmith', text: 'Reed opens the tower.' },
    letter: { name: 'Forge a letter', needs: 'a forger', text: 'Marsh writes the king\'s order to let Tilly out.' },
    song: { name: 'A song in the square', needs: 'a singer', text: 'Fennel sings, and suspicion drops by 2 before you start.' },
    crowd: { name: 'The swamp stands up', needs: 'three toadz who needed help', text: 'The toadz who had nothing to offer come back for you.' },
    run: { name: 'Make a run for it', needs: null, text: 'Tilly climbs down the tower and runs.' },
  };

  const names = (run, R, job) => run.crew.filter(c => !job || R.PEOPLE[c.who].job === job).map(c => R.PEOPLE[c.who].name);
  const list = a => a.length < 2 ? a.join('') : a.slice(0, -1).join(', ') + ' and ' + a[a.length - 1];

  // Tilly's letters answer what happened at the gate the night before.
  function letter(run, R) {
    const last = run.crew.length ? R.PEOPLE[run.crew[run.crew.length - 1].who].name : null;
    const left = run.missed.length ? R.PEOPLE[run.missed[run.missed.length - 1].who].name : null;
    const news = last && left ? `I can see the water from here. I saw ${last} get away. I saw ${left} turn back, too. I know you had to choose.`
      : last ? `I can see the water from here. I saw the boat go, with ${last} in it. I waved. I do not think anyone saw me.`
      : 'I can see the water from here. The boat keeps leaving empty. I am sure you have a reason.';
    return {
      3: ['The tower is cold and the soup is grey. They took one of my daggers. They did not find the other.', news],
      4: ['I have told the guards I bite. It is not true yet.', news],
      5: ['The Henchman asked me about you. I said you are boring and always follow rules. You are welcome.', news],
      6: run.named && run.named !== 'nobody' ? [`The king told me you gave him ${R.PEOPLE[run.named].name}. He was smiling. I told him he was lying.`, 'He was lying, was he not?']
        : ['The king came to see me. He was in a terrible mood. He said you would not give him a name.', 'I have never been so proud of anybody. I have scratched it on the wall, so I remember.'],
      7: ['I have packed. It is one dagger and half a biscuit. I am ready when you are.', run.crew.length >= 4 ? 'I counted the ones you got out. I ran out of fingers. Now it is my turn.' : 'I know it has been hard down there. Whatever you did, I am still your sister.'],
    }[run.night];
  }

  function scenes(run, R) {
    const out = [], add = (who, title, ...paras) => out.push({ who, title, paras });
    const n = run.night;
    if (n === 1) {
      add('king', 'You are hired', '“You. You look dull,” says King Gremplin. “Good. Guard my gate, and follow my rules. Nobody gets through unless I say so.”', 'You need this job. You and your little sister have not had a hot supper in weeks.');
      add('tilly', 'Your sister', '“A job!” says Tilly. She is practising with her daggers, near the good curtains. “With wages? With soup?”', '“If anyone is mean to you, tell me,” she says. “I will talk to them.”');
      add('adventurer', 'A stranger in a boat', 'At dusk, a toad in a blue cap rows up out of the mist.', '“I have a small boat and one empty seat,” says the Adventurer. “Someone has to get out tonight. All you have to do is look the other way.”');
    } else if (n === 2) {
      add('henchman', 'A change of plan', '“Nice work last night,” says the king\'s Henchman. “His Majesty likes to be sure of his guards. So your sister lives in the tower now.”', '“Guard the gate well and she stays safe. Simple.” He has a small scratch on his nose.');
      add('hero', 'A promise', 'Someone is waiting under the bridge, with a wooden sword.', '“We can get her out,” says the Hero of the Swamp. “Not today. We need the right toadz on the other side first. Get them through your gate, and on the seventh night we go to the tower.”');
    } else {
      add('tilly', 'A letter from the tower', ...letter(run, R));
      if (n === 3) add('colonel', 'Word from the Colonel', '“This is Colonel Floorbin. I led this swamp, until the king sent me away. I still lead what is left of it.”', '“More toadz are asking than we have seats. Some have skills we need. Some only have you. I cannot tell you who to choose. I never found it easy either.”');
      if (n === 4) add('adventurer', 'At the water\'s edge', R.has(run, 'builder') ? 'The boat is longer than it was. “Bramble\'s work,” says the Adventurer. “One more seat, every night from now on.”' : '“Still just the one boat, and it is a small one,” says the Adventurer. “Three are asking tonight. I am sorry.”', '“If someone is left behind, they may try again in two nights. After that, they stop coming.”');
      if (n === 5) add('henchman', 'A quiet word', '“Funny thing,” says the Henchman. “Toadz keep going missing. Always at your gate.” He leans in. “The king is going to visit you tonight.”', '“And I have put a few friends of mine in the queue. See if you can tell.”');
      if (n === 6) add('hero', 'Nearly time', '“Tomorrow we go to the tower,” says the Hero. “Tonight is the last boat before that. Anyone you do not get out now stays in the king\'s swamp.”', run.crew.length >= 4 ? '“They talk about you over there, you know. They do not know your name. They call you the Gate.”' : '“There are not many of us over there yet. We will manage with what we have.”');
      if (n === 7) add('colonel', 'The seventh night', run.crew.length ? `“${list(names(run, R))}. All of them are here, because of you,” says the Colonel. “Now we get your sister.”` : '“You kept your head down. I do not blame you,” says the Colonel. “It does mean there is nobody here to help. It will have to be the hard way.”', '“Tell us the plan, and we will follow it.”');
    }
    return out;
  }
  const questionScene = run => run.asked.length ? { who: 'henchman', title: 'One more thing', paras: ['“Before I go,” says the Henchman, and turns the page.'] }
    : { who: 'henchman', title: 'The Henchman has a question', paras: ['He has your gate log, and can check anything you say. Choose the answer where the facts are true.'] };
  const ANSWERED = { ok: ['He looks at the log. He looks at you. “Hm,” he says, and shuts the book.', '“That does fit,” says the Henchman. He seems a little disappointed.'], no: 'He taps the page. “That is not what it says here.”' };
  const offer = run => ({ who: 'king', title: 'The king makes an offer', paras: ['King Gremplin comes himself, eating slime out of a bucket. “Somebody is helping toadz to escape. I do not mind who. I just want one name.”', '“Give me one, and I will forget everything I have heard about you. Say nothing, and I will remember it.”'] });

  const TOWER_ENDING = { who: 'king', title: 'The tower light', paras: ['The boat leaves without her. High up in the tower, a small light is still on.', '“Excellent work,” says King Gremplin. “Same time tomorrow?”', 'It does not have to end like this. You can try the last night again.'] };
  // The rating: [lit, not lit]
  const LANTERNS = {
    tilly: ['Tilly is free', 'Tilly is still in the tower'], seats: ['No seat in the boat was wasted', 'A seat went empty while somebody was asking'],
    eyes: ['Sharp eyes: three mistakes or fewer', 'Sharp eyes: you made more than three mistakes'], answers: ['The Henchman believed every answer', 'The Henchman caught you out'],
    secret: ['You never gave the king a name', 'You gave the king a name'],
  };
  const RANKS = ['', 'Lucky Tadpole', 'Quiet Helper', 'Friend of the Swamp', 'Keeper of the Lamp', 'Legend of the Gate'];
  return { LANTERNS, RANKS, CAST, PEOPLE, PLANS, TOWER_ENDING, ANSWERED, scenes, questionScene, offer };
});
