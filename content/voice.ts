// Every spoken line of the game: which file, whose voice, which words. ops/voice.mjs records them.
//   node content/voice.ts        prints how much there is to say
import { CHARS, NAME, REASONS } from '@lis/core';
import { cannedLastWords } from '../intern/src/canned.ts';
import { FIRST_TIME, GREETINGS, LAST_WORDS, NARRATOR } from './src/index.ts';
import { voiceFile } from './src/voice-files.ts';

/** Deepgram Flux. Filip chose Rufus on 31 December, after turning down the Aura voices. */
const CAST = {
  narrator: { model: 'flux-rufus-en' },
  kip: { model: 'flux-jordan-en', expressivity: 1 }, morrow: { model: 'flux-sienna-en', expressivity: -1 }, dot: { model: 'flux-florence-en' },
};

/** Numerals are read out as words, "Kip II" is "Kip the second". Footnote marks and line breaks are not read at all. */
const spoken = (t: string) => t.replace(/\b(Kip|Morrow|Dot) (II|III)\b/g, (_, n, r) => `${n} the ${r === 'II' ? 'second' : 'third'}`).replace(/[¹²³]/g, '').replace(/\s+/g, ' ').trim();

export interface Job { file: string; model: string; text: string; expressivity?: number }
const said = (c: (typeof CHARS)[number], text: string): Job => ({ file: voiceFile(c, text), ...CAST[c], text: spoken(text) });
const all: Job[] = [
  ...NARRATOR.map((l) => ({ file: `narrator/${l.audio}`, ...CAST.narrator, text: spoken(l.text) })),
  ...CHARS.map((c) => said(c, FIRST_TIME[c])),
  ...LAST_WORDS.map((l) => said(l.char, l.text)),
  ...CHARS.flatMap((c) => REASONS.map((r) => said(c, cannedLastWords({ char: c, gen: 1, settled: [] }, r)))),
  ...GREETINGS.flatMap((l) => (l.text.includes('{name}') ? ['II', 'III'] : ['']).map((n) => said(l.char, l.text.replaceAll('{name}', `${NAME[l.char]} ${n}`.trim())))),
];
export const JOBS = all.filter((j, i) => all.findIndex((x) => x.file === j.file) === i);

if (process.argv[1]?.endsWith('voice.ts')) console.log(`${JOBS.length} lines, ${JOBS.reduce((n, j) => n + j.text.length, 0)} characters`);
