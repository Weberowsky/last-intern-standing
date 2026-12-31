// Starts the chain of copies again from zero, now. Fly allows 8 levels; each time the visitor's intern wins, the next copy is
// one deeper. If boss may create and install (grants sprite.create and sprite.exec) it does this by itself at level 7 and this
// script only asks it to do it now. If not, this script creates the clean Sprite from here.
import { api, BOSS, bossEnv, bundle, createIntern, deployIntern, fly, interns, run, sleep } from './lib.mjs';

const alone = JSON.stringify(api('GET', '/v1/service-grants')).includes('"boss-sprite-exec"');
if (!alone) await bundle();

const loop = (method, path) => run(BOSS, 'sh', '-c', `curl -s -m 20 -X ${method} http://127.0.0.1:8081${path} || true`).trim();
const t = Date.now(), before = JSON.parse(loop('GET', '/depth') || '{}');
if (loop('POST', '/refresh').startsWith('busy')) throw new Error('the floor is in use, try again in a minute');
if (!alone) {
  for (let i = 0; i < 40 && interns().length > 1; i++) await sleep(1000);
  if (interns().length !== 1) throw new Error('expected one intern waiting');
  const name = createIntern(); console.log(`created ${name}`);
  deployIntern(name, JSON.parse(bossEnv().INTERN_ENV ?? '{}')); fly(['sprites', 'spend-limit', 'set', name, '1']);
}
for (let i = 0; i < 30; i++) {
  await sleep(1000);
  const d = JSON.parse(loop('GET', '/depth') || '{}');
  if (d.champion && d.champion !== before.champion && /"phase":"(READY|RESTING)"/.test(run(BOSS, 'sh', '-c', 'curl -s http://127.0.0.1:8080/api/floor')) && interns().length === 2) {
    console.log(`done in ${Math.round((Date.now() - t) / 1000)} s: champion ${before.champion} moved to ${d.champion}, depth ${before.depth} -> ${d.depth}, challenger ${d.challenger}`);
    process.exit(0);
  }
}
throw new Error('boss did not finish, see: fly sprites services logs boss http --no-tail');
