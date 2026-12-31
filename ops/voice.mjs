// Records every spoken line of the game through the Deepgram connector and puts it on the site.
//   node ops/voice.mjs
// Only lines that are new or changed are recorded and paid for. A line whose tempo is off gets up to two more takes.
import { existsSync, mkdirSync, readFileSync, renameSync, writeFileSync } from 'node:fs';
import { spawnSync } from 'node:child_process';
import { join } from 'node:path';
import { JOBS } from '../content/voice.ts';
import { root } from './lib.mjs';
import { record } from './tts.mjs';

const work = join(root, 'ops', 'dist', 'voice'), audio = join(root, 'web', 'public', 'audio'), book = join(root, 'ops', 'voice-takes.json');
mkdirSync(work, { recursive: true }); mkdirSync(audio, { recursive: true });
const key = (j) => `${j.model} ${j.expressivity ?? 0} ${j.text}`;
const had = existsSync(book) ? JSON.parse(readFileSync(book, 'utf8')) : {};
let todo = JOBS.filter((j) => had[j.file] !== key(j) || !existsSync(join(audio, j.file)));
console.log(`${JOBS.length} lines, ${todo.length} to record`);
// An interrupted run leaves its takes in boss: node ops/voice.mjs --resume NAME picks them up instead of paying again.
const at = process.argv.indexOf('--resume'), stamp = at > 0 ? process.argv[at + 1] : Date.now().toString(36);
console.log(`run ${stamp}`);
let retake = todo;
for (let take = 0; take < 3 && retake.length; take++) {
  const dir = `${stamp}-${take}`;
  record(retake.map((j) => ({ ...j, file: j.file.replace(/\.mp3$/, '.wav') })), join(work, dir), dir);
  writeFileSync(join(work, 'plan.json'), JSON.stringify({ audio, takes: Array.from({ length: take + 1 }, (_, i) => join(work, `${stamp}-${i}`)), jobs: JOBS, todo: todo.map((j) => j.file), fresh: retake.map((j) => j.file) }));
  const r = spawnSync('python', [join(root, 'ops', 'finish.py'), join(work, 'plan.json')], { encoding: 'utf8', stdio: ['ignore', 'pipe', 'inherit'] });
  if (r.status !== 0) throw new Error('finish.py failed');
  const { odd, note } = JSON.parse(r.stdout); console.log(note);
  retake = todo.filter((j) => odd.includes(j.file));
}
writeFileSync(`${book}.new`, JSON.stringify(Object.fromEntries(JOBS.map((j) => [j.file, key(j)])), null, 1)); renameSync(`${book}.new`, book);
console.log('recorded. Now: npm run build && node ops/up.mjs');
