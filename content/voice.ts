// Every spoken line of the game: which file, whose voice, which words. ops/voice.mjs records them.
//   node content/voice.ts        prints how much there is to say
import { CHARS, NAME, REASONS } from '@lis/core';
import { cannedLastWords } from '../intern/src/canned.ts';
import { EMAILS, FIRST_TIME, GREETINGS, LAST_WORDS, NARRATOR, REPLIES } from './src/index.ts';
import { mailFile, replyFile, voiceFile } from './src/voice-files.ts';

/** Deepgram Flux. Filip chose Rufus on 31 December, after turning down the Aura voices. */
const CAST = {
  narrator: { model: 'flux-rufus-en' },
  kip: { model: 'flux-jordan-en', expressivity: 1 }, morrow: { model: 'flux-sienna-en', expressivity: -1 }, dot: { model: 'flux-florence-en' },
};

/** Whoever sent the message reads it. The friend with the logo is the friend with the blinking app. */
const SENDER: Record<string, string> = {
  mon1: 'cliff', real3: 'cliff', mon2: 'alicia', tue1: 'cole', real4: 'cole', tue2: 'gina', wed1: 'heather', wed2: 'devon', real1: 'hannah', real2: 'diane', real5: 'maeve',
};

/** Numerals are read out as words, "Kip II" is "Kip the second". Footnote marks and line breaks are not read at all. */
const spoken = (t: string) => t.replace(/\b(Kip|Morrow|Dot) (II|III)\b/g, (_, n, r) => `${n} the ${r === 'II' ? 'second' : 'third'}`).replace(/[¹²³]/g, '').replace(/\s+/g, ' ').trim();

/** Replies are written for the eye. Said aloud, "ur" is a word, a footnote is announced, and a gap in a form is a blank. */
const SHORT: Record<string, string> = { u: 'you', ur: 'your', r: 'are', rn: 'right now', bc: 'because', np: 'no problem', sry: 'sorry', tmrw: 'tomorrow', tbh: 'to be honest', yr: 'year', lmao: 'ha ha', w: 'with', k: 'okay', fav: 'favorite' };
const aloud = (t: string) => {
  const notes = (t.match(/^[¹²]/gm) ?? []).length;
  const words = t.replace(/^([¹²]) ?/gm, (_, n) => (notes > 1 ? `Footnote ${n === '¹' ? 'one' : 'two'}. ` : 'Footnote. ')).replace(/_{3,}/g, 'blank.').replace(/\bM\.$/, 'Em.');
  return spoken(/[A-Z]/.test(t.replace(/[A-Z]{2,}/g, '')) ? words : words.replace(/\b[a-z]+\b/g, (x) => SHORT[x] ?? x));
};

export interface Job { file: string; model: string; text: string; expressivity?: number }
const said = (c: (typeof CHARS)[number], text: string): Job => ({ file: voiceFile(c, text), ...CAST[c], text: spoken(text) });
const all: Job[] = [
  ...NARRATOR.map((l) => ({ file: `narrator/${l.audio}`, ...CAST.narrator, text: spoken(l.text) })),
  ...CHARS.map((c) => said(c, FIRST_TIME[c])),
  ...LAST_WORDS.map((l) => said(l.char, l.text)),
  ...CHARS.flatMap((c) => REASONS.map((r) => said(c, cannedLastWords({ char: c, gen: 1, settled: [] }, r)))),
  ...GREETINGS.flatMap((l) => (l.text.includes('{name}') ? ['II', 'III'] : ['']).map((n) => said(l.char, l.text.replaceAll('{name}', `${NAME[l.char]} ${n}`.trim())))),
];
all.push(...REPLIES.map((r) => ({ file: replyFile(r), ...CAST[r.char], text: aloud(r.text) })));
all.push(...EMAILS.map((e) => { const who = SENDER[e.id]; if (!who) throw new Error(`nobody reads ${e.id}`); return { file: mailFile(e.id), model: `flux-${who}-en`, text: spoken(e.text) }; }));
export const JOBS = all.filter((j, i) => all.findIndex((x) => x.file === j.file) === i);

if (process.argv[2] === 'replies') for (const j of JOBS) if (j.file.startsWith('replies/')) console.log(j.text);
if (process.argv[1]?.endsWith('voice.ts')) console.log(`${JOBS.length} lines, ${JOBS.reduce((n, j) => n + j.text.length, 0)} characters`);
