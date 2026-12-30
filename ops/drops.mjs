// Real drops in a row, and what the platform says about them from the outside.
//   node ops/drops.mjs 5            five drops
//   node ops/drops.mjs --crash=FORK kill boss in that phase, let it come back, check that two interns stand
import { writeFileSync } from 'node:fs';
import { join } from 'node:path';
import { BOSS, bossEnv, INTERN, NODE, out, push, root, run, sleep, sprite, sprites } from './lib.mjs';

const crash = process.argv.find((a) => a.startsWith('--crash='))?.slice(8);
const count = process.argv.slice(2).find((a) => /^\d+$/.test(a)) ?? '1';
const code = bossEnv().JUDGE_CODE;
push(BOSS, join(root, 'ops', 'visit.mjs'), '/home/sprite/boss/visit.mjs');
const visit = (...a) => JSON.parse(run(BOSS, 'env', `JUDGE_CODE=${code}`, NODE, '/home/sprite/boss/visit.mjs', ...a).trim().split('\n').at(-1));
const outside = (n) => { const s = sprite(n); return s.code === 'not_found' ? 404 : s.status ?? 'unknown'; };

let result;
if (crash) {
  const { id } = visit('1', `--stop-at=${crash}`);
  run(BOSS, 'pkill', '-9', '-f', 'boss/boss.mjs');
  console.log(`boss killed in ${crash}, drop ${id}`);
  let p = null; const t = Date.now();
  while (p?.phase !== 'READY' && Date.now() - t < 120_000) {
    await sleep(1000);
    try { p = JSON.parse(run(BOSS, 'sh', '-c', `curl -s -m 10 http://127.0.0.1:8080/api/floor/drops/${id} || true`)); } catch { /* still down */ }
  }
  result = { crashedIn: crash, backToReadyMs: Date.now() - t, drop: p?.drop, phase: p?.phase };
  result.outside = { [p.drop.sprite]: outside(p.drop.sprite) };
} else {
  result = visit(count);
  result.outside = Object.fromEntries(result.runs.map((x) => [x.sprite, outside(x.sprite)]));
}
result.sprites = sprites().map((s) => ({ ...s, depth: sprite(s.name).fork_depth ?? 0 }));
const file = join(out, `drops-${Date.now()}.json`);
writeFileSync(file, JSON.stringify(result, null, 1));
for (const x of result.runs ?? [result.drop]) console.log(`#${x.id} ${x.name} (${x.sprite}) ${x.reason}: ${x.destroyStatus} -> ${x.goneStatus}, delete ${x.destroyMs} ms, copy ${x.forkMs} ms${x.dropToReadyMs ? `, lever to ready ${x.dropToReadyMs} ms, answers ${x.answersMs} ms, stays: ${x.winner}` : ''}`);
console.log('outside', JSON.stringify(result.outside), '\nnow', JSON.stringify(result.sprites), `\nsaved ${file}`);
const bad = Object.values(result.outside).some((s) => s !== 404) || result.sprites.filter((s) => INTERN.test(s.name)).length !== 2;
if (bad) { console.error('NOT OK'); process.exit(1); }
