// The words of the ad. Same cast as content/voice.ts, three takes of each.
//   node film/ad/lines.mjs     -> film/out/ad/voice (Deepgram connector, inside boss)
import { join } from 'node:path';
import { root } from '../../ops/lib.mjs';
import { record } from '../../ops/tts.mjs';

const N = { model: 'flux-rufus-en' }, KIP = { model: 'flux-jordan-en', expressivity: 1 }, MORROW = { model: 'flux-sienna-en', expressivity: -1 };
export const LINES = {
  kip: [N, 'This is Kip. Kip is an AI agent.'],
  lever: [N, 'This is a lever.'],
  title: [N, 'Last Intern Standing.'],
  email: [N, 'You get an awkward email.'],
  reply: [N, 'Two AI interns reply. You drop the worse one.'],
  game: [N, "It's a game. Until Thursday."],
  copy: [N, 'The survivor is copied. The copy takes your note literally.'],
  kip2: [KIP, "Hi! I'm Kip the Second! I love you. Warm enough?"],
  kip2b: [KIP, "Hi! I'm Kip Two! I love you! Warm enough?"],
  morrow: [N, 'This is Morrow. Also an AI agent.'],
  why: [N, 'And you say why.'],
  told: [N, 'The survivor is copied. The copy is told: too cold.'],
  practice: [N, 'The first three days are practice.'],
  live: [N, "On day four, it's live. Two AI agents. Each on its own computer."],
  message: [N, "Give them a message you don't want to answer. They both reply."],
  fair: [N, 'The boxes keep it fair.'],
  forreal: [N, 'For real.'],
  email2: [N, 'The last one standing gets the job. Answering email.'],
  youboss: [N, "You're the boss."],
  fornow: [N, "You're the boss. For now."],
  keep: [N, 'You keep the better reply.'],
  style: [N, 'And everything you complained about becomes your style.'],
  yours: [N, 'And this is from yours.'],
  unwanted: [N, "Here's an email you don't want to answer."],
  love: [N, 'This is Kip, an AI agent. Kip would love to.'],
  back: [N, 'Kip is back. Same email. Second opinion.'],
  rule: [N, 'Every complaint becomes a rule.'],
  send: [N, 'You press send.'],
  learns: [N, 'The survivor is copied. The copy learns from her mistake.'],
  toocold: [N, 'Too cold.'],
  warm: [N, 'The survivor is copied. Morrow was too cold. So the copy is extra warm.'],
  scripted: [N, 'The first three days are scripted.'],
  dayfour: [N, 'On day four, the AI is real. Two agents. Each on its own computer.'],
  notyours: [N, 'Not yours.'],
  boxes: [N, "They wear boxes, so you can't have a favourite."],
  each: [N, 'Each has its own computer.'],
  looked: [N, "This part is real. We looked for it. It's gone."],
  real: [N, "On Thursday, they're real. Two AI agents. Each on its own computer."],
  avoid: [N, "Send them a message you've been avoiding. They both answer."],
  drop: [N, 'Drop one, and its computer is deleted.'],
  checked: [N, 'We checked.'],
  twice: [N, 'Twice.'],
  job: [N, 'The last one standing gets the job.'],
  boss: [N, 'So. What kind of boss are you?'],
  hi: [KIP, "Hi! I'm so happy to be here!"],
  forme: [KIP, 'Oh! Is that for me?'],
  thanks: [KIP, 'Thank you!'],
  no: [MORROW, 'No.'],
};
const jobs = Object.entries(LINES).flatMap(([k, [v, text]]) => [1, 2, 3].map((n) => ({ file: `${k}-${n}.wav`, ...v, text })));
record(jobs, join(root, 'film', 'out', 'ad', 'voice'), 'film2');
