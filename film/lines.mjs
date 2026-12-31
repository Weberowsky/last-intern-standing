// What the film says beyond the lines the game already has. Same cast as content/voice.ts.
//   node film/lines.mjs        records two takes of each into film/out/voice (Deepgram connector, inside boss)
import { join } from 'node:path';
import { root } from '../ops/lib.mjs';
import { record } from '../ops/tts.mjs';

const N = { model: 'flux-rufus-en' }, KIP = { model: 'flux-jordan-en', expressivity: 1 }, MORROW = { model: 'flux-sienna-en', expressivity: -1 };
export const LINES = {
  this: [N, "This is Kip. He's an AI intern."],
  was: [N, 'Kip was an AI intern.'],
  title: [N, 'Two AI interns. One trapdoor. And a boss, who had not read the script.'],
  heard: [N, 'It heard you. It heard you far too well.'],
  practice: [N, "That was practice. On the next floor, they're real."],
  machines: [N, 'Two agents. Two computers. One lever.'],
  watched: [N, 'And the boss watched the whole film, and dropped no one. So the narrator found his own lever.'],
  work: [N, 'And the last one standing went to work. For Filip. Every morning.'],
  kind: [N, 'What kind of boss are you?'],
  hi: [KIP, "Hi! I'm so happy to be here! Thank you so much for having me!"],
  sorry: [KIP, 'Sorry! Excuse me! Sorry! Coming through! So sorry!'],
  visit: [KIP, 'Boss! You came to visit!'],
  no: [MORROW, 'No.'],
  move: [MORROW, "That's my mattress."],
};
const jobs = Object.entries(LINES).flatMap(([k, [v, text]]) => [1, 2].map((n) => ({ file: `${k}-${n}.wav`, ...v, text })));
record(jobs, join(root, 'film', 'out', 'voice'), 'film1');
