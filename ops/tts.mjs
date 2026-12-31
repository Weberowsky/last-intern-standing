import { execFileSync } from 'node:child_process';
import { mkdirSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';
import { BOSS, fly, NODE, out, push, root, run } from './lib.mjs';

/** Records jobs [{ file, model, text, speed }] inside boss and brings the WAV files to `to`. No key passes through here. */
export function record(jobs, to, name) {
  const found = JSON.parse(run(BOSS, 'sh', '-lc', 'sprite-env connectors list'));
  const base = found.connections?.find((c) => c.provider === 'deepgram')?.gateway_base_url;
  if (!base) throw new Error('Deepgram is not connected: docs/noc/a.md, point 2');
  const there = `/home/sprite/voice/${name}`, tar = process.platform === 'win32' ? 'C:\\Windows\\System32\\tar.exe' : 'tar';
  mkdirSync(out, { recursive: true }); mkdirSync(to, { recursive: true });
  writeFileSync(join(out, 'jobs.json'), JSON.stringify(jobs));
  run(BOSS, 'mkdir', '-p', `${there}/wav`);
  push(BOSS, join(root, 'ops', 'speak.mjs'), `${there}/speak.mjs`); push(BOSS, join(out, 'jobs.json'), `${there}/jobs.json`);
  console.log(run(BOSS, 'env', `SPEAK_BASE=${base}`, NODE, `${there}/speak.mjs`).trim());
  run(BOSS, 'tar', '-czf', `${there}/wav.tgz`, '-C', `${there}/wav`, '.');
  fly(['sprites', 'file', 'pull', '-s', BOSS, `${there}/wav.tgz`, join(out, 'wav.tgz')]);
  execFileSync(tar, ['-xzf', join(out, 'wav.tgz'), '-C', to]);
}

/** One request per sentence, so that the pauses are ours. One or two words alone sound odd, so they stay with a neighbour. */
export function sentences(text) {
  const all = text.split(/(?<=[.?!]["”)]?)\s+/), got = [];
  for (const s of all) { const last = got.at(-1); if (last && last.split(/\s+/).length <= 2) got[got.length - 1] = `${last} ${s}`; else got.push(s); }
  if (got.length > 1 && got.at(-1).split(/\s+/).length <= 2) { const tail = got.pop(); got[got.length - 1] += ` ${tail}`; }
  return got;
}
