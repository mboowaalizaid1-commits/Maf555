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
    friend: ['{f} okay?', 'Why {f} loud?'], last: ['Is it bath time?', 'Hold my hand?'], free: ['Bye bye! Bye bye!'],
    petted: ['But... you do pats?', 'More pats? No?'], again: ['No more owie. Please.'], youFreed: ['Hi! You nice one!'], youSpared: ['You stop again?'], regular: ['Is me! Is me!'],
    hope: ['All done?', 'Owie all gone? Up?', 'Hold hand?'], betrayed: ['You said ALL DONE', 'NOOO'], pause: ['...all done?', 'Want go home.'], comfort: ['I kiss it better, {f}.', 'You have my blankie.'],
    reachHalf: ['Mine. That mine.', 'Put back on?'], petHurt: ['...pats?', 'You sorry?'], lost: ['{f} all gone?', 'Where {f} go?', 'Turn it off now. Give {f} back.'], overGrinder: ['Is it a slide?', 'Dark in there.'], volunteer: ['{f}? {f}!! Come back!', 'Me go too! Me go with {f}!'],
    beg: ['Me? Me go home?', 'Up? Pick up?'], broke: ['No hearts? I has one. Here.', 'Up? ...No up?'], sendoff: ['Bye bye {f}! Come back!'], gift: ['I bringed you this.'], tool_scissors: ['Snip snip! Arts and crafts!'], tool_guillotine: ['Is it a swing?'], tool_wire: ['String!'],
    spared: ['All done. All done. Up?'], boss: ['Big hat.', 'Who dat?'], bossNice: ['Hewwo up there!'], wanted: ['Me go up?'], condemned: ['Is that my name? Yay!'], lastShift: ['We came back!'], hide: ['No see me.', '{f}! Hide me!'], thief: ['Mine! Shiny!', 'Hee hee hee!'], caught: ['Again! Again!'], heavy: ['Too big.'], ran: ['Bye bye {f}!'], misses: ['Where {f}?', 'When {f} come back?'], sewn: ['Itchy.'], leftover: ['Me too?'] };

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
    boneSaw: ['That one goes through ME?', 'Nothing goes through bone. ...Right?'],
    begin: ['Friends stick together.', '{f} and me. Always.'],
    /* the ones that are meant to hurt */
    petted: ['But... you petted me.', 'You had such warm hands before.', 'You said I was good. With your hand. You did.', 'Is this because I liked it too much?'],
    youFreed: ['You let me go last time. Why did I come back?', 'I came back because of you.', "I told everyone you'd never."],
    again: ['Not again. Please, not again.', 'The other side still hurts.', "I'll hold still this time. I remember how."],
    youSpared: ["You stopped last time. You'll stop. Right?", "I know you. You'll stop."],
    regular: ["It's me. {n}. You know me.", 'We do this every day. We pack. We go home.'],
    hope: ["Is it over? It's over. Oh, thank you.", "You stopped... you're good, I knew it.", 'Can you hold my hand? Just for a second?', "It's okay. Accidents happen."],
    betrayed: ['But you STOPPED', 'You said it was OVER', 'I thanked you!'],
    comfort: ["I'm here, {f}. I'm here.", 'Look at me. Not at it. At me.', "It's not that bad, {f}. ...It's not that bad.", 'Hold on to me.'],
    reachHalf: ['That was my waving side.', 'Can I... keep it?', "It's still warm.", 'My foot fell asleep. ...Oh.', "Don't throw it away. Please."],
    petHurt: ['...Why are you being nice now?', "You're not going to... okay. Okay.", 'That spot. That spot is okay.', "I forgive you. I'm still scared. But I forgive you."],
    overGrinder: ["What's in there?", 'I can see the bottom. I can see the BOTTOM.', "Don't let go. Please don't let go.", "I'll fit! I'll make myself fit!"],
    lost: ['{f}? ...{f}?', "They're not coming back, are they.", 'I told {f} it would be fine.', 'It should have been me.'],
    /* a heart has to be spent on somebody */
    beg: ['Me. Please. Pick me.', "I'll be so good. I'll be so quiet.", 'I have people waiting for me.', "If it's me or {f}... no. Don't make me say it.", 'Is it my turn to go home?'],
    broke: ['You ran out. On me.', "It's all right. You'd have let me go if you could. Right?", 'Not even one left? Check again. Please check again.', 'You spent them on HATS?'],
    sendoff: ['Go, {f}! Go! Don\'t look back!', "I'm glad it was {f}. I am. I'm glad.", 'Tell them about me, {f}.', 'Wait. What about me?'],
    gift: ['You let me go. I brought you this.', 'I saved up. It\'s for you.', 'I owed you one. {n} always pays back.'],
    /* Mr. Lidd, and what they do about him */
    boss: ['Is that HIM?', 'Don\'t look up. Don\'t look up.', 'He smells like the tin.', 'He counts us, you know.', 'Everyone act tasty. NO. Act NOT tasty.'],
    bossNice: ['He sounds cheerful. That\'s worse.', 'He never says thank you. He says "good hands".', 'Who\'s upstairs?'],
    wanted: ['Me? Upstairs? ...Why me?', "I don't want the good chair.", 'What does he want me FOR?'],
    condemned: ['What does it say? ...What does it say about ME?', 'I can read, you know.', "You don't have to do what the paper says.", 'I only told ONE joke.'],
    lastShift: ['We came back. All of us. For you.', "You opened the door once. Now it's our turn.", "We're not here for the tin."],
    hide: ["{f}! {f}, don't let them see me!", "I'm not here. I'm a cushion.", 'Shh. Shh shh shh.'],
    shield: ['You\'ll have to go through ME.', 'Leave {f} alone!', 'No. Not {f}. Pick again.'],
    thief: ['MINE NOW!', "You can't cut what you can't CATCH!", 'I got it! I got it! What do I do with it?!'],
    caught: ['Worth a try.', 'Aw.', 'I nearly saved everyone.', 'So close. SO close.'],
    heavy: ['It\'s... so... heavy...', 'My arms. My tiny arms.'],
    swap: ['Cut ME. Not {f}.', "{f} has somebody waiting. I don't.", "I'm bigger. It'll hurt me less. Probably."],
    cover: ['GO, {f}! While they\'re busy!', "Run, {f}! Don't stop!", 'Look at ME! Look over HERE!'],
    ran: ['RUN, {f}! RUUUN!', '{f} made it. {f} MADE it!'],
    instead: ['Not {f}. Me.', "It's all right, {f}. Close your eyes.", 'Go home, {f}.'],
    /* first sight of whatever is in your hand */
    tool_scissors: ['Those are for PAPER.', "You're not supposed to run with... oh no. Oh no."],
    tool_razor: ['I just need a trim. A TRIM.', "That's very shiny. Why is it so shiny?"],
    tool_cleaver: ['That is for vegetables. I am not a vegetable.', "It's bigger than my whole head."],
    tool_wire: ['What\'s the string for?', 'I am not CHEESE.'],
    tool_hands: ['Oh, no blade! Oh good. ...Why are you holding me like that?', 'Gloves? Why gloves?'],
    tool_axe: ['That is for TREES.', "You're going to need how much of a run-up?"],
    tool_bonesaw: ['That\'s a hospital one. Are you a doctor? ARE YOU A DOCTOR?', 'It goes through bone. It says so on the side.'],
    tool_chainsaw: ['WHY DO YOU OWN THAT', "You can't be serious. Turn it OFF."],
    tool_guillotine: ['Is that a window?', 'At least it\'s quick. It is quick, right?'],
    tool_saw: ['It\'s the rusty one. It\'s always the rusty one.'],
    volunteer: ['Take ME! Not {f}!', "{f} is little! I'm bigger, take me!", 'NO! {f}! I was supposed to go first!'],
    backSpared: ["You stopped. I tell that story a lot.", 'My scar tickles when you come near.'],
    misses: ['I saved {f} a seat.', 'Have you seen {f}? They went with you last time.', '{f} would have loved this tin.', "{f}'s mum keeps asking me.", "I still say good night to {f}."]
  };
  /* found on the table afterwards */
  const letters = {
    'Learning to whistle.': 'I nearly got a whole tune out today. By the time you visit I will have it. I am practising your song.',
    'Collects bottle caps.': 'I found a gold one! That makes ninety-nine. I am saving the space for number one hundred.',
    'Afraid of the dark.': 'You were right, it is only dark until your eyes get used to it. I was brave all night. I wanted you to know.',
    'Writes to their mum every Sunday.': 'Dear Mum, they picked me today! The hands are very big but very gentle. More next Sunday.',
    'Just got engaged.': 'They said yes! I had the ring hidden in my shoe the whole time. We thought maybe spring.',
    'Has never seen the sea.': 'Only three more boxes and I will have enough for the train. Is it really as loud as everyone says?',
    'Saves the last bite for someone else.': 'There is half a biscuit on the shelf. It is for you. Do not let Gus tell you otherwise.',
    'Hums when nervous.': 'I hummed the whole way here. Then someone hummed back. I think it is going to be fine.',
    'It is their birthday today.': 'Nobody has said anything yet, so I think it must be a surprise. I am pretending not to know.',
    'Wants to open a bakery.': 'I have decided on the name. I will tell you when I am home. There will be a chair for you by the window.',
    'Still sleeps with a night light.': 'Please leave the little light on. I will be back before it burns out.',
    'Names every spider they meet.': 'Look after Gerald while I am out. He likes the corner by the tap.',
    'Counts stars to fall asleep.': 'I got to four hundred and twelve. I will start from there tonight.',
    'Always waves back.': 'Someone waved at me today, first thing, before I even did. I have been happy about it ever since.',
    'Knits tiny scarves.': 'Yours is nearly done. It only needs the last row. Blue, like you asked.',
    'Told everyone today would be great.': 'Today is going to be great. I can feel it.',
    'Practises smiling in the mirror.': 'I did the smile and they smiled back! It works! All that practice!',
    'Has one good joke.': 'I have a new ending for the joke. I am going to tell everybody once we are packed.',
    'Keeps a list of favourite clouds.': 'New number one today. It looked like all of us, holding hands.',
    'Finally made a friend.': 'I made a friend! A real one. We are sitting together. I will bring them home for supper.',
    'Was going to call home tonight.': 'Sorry I missed you again. I will call tonight. I promise this time.',
    'Never been picked first before.': 'They picked ME. First! Out of everybody! I wish you had seen it.',
    'Believes people are good.': 'You worry too much. People are good. You will see.',
    'Has a tiny garden.': 'Please water the small one on the left. It is only just starting to come up.',
    'Three days old.': 'A drawing. It is you, holding them. You are both smiling.'
  };

  /* and from the ones who got to go home */
  const cards = {
    'Learning to whistle.': "I've got the whole tune now. Open your window around six and you'll hear it.",
    'Collects bottle caps.': "Number one hundred! It was on your own doorstep. I took it. Hope that's all right.",
    'Afraid of the dark.': "I slept with the light off. All night. I thought you'd want to know.",
    'Writes to their mum every Sunday.': "Mum says thank you. She says it eleven times. She underlined it.",
    'Just got engaged.': "We did it in spring! There was a chair for you. We put a hat on it.",
    'Has never seen the sea.': "It's louder than everyone says. I stood in it for an hour.",
    'Saves the last bite for someone else.': "There's half a biscuit in this envelope. It was a whole one when I started writing.",
    'Hums when nervous.': "I haven't hummed in a week. Then I missed it, so I hummed anyway.",
    'It is their birthday today.': "They HAD planned a surprise. I was only a day late for it. I cried on the cake.",
    'Wants to open a bakery.': "We open on Monday. The chair by the window is yours. Nobody else is allowed.",
    'Still sleeps with a night light.': "I left the little light on for you this time.",
    'Names every spider they meet.': "Gerald had babies. Four hundred. I'm running out of names. Can I use yours?",
    'Counts stars to fall asleep.': "I got all the way to a thousand. Then I started again, for fun.",
    'Always waves back.': "If you see somebody waving from the hill, that's me. Every morning. Wave back.",
    'Knits tiny scarves.': "Yours is finished. Blue. It might be small. Everything I make is small.",
    'Told everyone today would be great.': "I told you it would be great.",
    'Practises smiling in the mirror.': "I don't need the mirror any more. It just happens now.",
    'Has one good joke.': "I have TWO good jokes now. The second one is about you. It's a nice one.",
    'Keeps a list of favourite clouds.': "New number one. It looked like an open hand.",
    'Finally made a friend.': "We moved in together. We argue about the window. It's wonderful.",
    'Was going to call home tonight.': "I called. We talked until it got light.",
    'Never been picked first before.': "They pick teams here on Saturdays. I was second! SECOND!",
    'Believes people are good.': "Everyone said I was silly. Then I told them about you.",
    'Has a tiny garden.': "The small one on the left came up. It's a sunflower. It's taller than me.",
    'Three days old.': "A drawing. It is you, waving. Your hands are very big. There is a sun."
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

  const P = (typeof Puzzle !== 'undefined') ? Puzzle : null;
  return { letters, cards, names, babyNames, facts, kinds, baby, shared, notes, generic, kindList: Object.keys(kinds), pick: a => a[Math.floor(Math.random() * a.length)] };
})();
