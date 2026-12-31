// Records the voices through the Deepgram connector. No key passes through here: boss asks Fly's gateway, the gateway adds it.
//   node ops/voice.mjs            four narrators to choose from, five lines each -> web/public/audio/samples/index.html
//   node ops/voice.mjs all VOICE  every line of the game with that narrator (about 15 000 characters, paid once)
import { mkdirSync } from 'node:fs';
import { execFileSync } from 'node:child_process';
import { join } from 'node:path';
import { BOSS, fly, NODE, out, push, root, run } from './lib.mjs';

const [mode = 'samples', voice] = process.argv.slice(2);
if (!['samples', 'all'].includes(mode) || (mode === 'all' && !/^aura-[a-z0-9-]+$/.test(voice ?? ''))) throw new Error('usage: node ops/voice.mjs samples | all aura-2-draco-en');
const found = run(BOSS, 'sh', '-lc', 'sprite-env connectors list');
// Only what is connected. The same answer also lists everything that could be, with links to the dashboard.
const base = JSON.parse(found).connections?.find((c) => c.provider === 'deepgram')?.gateway_base_url;
if (!base) {
  console.error('Deepgram is not connected yet. Connect it here, access by label "boss":\nhttps://fly.io/dashboard/filip-weber/sprites/connectors/new?type=deepgram&sprite=boss');
  process.exit(1);
}
const { rolldown } = await import('rolldown');
mkdirSync(out, { recursive: true });
const b = await rolldown({ input: join(root, 'content', 'voice.ts'), platform: 'node', logLevel: 'warn' });
await b.write({ file: join(out, 'voice.mjs'), format: 'esm', codeSplitting: false }); await b.close();

const there = '/home/sprite/voice', tar = process.platform === 'win32' ? 'C:\\Windows\\System32\\tar.exe' : 'tar', audio = join(root, 'web', 'public', 'audio');
run(BOSS, 'mkdir', '-p', `${there}/audio`);
push(BOSS, join(out, 'voice.mjs'), `${there}/voice.mjs`);
console.log(run(BOSS, 'env', `SPEAK_BASE=${base}`, `OUT=${there}/audio`, NODE, `${there}/voice.mjs`, mode, ...(voice ? [voice] : [])).trim());
run(BOSS, 'tar', '-czf', `${there}/audio.tgz`, '-C', `${there}/audio`, '.');
fly(['sprites', 'file', 'pull', '-s', BOSS, `${there}/audio.tgz`, join(out, 'audio.tgz')]);
mkdirSync(audio, { recursive: true });
execFileSync(tar, ['-xzf', join(out, 'audio.tgz'), '-C', audio]);
console.log(mode === 'samples' ? `open ${join(audio, 'samples', 'index.html')}` : 'recorded. Now: npm run build && node ops/up.mjs');
