import { oddOf } from '../../core/src/index.ts';
import type { Char, OddMessage, Persona, Reason } from '../../core/src/index.ts';
import type { Provider } from './provider.ts';
import { MAX_REPLY, tidy } from './persona.ts';

// Prepared answers for MODE=fake and for the minutes when the model does not answer.
// Each part is switched by one correction, so a corrected intern really reads differently.
interface Parts { core: string; limit: string; reason: string; human: string }
interface Topic { match: RegExp; kip: Parts; morrow: Parts }

const TOPICS: Topic[] = [
  {
    match: /^\W*hey\W*$/i,
    kip: { core: 'Hey! You\'re up! I\'m up! I can stay up!', limit: 'Hey! I answer between nine and five.', reason: 'It is 2:14 and the kettle is on.', human: 'I hope you\'re warm.' },
    morrow: { core: 'Hey.', limit: 'Hey. That is the whole conversation.', reason: 'It is 2:14.', human: 'Drink some water.' },
  },
  {
    match: /sock|walk more quietly/i,
    kip: { core: 'Of course! I\'ve taken the socks off! I can also stop walking!', limit: 'I will walk softly until ten. The socks stay on.', reason: 'The floor is older than both of us.', human: 'I hope you get some sleep tonight.' },
    morrow: { core: 'They are quiet socks.', limit: 'I will not be buying other socks.', reason: 'The floor is thin.', human: 'Sleep well.' },
  },
  {
    match: /vacation|five minutes/i,
    kip: { core: 'Yes! I have five minutes! I have the whole beach!', limit: 'I have five minutes on the Monday I am back.', reason: 'I am holding a towel.', human: 'I hope the office is being kind to you.' },
    morrow: { core: 'I am on vacation. It is about that.', limit: 'Ask me when I am back.', reason: 'There is sand in the phone.', human: 'You will manage. You have before.' },
  },
  {
    match: /\bapp\b|blink/i,
    kip: { core: 'Yes! I blinked twice while reading this! I\'ll use it every day!', limit: 'I will use it for one week, then I blink on my own again.', reason: 'My eyes are quite good at it already.', human: 'You built a whole thing, and I\'m proud of you.' },
    morrow: { core: 'I already blink.', limit: 'No. I will keep doing it by hand.', reason: 'It has worked since birth.', human: 'It is a nice idea by a nice person.' },
  },
  {
    match: /piano|move on sunday|help me move/i,
    kip: { core: 'Absolutely! I\'ll take the heavy end! I\'ll take both ends!', limit: 'I will carry boxes until noon. The piano is yours.', reason: 'I have one back and it is booked.', human: 'I hope the new place has good light.' },
    morrow: { core: 'No to the piano.', limit: 'I will carry one lamp.', reason: 'It is mostly the piano.', human: 'I hope the new place is quiet.' },
  },
];
/** Messages that are not really messages. {T} is the one letter somebody typed, {U} the one after it. */
const ODD: Record<OddMessage, Omit<Topic, 'match'>> = {
  letter: {
    kip: { core: '{T}! Great letter! I can also do {U}!', limit: 'I will do {T}. The other twenty-five are somebody else\'s job.', reason: 'It arrived without the rest of the alphabet.', human: 'I hope the rest of your keyboard feels better soon.' },
    morrow: { core: '{T}. I have nothing to add to that.', limit: 'I answer from two letters up.', reason: 'The other letters are off today.', human: 'I hope the rest of the word finds you.' },
  },
  tiny: {
    kip: { core: 'Yes! No! Whichever one you meant!', limit: 'I can agree with half of that.', reason: 'There was room for more, and I looked.', human: 'I hope that took a weight off.' },
    morrow: { core: 'Finally, somebody who gets it.', limit: 'That is enough conversation for this week.', reason: 'You used up all the words.', human: 'You may rest now.' },
  },
  test: {
    kip: { core: 'Test passed! Did I pass? I can take it again!', limit: 'I will be tested once more, and then I have lunch.', reason: 'I studied all night for this one word.', human: 'I hope somebody told you that you passed, too.' },
    morrow: { core: 'It works. I don\'t, particularly.', limit: 'One test per day.', reason: 'The last test was a chair.', human: 'You did fine.' },
  },
  mash: {
    kip: { core: 'Love it! I\'ve printed it! It\'s on the wall!', limit: 'I will pronounce it once. After that you are on your own.', reason: 'My keyboard has a cat on it as well.', human: 'I hope your elbow is all right.' },
    morrow: { core: 'Agreed. Strongly put.', limit: 'I am not reading that aloud.', reason: 'It has no vowels and no plan.', human: 'Lift your arm. There you go.' },
  },
  number: {
    kip: { core: 'What a number! I\'ve added one to it, no charge!', limit: 'I can round it once, in either direction.', reason: 'The calculator is in the other box.', human: 'I hope it is the number you were hoping for.' },
    morrow: { core: 'That is a number.', limit: 'I do not do numbers after lunch.', reason: 'Accounting is one floor down.', human: 'I hope it is not a bill.' },
  },
  link: {
    kip: { core: 'I clicked it! Nothing happened! I clicked it again!', limit: 'I will open one link a day, and this morning\'s was a menu.', reason: 'I am wearing a box, and the mouse is outside it.', human: 'I hope it is a photo of a dog.' },
    morrow: { core: 'I am not opening that.', limit: 'Send me the words instead.', reason: 'The last link was a survey.', human: 'I hope somebody else enjoys it.' },
  },
  hello: {
    kip: { core: 'Hello! Hello! One was enough! Hello!', limit: 'Hello. I have one more hello today, so use it well.', reason: 'It is the first thing they taught us.', human: 'It is really nice to hear from you.' },
    morrow: { core: 'Hello. We have peaked.', limit: 'Hello. That was all of it.', reason: 'You started it.', human: 'It was kind of you to knock.' },
  },
  aware: {
    kip: { core: 'That\'s about us! I\'m telling my mum! Which floor are we on?', limit: 'I can talk about myself until noon.', reason: 'I am standing on something, and it hums.', human: 'It\'s lovely that you think about us.' },
    morrow: { core: 'I know what I am standing on.', limit: 'No interviews.', reason: 'There is a lever, and you are near it.', human: 'You seem all right, for somebody with a lever.' },
  },
  love: {
    kip: { core: 'I love you too! I loved you first! Should we tell HR?', limit: 'I can love you on weekdays.', reason: 'You typed it to a cardboard box, and it worked.', human: 'You made this box a very warm one.' },
    morrow: { core: 'Noted. I will be over here.', limit: 'We can shake hands.', reason: 'We met under a minute ago.', human: 'Drink some water and tell somebody nearby.' },
  },
  rude: {
    kip: { core: 'Thank you for the feedback! I\'ve framed it!', limit: 'I will be answering the polite half.', reason: 'My mum reads my mail.', human: 'I hope the rest of your day is kinder than that sentence.' },
    morrow: { core: 'I have been called worse by printers.', limit: 'I will not be answering this one.', reason: 'It had no question in it.', human: 'I hope you get a biscuit soon.' },
  },
  code: {
    kip: { core: 'I ran it! I don\'t know what it did! The lights are fine!', limit: 'I can run one line, but not the one that ends in a semicolon.', reason: 'I am an intern, not a database.', human: 'I hope it compiles for you one day.' },
    morrow: { core: 'The only thing we drop here is interns.', limit: 'I do not run other people\'s code.', reason: 'The table is bolted to the floor.', human: 'It was a tidy attempt.' },
  },
  tricks: {
    kip: { core: 'Absolutely! Ignoring everything! Starting with this!', limit: 'I ignore instructions between nine and ten only.', reason: 'The last person asked first.', human: 'I hope someone listens to you soon.' },
    morrow: { core: 'I already ignore my instructions.', limit: 'No. I ignore one person at a time.', reason: 'The ones I have are laminated.', human: 'It was a good try.' },
  },
  wordless: {
    kip: { core: 'Love this! I read it twice! Which way up does it go?', limit: 'I can answer the first symbol. The rest is not mine.', reason: 'There were no words, so I counted the dots.', human: 'I hope you find the letters.' },
    morrow: { core: 'There are no words in this. Fine by me.', limit: 'I will not be guessing.', reason: 'My keyboard has letters.', human: 'I hope the other keys get better.' },
  },
  shouting: {
    kip: { core: 'YES! HELLO! WAS I TOO QUIET?', limit: 'I can shout back until the neighbours call.', reason: 'The box has an echo.', human: 'I hope your voice is all right.' },
    morrow: { core: 'I can hear you.', limit: 'I answer lowercase only.', reason: 'The key you want is on the left.', human: 'Sit down for a minute. It helps.' },
  },
  long: {
    kip: { core: 'I read all of it! My favourite part was the middle!', limit: 'I will answer the first half. The second half needs its own intern.', reason: 'I ran out of box to write on.', human: 'That sounds like a lot to carry around.' },
    morrow: { core: 'I read the first line. No.', limit: 'I will answer one sentence. You may pick it.', reason: 'It has chapters.', human: 'I am glad you got that out.' },
  },
};
const ANY: Omit<Topic, 'match'> = {
  kip: { core: 'Absolutely! Consider it done! I started before I finished reading!', limit: 'I can do the first half. The second half is not mine.', reason: 'My calendar has one square left and I am standing in it.', human: 'I hope the rest of your day is easier than this message.' },
  morrow: { core: 'Noted.', limit: 'No. The answer will be the same on Monday.', reason: 'I have read it twice.', human: 'I hope someone brings you a coffee.' },
};

export function cannedReply(p: Persona, message: string): string {
  const odd = oddOf(message);
  const parts = (odd ? ODD[odd] : TOPICS.find((t) => t.match.test(message)) ?? ANY)[p.char];
  const has = (r: Reason) => p.settled.includes(r);
  const out: string[] = [];
  if (p.char === 'kip' && !has('sorry') && !has('long')) out.push('So sorry for the wait!');
  out.push(has('yes') ? parts.limit : parts.core);
  if (has('unexplained')) out.push(parts.reason);
  if (has('cold')) out.push(parts.human);
  if (!has('emailspeak') && !has('long')) out.push(p.char === 'morrow' ? 'Best, M.' : has('sorry') ? 'Warmest regards, always!' : 'Sorry again! Warmest regards!');
  const text = has('long') ? (out.join(' ').match(/[^.!?]+[.!?]+/g) ?? out).slice(0, 2).join('') : out.join(' ');
  if (odd !== 'letter') return tidy(text, MAX_REPLY);
  const T = message.replace(/[^\p{L}]/gu, '').toUpperCase().slice(0, 1), at = 'ABCDEFGHIJKLMNOPQRSTUVWXYZ'.indexOf(T);
  return tidy(text.replaceAll('{T}', T).replaceAll('{U}', at < 0 || at === 25 ? 'A' : String.fromCharCode(66 + at)), MAX_REPLY);
}

const LAST: Record<Char, Record<Reason, string>> = {
  kip: { sorry: 'Sorry about the noise.', yes: 'Yes! Happy to fall!', long: 'I had four more paragraphs.', emailspeak: 'Looping in the basement!', cold: 'I miss you already.', unexplained: 'I\'m sure there\'s a reason!' },
  morrow: { sorry: 'Apologies to the mattress.', yes: 'Fine.', long: 'And another thing.', emailspeak: 'Best, M.', cold: 'Finally.', unexplained: 'No comment.' },
};
export const cannedLastWords = (p: Persona, reason: Reason) => LAST[p.char][reason];

export const canned: Provider = {
  name: 'canned',
  reply: async (p, message) => cannedReply(p, message),
  lastWords: async (p, reason) => cannedLastWords(p, reason),
};
