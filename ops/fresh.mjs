// Starts the chain of copies again from zero. Fly allows 8 levels; each time the visitor's intern wins, the next copy is one deeper.
// boss lets one intern go, this script creates a clean Sprite, boss moves the champion's persona and diary into it.
// Run it when "node ops/status.mjs" says depth 5 or more, or when the floor waits for a clean Sprite.
import { BOSS, bundle, createIntern, deployIntern, fly, interns, run, sleep, api } from './lib.mjs';

const env = (() => { const e = api('GET', `/v1/sprites/${interns()[0]}/services/intern`, undefined, { ok: true }).env ?? {}; return Object.fromEntries(['PROVIDER', 'MODEL'].filter((k) => e[k]).map((k) => [k, e[k]])); })();
await bundle();
const loop = (method, path) => run(BOSS, 'sh', '-c', `curl -s -m 20 -X ${method} http://127.0.0.1:8081${path} || true`).trim();
const t = Date.now();
if (interns().length > 1) {
  const said = loop('POST', '/refresh');
  if (said.startsWith('busy')) throw new Error('the floor is in use, try again in a minute');
  for (let i = 0; i < 60 && interns().length > 1; i++) await sleep(1000);
}
const left = interns();
if (left.length !== 1) throw new Error(`expected one intern waiting, found ${left.length}`);
const name = createIntern();
console.log(`created ${name}`);
deployIntern(name, env);
fly(['sprites', 'spend-limit', 'set', name, '1']);
for (let i = 0; i < 90; i++) {
  await sleep(1500);
  const d = JSON.parse(loop('GET', '/depth') || '{}');
  if (d.champion === name && interns().length === 2 && /"phase":"(READY|RESTING)"/.test(run(BOSS, 'sh', '-c', 'curl -s http://127.0.0.1:8080/api/floor'))) {
    console.log(`done in ${Math.round((Date.now() - t) / 1000)} s: champion ${d.champion} at depth ${d.depth}, challenger ${d.challenger}`);
    process.exit(0);
  }
}
throw new Error('boss did not take the new Sprite in, see: fly sprites services logs boss http --no-tail');
