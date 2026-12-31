// Records every spoken line once, through the Deepgram connector. No key: the gateway adds it.
// Run it inside the `boss` Sprite, where the connector answers:
//   SPEAK_BASE=<gateway_base_url of the deepgram connector> node content/voice.ts samples   -> the narrators to choose from, 5 lines each
//   SPEAK_BASE=... node content/voice.ts all aura-2-draco-en                                 -> everything that is still missing
// Files land in web/public/audio (or OUT). Existing files are never recorded or paid for again.
import { CHARS, NAME } from '@lis/core';
import { existsSync, mkdirSync, readdirSync, writeFileSync } from 'node:fs';
import { FIRST_TIME, GREETINGS, LAST_WORDS, NARRATOR } from './src/index.ts';
import { voiceFile } from './src/voice-files.ts';

const base = process.env.SPEAK_BASE?.replace(/\/$/, '');
const out = process.env.OUT ?? 'web/public/audio';
const [mode = 'plan', narrator = 'aura-2-draco-en'] = process.argv.slice(2);
const CAST = { kip: process.env.KIP ?? 'aura-2-aries-en', morrow: process.env.MORROW ?? 'aura-2-athena-en', dot: process.env.DOT ?? 'aura-2-hera-en' };
// Filip turned down draco, helios, angus and athena on 31 December.
const CANDIDATES = ['pluto', 'jupiter', 'zeus', 'orpheus', 'hyperion', 'pandora'].map((v) => `aura-2-${v}-en`);
/** Sure of himself, sulking, waiting, shaken, saying goodbye. */
const SAMPLE = ['predict-mon-1', 'lever-mon-no-1', 'wait20-3', 'floor-choose', 'end'].map((id) => NARRATOR.find((l) => l.id === id)!.text);

/** Numerals are read out as words: "Kip II" is "Kip the second". */
const spoken = (t: string) => t.replace(/\b(Kip|Morrow|Dot) (II|III)\b/g, (_, n, r) => `${n} the ${r === 'II' ? 'second' : 'third'}`);

interface Job { file: string; model: string; text: string }
const jobs: Job[] = mode === 'samples'
  ? CANDIDATES.flatMap((m) => SAMPLE.map((text, i) => ({ file: `samples/${m}-${i + 1}.mp3`, model: m, text })))
  : [
    ...NARRATOR.map((l) => ({ file: `narrator/${l.audio}`, model: narrator, text: l.text })),
    ...CHARS.map((c) => ({ file: voiceFile(c, FIRST_TIME[c]), model: CAST[c], text: FIRST_TIME[c] })),
    ...LAST_WORDS.map((l) => ({ file: voiceFile(l.char, l.text), model: CAST[l.char], text: l.text })),
    ...GREETINGS.flatMap((l) => (l.text.includes('{name}') ? ['II', 'III'] : ['']).map((n) => {
      const text = l.text.replaceAll('{name}', `${NAME[l.char]} ${n}`.trim());
      return { file: voiceFile(l.char, text), model: CAST[l.char], text: spoken(text) };
    })),
  ];
const todo = jobs.filter((j, i) => jobs.findIndex((x) => x.file === j.file) === i && !existsSync(`${out}/${j.file}`));
console.log(`${jobs.length} lines, ${todo.length} to record, ${todo.reduce((n, j) => n + j.text.length, 0)} characters`);
if (mode === 'plan') process.exit(0);
if (!base) { console.error('SPEAK_BASE is missing'); process.exit(1); }

// Four at a time. A line that was refused for speed goes back to the end.
await Promise.all([1, 2, 3, 4].map(async () => { for (let j = todo.shift(); j; j = todo.shift()) {
  const r = await fetch(`${base}/v1/speak?model=${j.model}&encoding=mp3`, { method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify({ text: j.text }) });
  if (r.status === 429) { await new Promise((ok) => setTimeout(ok, 3000)); todo.push(j); continue; }
  if (!r.ok) { console.error(r.status, j.file, (await r.text()).slice(0, 200)); process.exit(1); }
  mkdirSync(`${out}/${j.file.split('/')[0]}`, { recursive: true });
  writeFileSync(`${out}/${j.file}`, Buffer.from(await r.arrayBuffer()));
} }));
const files = ['narrator', 'voices'].flatMap((d) => (existsSync(`${out}/${d}`) ? readdirSync(`${out}/${d}`).map((f) => `${d}/${f}`) : []));
if (mode === 'samples') writeFileSync(`${out}/samples/index.html`, `<!doctype html><meta charset="utf-8"><meta name="viewport" content="width=device-width"><title>Głosy narratora</title><body style="font:18px sans-serif;max-width:640px;margin:24px auto;padding:0 16px"><h1>Wybierz głos narratora</h1>${CANDIDATES.map((m, k) => `<h2>Głos ${k + 1} <small>(${m})</small></h2>${SAMPLE.map((t, i) => `<p>${t}<br><audio controls src="${m}-${i + 1}.mp3"></audio></p>`).join('')}`).join('')}`);
else writeFileSync(`${out}/manifest.json`, JSON.stringify(files));
console.log('done');
