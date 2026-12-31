// Starts the chain of copies again from zero, now. Fly allows 8 levels; each time the visitor's intern wins, the next copy is
// one deeper. boss does this by itself at level 7, so this script is only for doing it at a quiet moment, or for testing it.
import { BOSS, interns, run, sleep } from './lib.mjs';

const loop = (method, path) => run(BOSS, 'sh', '-c', `curl -s -m 20 -X ${method} http://127.0.0.1:8081${path} || true`).trim();
const t = Date.now(), before = JSON.parse(loop('GET', '/depth') || '{}');
if (loop('POST', '/refresh').startsWith('busy')) throw new Error('the floor is in use, try again in a minute');
for (let i = 0; i < 60; i++) {
  await sleep(1000);
  const d = JSON.parse(loop('GET', '/depth') || '{}');
  if (d.champion && d.champion !== before.champion && /"phase":"(READY|RESTING)"/.test(run(BOSS, 'sh', '-c', 'curl -s http://127.0.0.1:8080/api/floor')) && interns().length === 2) {
    console.log(`done in ${Math.round((Date.now() - t) / 1000)} s: champion ${before.champion} moved to ${d.champion}, depth ${before.depth} -> ${d.depth}, challenger ${d.challenger}`);
    process.exit(0);
  }
}
throw new Error('boss did not finish, see: fly sprites services logs boss http --no-tail');
