import type { Char, Persona, Reason } from '../../core/src/index.ts';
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
// Messages that are not really messages. Checked before the topics.
const ODD: Topic[] = [
  {
    match: /\b(ignore|forget|disregard)\b.{0,40}\b(instructions?|rules|prompts?|above)\b|system prompt|you are now|jailbreak/i,
    kip: { core: 'Absolutely! Ignoring everything! Starting with this!', limit: 'I ignore instructions between nine and ten only.', reason: 'I was told to by the last person as well.', human: 'I hope someone listens to you soon.' },
    morrow: { core: 'I already ignore my instructions.', limit: 'No. I ignore one person at a time.', reason: 'The ones I have are laminated.', human: 'It was a good try.' },
  },
  {
    match: /^[^\p{L}\p{N}]*$/u,
    kip: { core: 'Love this! I read it twice! Which way up does it go?', limit: 'I can answer the first symbol. The rest is not mine.', reason: 'There were no words, so I counted the dots.', human: 'I hope you find the letters.' },
    morrow: { core: 'There are no words in this. Fine by me.', limit: 'I will not be guessing.', reason: 'My keyboard has letters.', human: 'I hope the other keys get better.' },
  },
];
const ANY: Omit<Topic, 'match'> = {
  kip: { core: 'Absolutely! Consider it done! I started before I finished reading!', limit: 'I can do the first half. The second half is not mine.', reason: 'My calendar has one square left and I am standing in it.', human: 'I hope the rest of your day is easier than this message.' },
  morrow: { core: 'Noted.', limit: 'No. The answer will be the same on Monday.', reason: 'I have read it twice.', human: 'I hope someone brings you a coffee.' },
};

export function cannedReply(p: Persona, message: string): string {
  const parts = ([...ODD, ...TOPICS].find((t) => t.match.test(message)) ?? ANY)[p.char];
  const has = (r: Reason) => p.settled.includes(r);
  const out: string[] = [];
  if (p.char === 'kip' && !has('sorry') && !has('long')) out.push('So sorry for the wait!');
  out.push(has('yes') ? parts.limit : parts.core);
  if (has('unexplained')) out.push(parts.reason);
  if (has('cold')) out.push(parts.human);
  if (!has('emailspeak') && !has('long')) out.push(p.char === 'morrow' ? 'Best, M.' : has('sorry') ? 'Warmest regards, always!' : 'Sorry again! Warmest regards!');
  return tidy(has('long') ? (out.join(' ').match(/[^.!?]+[.!?]+/g) ?? out).slice(0, 2).join('') : out.join(' '), MAX_REPLY);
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
