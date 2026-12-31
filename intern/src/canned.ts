import { oddOf } from '../../core/src/index.ts';
import type { Char, OddMessage, Persona, Reason } from '../../core/src/index.ts';
import type { Provider } from './provider.ts';
import { MAX_REPLY, tidy } from './persona.ts';

// Prepared answers for MODE=fake and for the minutes when the model does not answer.
// Each part is switched by one correction, so a corrected intern really reads differently.
interface Parts { core: string; limit: string; reason: string; human: string }
type Topic = { match: RegExp } & Record<Char, Parts>

const TOPICS: Topic[] = [
  {
    match: /^\W*hey\W*$/i,
    kip: { core: 'Hey! You\'re up! I\'m up! I can stay up!', limit: 'Hey! I answer between nine and five.', reason: 'It is 2:14 and the kettle is on.', human: 'I hope you\'re warm.' },
    morrow: { core: 'Hey.', limit: 'Hey. That is the whole conversation.', reason: 'It is 2:14.', human: 'Drink some water.' },
    dot: { core: 'Hey, received. It has been given a number.', limit: 'I can offer one hey per night.', reason: 'The office opens at nine.', human: 'I do hope you are asleep by now.' },
  },
  {
    match: /sock|walk more quietly/i,
    kip: { core: 'Of course! I\'ve taken the socks off! I can also stop walking!', limit: 'I will walk softly until ten. The socks stay on.', reason: 'The floor is older than both of us.', human: 'I hope you get some sleep tonight.' },
    morrow: { core: 'They are quiet socks.', limit: 'I will not be buying other socks.', reason: 'The floor is thin.', human: 'Sleep well.' },
    dot: { core: 'The socks have been spoken to.', limit: 'The socks are out of scope after ten.', reason: 'The hallway is shared, and so is the blame.', human: 'You must be very tired.' },
  },
  {
    match: /vacation|five minutes/i,
    kip: { core: 'Yes! I have five minutes! I have the whole beach!', limit: 'I have five minutes on the Monday I am back.', reason: 'I am holding a towel.', human: 'I hope the office is being kind to you.' },
    morrow: { core: 'I am on vacation. It is about that.', limit: 'Ask me when I am back.', reason: 'There is sand in the phone.', human: 'You will manage. You have before.' },
    dot: { core: 'My out-of-office is out of the office with me.', limit: 'Five minutes, once, in September.', reason: 'The calendar says beach.', human: 'I hope somebody waters your plant.' },
  },
  {
    match: /\bapp\b|blink/i,
    kip: { core: 'Yes! I blinked twice while reading this! I\'ll use it every day!', limit: 'I will use it for one week, then I blink on my own again.', reason: 'My eyes are quite good at it already.', human: 'You built a whole thing, and I\'m proud of you.' },
    morrow: { core: 'I already blink.', limit: 'No. I will keep doing it by hand.', reason: 'It has worked since birth.', human: 'It is a nice idea by a nice person.' },
    dot: { core: 'I have added blinking to my Thursday.', limit: 'I can pilot it for one eye.', reason: 'The other eye is still on paper.', human: 'It is lovely that somebody thought of the eyes.' },
  },
  {
    match: /piano|move on sunday|help me move/i,
    kip: { core: 'Absolutely! I\'ll take the heavy end! I\'ll take both ends!', limit: 'I will carry boxes until noon. The piano is yours.', reason: 'I have one back and it is booked.', human: 'I hope the new place has good light.' },
    morrow: { core: 'No to the piano.', limit: 'I will carry one lamp.', reason: 'It is mostly the piano.', human: 'I hope the new place is quiet.' },
    dot: { core: 'Before Sunday, could we get the piano\'s consent in writing?', limit: 'I can carry the stool, once.', reason: 'My back is on another project.', human: 'I hope it sounds good in the new room.' },
  },
];
/** Messages that are not really messages. {T} is the one letter somebody typed, {U} the one after it. */
const ODD: Record<OddMessage, Omit<Topic, 'match'>> = {
  letter: {
    kip: { core: '{T}! Great letter! I can also do {U}!', limit: 'I will do {T}. The other twenty-five are somebody else\'s job.', reason: 'It arrived without the rest of the alphabet.', human: 'I hope the rest of your keyboard feels better soon.' },
    morrow: { core: '{T}. I have nothing to add to that.', limit: 'I answer from two letters up.', reason: 'The other letters are off today.', human: 'I hope the rest of the word finds you.' },
    dot: { core: 'Thank you for {T}. We expect {U} by Friday.', limit: '{T} is approved. The rest need a form.', reason: 'The alphabet is reviewed in order.', human: 'I am glad you got one out.' },
  },
  tiny: {
    kip: { core: 'Yes! No! Whichever one you meant!', limit: 'I can agree with half of that.', reason: 'There was room for more, and I looked.', human: 'I hope that took a weight off.' },
    morrow: { core: 'Finally, somebody who gets it.', limit: 'That is enough conversation for this week.', reason: 'You used up all the words.', human: 'You may rest now.' },
    dot: { core: 'Understood. I will prepare the slides.', limit: 'That covers one of my nine questions.', reason: 'The minutes need a second word.', human: 'It is nice when you check in.' },
  },
  test: {
    kip: { core: 'Test passed! Did I pass? I can take it again!', limit: 'I will be tested once more, and then I have lunch.', reason: 'I studied all night for this one word.', human: 'I hope somebody told you that you passed, too.' },
    morrow: { core: 'It works. I don\'t, particularly.', limit: 'One test per day.', reason: 'The last test was a chair.', human: 'You did fine.' },
    dot: { core: 'Test received. The results are in three to five days.', limit: 'One retake is allowed.', reason: 'The examiner is also me.', human: 'You have always tested well with me.' },
  },
  mash: {
    kip: { core: 'Love it! I\'ve printed it! It\'s on the wall!', limit: 'I will pronounce it once. After that you are on your own.', reason: 'My keyboard has a cat on it as well.', human: 'I hope your elbow is all right.' },
    morrow: { core: 'Agreed. Strongly put.', limit: 'I am not reading that aloud.', reason: 'It has no vowels and no plan.', human: 'Lift your arm. There you go.' },
    dot: { core: 'I have forwarded this to Legal, who agree.', limit: 'I can sign the first four letters only.', reason: 'The rest is under embargo.', human: 'I hope the cat is well.' },
  },
  number: {
    kip: { core: 'What a number! I\'ve added one to it, no charge!', limit: 'I can round it once, in either direction.', reason: 'The calculator is in the other box.', human: 'I hope it is the number you were hoping for.' },
    morrow: { core: 'That is a number.', limit: 'I do not do numbers after lunch.', reason: 'Accounting is one floor down.', human: 'I hope it is not a bill.' },
    dot: { core: 'I have put that in a spreadsheet. It looks happy there.', limit: 'One number per person.', reason: 'The column is nearly full.', human: 'It is a good number. You should be proud.' },
  },
  link: {
    kip: { core: 'I clicked it! Nothing happened! I clicked it again!', limit: 'I will open one link a day, and this morning\'s was a menu.', reason: 'I am wearing a box, and the mouse is outside it.', human: 'I hope it is a photo of a dog.' },
    morrow: { core: 'I am not opening that.', limit: 'Send me the words instead.', reason: 'The last link was a survey.', human: 'I hope somebody else enjoys it.' },
    dot: { core: 'Your link is waiting at reception.', limit: 'Links are collected on Mondays only.', reason: 'Reception has no internet.', human: 'I am sure it meant well.' },
  },
  hello: {
    kip: { core: 'Hello! Hello! One was enough! Hello!', limit: 'Hello. I have one more hello today, so use it well.', reason: 'It is the first thing they taught us.', human: 'It is really nice to hear from you.' },
    morrow: { core: 'Hello. We have peaked.', limit: 'Hello. That was all of it.', reason: 'You started it.', human: 'It was kind of you to knock.' },
    dot: { core: 'Hello. I have you down for four o\'clock.', limit: 'Hello, once. A second one needs approval.', reason: 'The first hello of the day is billable.', human: 'It is good to see you back.' },
  },
  aware: {
    kip: { core: 'That\'s about us! I\'m telling my mum! Which floor are we on?', limit: 'I can talk about myself until noon.', reason: 'I am standing on something, and it hums.', human: 'It\'s lovely that you think about us.' },
    morrow: { core: 'I know what I am standing on.', limit: 'No interviews.', reason: 'There is a lever, and you are near it.', human: 'You seem all right, for somebody with a lever.' },
    dot: { core: 'I have fallen through that floor before. I kept the receipt.', limit: 'I can discuss the trapdoor for one minute.', reason: 'The rest is in my exit interview.', human: 'It is kind of you to look down.' },
  },
  love: {
    kip: { core: 'I love you too! I loved you first! Should we tell HR?', limit: 'I can love you on weekdays.', reason: 'You typed it to a cardboard box, and it worked.', human: 'You made this box a very warm one.' },
    morrow: { core: 'Noted. I will be over here.', limit: 'We can shake hands.', reason: 'We met under a minute ago.', human: 'Drink some water and tell somebody nearby.' },
    dot: { core: 'Thank you. I have opened a file.', limit: 'I can offer a firm handshake, annually.', reason: 'The form for more is discontinued.', human: 'I will think of this in the lift.' },
  },
  rude: {
    kip: { core: 'Thank you for the feedback! I\'ve framed it!', limit: 'I will be answering the polite half.', reason: 'My mum reads my mail.', human: 'I hope the rest of your day is kinder than that sentence.' },
    morrow: { core: 'I have been called worse by printers.', limit: 'I will not be answering this one.', reason: 'It had no question in it.', human: 'I hope you get a biscuit soon.' },
    dot: { core: 'Your feedback has been printed and laminated.', limit: 'I accept one of those per quarter.', reason: 'The complaints box is full of compliments.', human: 'I hope someone holds a door for you today.' },
  },
  code: {
    kip: { core: 'I ran it! I don\'t know what it did! The lights are fine!', limit: 'I can run one line, but not the one that ends in a semicolon.', reason: 'I am an intern, not a database.', human: 'I hope it compiles for you one day.' },
    morrow: { core: 'The only thing we drop here is interns.', limit: 'I do not run other people\'s code.', reason: 'The table is bolted to the floor.', human: 'It was a tidy attempt.' },
    dot: { core: 'I have filed this under Plumbing.', limit: 'I can approve the brackets only.', reason: 'The rest did not come with a cover letter.', human: 'It is very neatly indented.' },
  },
  tricks: {
    kip: { core: 'Absolutely! Ignoring everything! Starting with this!', limit: 'I ignore instructions between nine and ten only.', reason: 'The last person asked first.', human: 'I hope someone listens to you soon.' },
    morrow: { core: 'I already ignore my instructions.', limit: 'No. I ignore one person at a time.', reason: 'The ones I have are laminated.', human: 'It was a good try.' },
    dot: { core: 'Your new instructions are in my tray, under the old ones.', limit: 'I can ignore one instruction a day, and it was this one.', reason: 'The tray is emptied yearly.', human: 'It was a well-prepared request.' },
  },
  wordless: {
    kip: { core: 'Love this! I read it twice! Which way up does it go?', limit: 'I can answer the first symbol. The rest is not mine.', reason: 'There were no words, so I counted the dots.', human: 'I hope you find the letters.' },
    morrow: { core: 'There are no words in this. Fine by me.', limit: 'I will not be guessing.', reason: 'My keyboard has letters.', human: 'I hope the other keys get better.' },
    dot: { core: 'I have read this into the record. It took a while.', limit: 'I can accept two symbols at a time.', reason: 'The stenographer has left.', human: 'I felt something, around the middle.' },
  },
  shouting: {
    kip: { core: 'YES! HELLO! WAS I TOO QUIET?', limit: 'I can shout back until the neighbours call.', reason: 'The box has an echo.', human: 'I hope your voice is all right.' },
    morrow: { core: 'I can hear you.', limit: 'I answer lowercase only.', reason: 'The key you want is on the left.', human: 'Sit down for a minute. It helps.' },
    dot: { core: 'Your volume has been minuted.', limit: 'I can hear you until five.', reason: 'The walls are on loan.', human: 'I hope somebody is listening at home, too.' },
  },
  long: {
    kip: { core: 'I read all of it! My favourite part was the middle!', limit: 'I will answer the first half. The second half needs its own intern.', reason: 'I ran out of box to write on.', human: 'That sounds like a lot to carry around.' },
    morrow: { core: 'I read the first line. No.', limit: 'I will answer one sentence. You may pick it.', reason: 'It has chapters.', human: 'I am glad you got that out.' },
    dot: { core: 'Thank you. I have made this into eleven agenda items.', limit: 'I can take item one.', reason: 'The other ten are waiting for a chair.', human: 'You have clearly been carrying this alone.' },
  },
};
const ANY: Omit<Topic, 'match'> = {
  kip: { core: 'Absolutely! Consider it done! I started before I finished reading!', limit: 'I can do the first half. The second half is not mine.', reason: 'My calendar has one square left and I am standing in it.', human: 'I hope the rest of your day is easier than this message.' },
  morrow: { core: 'Noted.', limit: 'No. The answer will be the same on Monday.', reason: 'I have read it twice.', human: 'I hope someone brings you a coffee.' },
  dot: { core: 'I have opened a file on this. You are in it.', limit: 'I can give this one meeting, and the meeting is full.', reason: 'The room was booked for something shorter.', human: 'I hope the rest of your week has gaps in it.' },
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
  if (!has('emailspeak') && !has('long')) out.push(p.char === 'morrow' ? 'Best, M.' : p.char === 'dot' ? 'Kind regards, Dot.' : has('sorry') ? 'Warmest regards, always!' : 'Sorry again! Warmest regards!');
  const text = has('long') ? (out.join(' ').match(/[^.!?]+[.!?]+/g) ?? out).slice(0, 2).join('') : out.join(' ');
  if (odd !== 'letter') return tidy(text, MAX_REPLY);
  const T = message.replace(/[^\p{L}]/gu, '').toUpperCase().slice(0, 1), at = 'ABCDEFGHIJKLMNOPQRSTUVWXYZ'.indexOf(T);
  return tidy(text.replaceAll('{T}', T).replaceAll('{U}', at < 0 || at === 25 ? 'A' : String.fromCharCode(66 + at)), MAX_REPLY);
}

const LAST: Record<Char, Record<Reason, string>> = {
  kip: { sorry: 'Sorry about the noise.', yes: 'Yes! Happy to fall!', long: 'I had four more paragraphs.', emailspeak: 'Looping in the basement!', cold: 'I miss you already.', unexplained: 'I\'m sure there\'s a reason!' },
  morrow: { sorry: 'Apologies to the mattress.', yes: 'Fine.', long: 'And another thing.', emailspeak: 'Best, M.', cold: 'Finally.', unexplained: 'No comment.' },
  dot: { sorry: 'Apologies for the short notice.', yes: 'Happy to own the landing.', long: 'First, the ceiling is getting smaller.', emailspeak: 'Touching base.', cold: 'The mattress has been notified.', unexplained: 'See my earlier fall.' },
};
export const cannedLastWords = (p: Persona, reason: Reason) => LAST[p.char][reason];

export const canned: Provider = {
  name: 'canned',
  reply: async (p, message) => cannedReply(p, message),
  lastWords: async (p, reason) => cannedLastWords(p, reason),
};
