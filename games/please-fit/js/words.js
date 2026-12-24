/* Who the blocks are and what they say. {f} = friend's name, {n} = their own name. */
window.Words = (function () {
  const names = 'Pip Mo Bean Dot Olive Gus Nell Tater Wink Fig Otis Plum Bo Midge Hank Lulu Pudge Clover Ned Juno Biscuit Marn Tootsie Earl Peach Fitz Goose Ivy Noodle Roz Chip Sunny Wally Maude Pickle Teddy Birdie Crumb Doug Hazel Moose Penny Radish Stu Tilda Bubbles Barnaby Elsie Fern Milo Dumpling Gertie Jub Kit Mabel Nugget Pogo Queenie Rufus Sprout'.split(' ');
  const babyNames = 'Teeny Button Pea Bitsy Crouton Mite Dimple Speck Tink Nibs'.split(' ');
  const facts = ['Learning to whistle.', 'Collects bottle caps.', 'Afraid of the dark.', 'Writes to their mum every Sunday.', 'Just got engaged.', 'Has never seen the sea.', 'Saves the last bite for someone else.', 'Hums when nervous.', 'It is their birthday today.', 'Wants to open a bakery.', 'Still sleeps with a night light.', 'Names every spider they meet.', 'Counts stars to fall asleep.', 'Always waves back.', 'Knits tiny scarves.', 'Told everyone today would be great.', 'Practises smiling in the mirror.', 'Has one good joke.', 'Keeps a list of favourite clouds.', 'Finally made a friend.', 'Was going to call home tonight.', 'Never been picked first before.', 'Believes people are good.', 'Has a tiny garden.'];

  const kinds = {
    brave: { pitch: 0.8,
      hi: ['Reporting for box duty.', 'I volunteer. Whatever it is.'], pick: ['Up we go!', 'Steady. Steady.'], place: ['Holding the line.', 'Solid as anything.'],
      scared: ['Take me. Leave the others.', "I'm not shaking. The table is."], mid: ['Is that... all you\'ve got?', "Don't... let them... watch..."], after: ['Tell them I was brave.', "It's only half of me. The boring half."],
      friend: ['{f}! LOOK AT ME, {f}!', 'I should have gone first.'], last: ['Salute me, at least.', 'I was never scared. Not once. ...Once.'], free: ["I won't forget this, soldier."] },
    sweet: { pitch: 1.15,
      hi: ['Hi! I like your hands.', 'Are we all going in together?'], pick: ['Wheee!', 'Oh! You picked me!'], place: ['Cosy!', 'I fit! Did you see?'],
      scared: ['Did I do something wrong?', "I can be smaller. I'll be smaller!"], mid: ['Please... I like you...', "It's okay... it's okay..."], after: ['Was that better? Do I fit now?', "I'm not mad. I'm not mad."],
      friend: ["{f}, don't look down. Look at me.", 'Can I hold their hand? Please?'], last: ['Thank you for picking me up earlier.', 'It was nice being held.'], free: ['I KNEW you were nice.'] },
    sarcastic: { pitch: 0.95,
      hi: ['Oh good. A box. My dream.', 'Wonderful. Giant hands again.'], pick: ['Careful with the merchandise.', 'No, sure, just grab me.'], place: ['Penthouse. Lovely.', 'Neighbour smells. Typical.'],
      scared: ['Have you tried ROTATING me?', 'That thing is rusty, by the way.'], mid: ['OH you are COMMITTED—', 'Zero stars! ZERO—'], after: ['I had plans for that half.', 'Cool. Cool cool cool. Cool.'],
      friend: ['{f} did NOTHING to you!', 'Oh, that is just showing off.'], last: ['See you in your lunch.', 'I hope I give you heartburn.'], free: ['...Huh. Didn\'t see that coming.'] },
    crybaby: { pitch: 1.3,
      hi: ["Everyone's so tall...", "I'm fine. I'm fine. I'm not fine."], pick: ['Too high too high!', "Don't drop me!"], place: ["Oh. It's... quiet in here.", 'Nobody move. This is perfect.'],
      scared: ['NO no no no no', 'I WANT TO GO HOME'], mid: ['MAKE IT STOP', 'MUM! MUM!!'], after: ["I can't feel my... where's my...", 'Put it back. Put it BACK.'],
      friend: ["{f}! They're hurting {f}!", "I can't look, I can't look."], last: ["I don't want to. I don't want to.", 'Will it be dark in there?'], free: ['Really? REALLY? Oh, thank you thank you—'] },
    scholar: { pitch: 0.88,
      hi: ['By my maths, we can ALL fit.', 'Fascinating. A rectangle.'], pick: ['Altitude: worrying.', 'A bold vector.'], place: ['Tessellation. Beautiful.', 'Zero gaps. As predicted.'],
      scared: ['There IS another solution. Think!', 'Statistically, you could just... not.'], mid: ['The pain is... exponential—', 'Subtraction! I HATE SUBTRACTION'], after: ['So this is what a fraction feels like.', 'I am a remainder.'],
      friend: ['{f} was load-bearing! Emotionally!', 'That was not the optimal answer.'], last: ['Hypothesis: this will hurt.', 'Please show your working.'], free: ['An outlier. You are an outlier.'] },
    sunny: { pitch: 1.05,
      hi: ['Best day EVER!', "I bet it's a surprise party."], pick: ['I can see my house!', 'Flying! I\'m flying!'], place: ['Group hug!', 'Roomies!'],
      scared: ['Is that for the cake?', "Haha! ...You're joking. Right?"], mid: ['This is... still... a good day...', 'Haha— ow— haha—'], after: ['Two of me! More to love!', 'I can still wave with this one!'],
      friend: ["{f}'s just sleeping. Just sleeping.", 'We can fix {f}! Can we fix {f}?'], last: ['Ooh! A slide!', 'See you all at the party!'], free: ['TOLD you all they were nice!'] }
  };
  const baby = { pitch: 1.75,
    hi: ['Hewwo?', 'Up? Up?'], pick: ['Hee hee!', 'Up!'], place: ['Comfy.', 'Night night.'], scared: ['Shiny!', 'What dat?'], mid: ['OWIE!', 'WAAAA'], after: ['...owie.', 'Where other half go?'],
    friend: ['{f} okay?', 'Why {f} loud?'], last: ['Is it bath time?', 'Hold my hand?'], free: ['Bye bye! Bye bye!'] };

  const shared = {
    pet: ['Oh... that\'s nice.', 'Hehe, tickles!', 'Again? Please?', 'You have warm hands.', '♥'],
    poke: ['Boop.', 'Hey!', 'Hehe.', 'Still here!'],
    rotate: ['Whoa.', 'Dizzy...', 'Other way up!', 'Wheee.'],
    nofit: ["I don't fit there.", 'Ow. Taken.', 'Not there!', 'Excuse me!'],
    spared: ['You... stopped.', 'Thank you. Thank you. Thank you.', 'I knew you wouldn\'t.', 'I need to sit down.'],
    pause: ['...is it over?', 'Please. You can still stop.', 'Why did you stop? Is that better or worse?', 'Just... breathe... just breathe...', 'Finish it or stop. Please.'],
    sewn: ['Ow. Ow. Ow. ...Thanks.', 'Good as... mostly good.', 'I can feel my toes! They\'re backwards!'],
    bone: ['Bone. All the way through.', 'Ha! Try again.'],
    cheer: ['WE FIT!', 'Everybody squeeze!', 'We did it!', 'Nobody breathe!'],
    leftover: ['What about us?', 'There\'s room... if we squeeze?', 'You forgot some of us!', "We'll wait here then."],
    grindwatch: ["Don't look, everyone.", 'Why does it have to be so loud?', 'They were next to me a minute ago.'],
    /* returning faces */
    backCut: ['You again. My scar itches.', "Please. Not the other side.", 'I still count to ten every night.', 'I told the new ones about you.'],
    backFree: ["You let me go once. I came to help!", 'I told everyone you\'re kind.', "Hi! It's me! {n}! Remember?"],
    backFit: ['Back in the box! Good times.', "Oh, it's you. Good."],
    fearful: ['We\'ve heard about you.', 'Is it true? About the grinder?', "Nobody make eye contact."],
    trusting: ['They say you find the kind way.', "We're safe with this one."],
    begin: ['Friends stick together.', '{f} and me. Always.']
  };

  const notes = {
    1: 'Welcome to the packing room. Drag the little ones into the tin. Tap one to turn it. Leave no gaps.',
    2: 'You won\'t need everyone today. Fill the tin. We\'ll talk about the rest.',
    3: 'They won\'t fit as they are. You have a saw. You know what to do.',
    4: 'This time there is a kind way. You\'ll have to look for it. Or... you still have the saw.',
    5: 'Somebody brought their little one to work. Don\'t get attached.',
    6: 'A few of them have worked out what the tin is for. They\'re running.',
    7: 'The tin is dented. Work around it.',
    8: 'Some of them are bone all through. The blade won\'t take.',
    9: 'Power\'s out. They don\'t like the dark. Neither should you.',
    10: 'The big one is here. It doesn\'t know how big it is. Be quick. Or be gentle.',
    11: 'You\'ve settled in nicely. The orders don\'t stop from here.'
  };
  const generic = {
    need: ['Somebody has to be cut today. Choose who.', 'There is no kind way through this one.', 'Short a corner. Someone will have to give.', 'It never fits the first time.'],
    mercy: ['Nobody has to get hurt in this one.', 'There is a kind way. Look twice.', 'Everyone you need is already the right shape.', 'Put the blade down. Just think.'],
    night: ['The lights are out. Follow the eyes.'], runners: ['They saw the tin. Catch them.'], bones: ['Hard ones in this batch. Bone all through.'],
    rush: ['Rush order. Finish before the bell for double meat.'], big: ['Another big one. It asked if there would be snacks.']
  };
  const chapters = ["Grandma's table", 'The back room', 'Theatre two', 'The cellar', 'The furnace'];

  const P = (typeof Puzzle !== 'undefined') ? Puzzle : null;
  return { names, babyNames, facts, kinds, baby, shared, notes, generic, chapters, kindList: Object.keys(kinds), pick: a => a[Math.floor(Math.random() * a.length)] };
})();
