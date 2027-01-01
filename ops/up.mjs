// Brings the account to: boss + two interns with the current code. Safe to run again.
//   node ops/up.mjs                    canned answers (no AI connector needed)
//   node ops/up.mjs --ai               answers come from the OpenRouter connector
//   node ops/up.mjs --own              boss may ask the model what a copy makes of a typed reason (connector label: boss)
//   node ops/up.mjs --model=ID         another model
//   node ops/up.mjs --ip-header=NAME   header with the visitor's address
//   node ops/up.mjs --reset            forget all drops, numbers and desk mail on boss (before opening, to drop our tests)
// It never makes anything public.
import { randomBytes } from 'node:crypto';
import { execFileSync } from 'node:child_process';
import { existsSync, readdirSync } from 'node:fs';
import { join } from 'node:path';
import { api, BOSS, bossEnv, bundle, createIntern, deployIntern, fly, INTERN, newName, NODE, out, push, root, run, sleep, sprite, sprites } from './lib.mjs';

const arg = (n) => process.argv.find((a) => a.startsWith(`--${n}=`))?.split('=').slice(1).join('=');
const say = (t) => console.log(t);

await bundle();
let all = sprites().map((s) => s.name);
const strangers = all.filter((n) => n !== BOSS && !INTERN.test(n));
if (strangers.length) say(`Not ours, left alone: ${strangers.join(', ')}. They take up room on the free plan (3 in all).`);

if (!all.includes(BOSS)) {
  say('creating boss');
  const made = api('POST', '/v1/sprites', { name: BOSS, labels: ['boss'], config: { max_cpus: 2, max_ram_gb: 1, max_disk_gb: 20, idle_timeout_ms: 30_000 } });
  if (made.name !== BOSS) throw new Error(`Fly answered with the name ${made.name}`);
}
// --self-renew: boss may start a new chain of copies by itself. It needs three things for that: sprite.create, sprite.exec (to
// install the intern on the empty Sprite) and the label "intern", because a Sprite may only hand out labels it carries.
// The price: Fly would then also let boss delete itself. Off unless asked for; without it use ops/fresh.mjs.
const renew = process.argv.includes('--self-renew');
if (renew) fly(['sprites', 'labels', 'add', 'intern', BOSS]);
const grants = JSON.stringify(api('GET', '/v1/service-grants'));
for (const s of ['intern', 'sprite.start', 'sprite.checkpoint', 'sprite.fork', 'sprite.destroy', ...(renew ? ['sprite.create', 'sprite.exec'] : [])]) {
  const id = `boss-${s.replace('.', '-')}`;
  if (!grants.includes(`"${id}"`)) { say(`grant ${id}`); api('POST', '/v1/service-grants', { id, service_name: s, source: { labels_all: ['boss'] }, target: { labels_all: ['intern'] }, description: `Last Intern Standing: boss may use ${s} on interns only` }); }
}

const before = bossEnv();
const provider = { ...(process.argv.includes('--ai') || arg('model') ? { PROVIDER: 'openrouter' } : {}), ...(arg('model') ? { MODEL: arg('model') } : {}) };

let mine = all.filter((n) => INTERN.test(n));
if (!mine.length) { say('creating the first intern'); mine = [createIntern()]; }
for (const n of mine) { say(`deploying to ${n}`); deployIntern(n, provider); }
if (mine.length < 2) {
  if (all.includes(BOSS) && before.SEED && (all.length >= 3)) throw new Error('no room for a second intern');
  const name = newName();
  say(`copying ${mine[0]} to ${name}`);
  fly(['sprites', 'fork', mine[0], '--name', name]);
  for (let i = 0; i < 30 && !sprite(name).name; i++) await sleep(500);
  mine.push(name);
}
for (const n of mine) fly(['sprites', 'spend-limit', 'set', n, '1']);
fly(['sprites', 'spend-limit', 'set', BOSS, '2']);

say('deploying boss');
if (process.argv.includes('--reset')) { fly(['sprites', 'services', 'stop', BOSS, 'http'], { ok: true }); run(BOSS, 'sh', '-c', 'rm -f /home/sprite/boss/data/boss.sqlite*'); }
const depth = (n) => sprite(n).fork_depth ?? 0;
const seats = mine.map((n) => ({ sprite: n, depth: depth(n) })).sort((a, b) => a.depth - b.depth);
const seed = { champion: { ...seats[0], persona: { char: 'morrow', gen: 1, settled: [] } }, challenger: seats[1] };
run(BOSS, 'mkdir', '-p', '/home/sprite/boss/data', '/home/sprite/boss/site');
push(BOSS, join(out, 'boss.mjs'), '/home/sprite/boss/boss.mjs');
push(BOSS, join(out, 'intern.mjs'), '/home/sprite/boss/intern.mjs');
push(BOSS, join(root, 'ops', 'visit.mjs'), '/home/sprite/boss/visit.mjs');
const site = join(root, 'web', 'dist');
if (existsSync(site) && readdirSync(site).length) {
  const tar = join(out, 'site.tgz');
  execFileSync(process.platform === 'win32' ? 'C:\\Windows\\System32\\tar.exe' : 'tar', ['-czf', tar, '--exclude=./audio/samples', '-C', site, '.']);
  push(BOSS, tar, '/home/sprite/boss/site.tgz');
  run(BOSS, 'sh', '-c', 'cd /home/sprite/boss && rm -rf site.new && mkdir site.new && tar -xzf site.tgz -C site.new && rm -rf site && mv site.new site');
} else say('web/dist is empty: run "npm run build" and then this script again to put the site online');

// Two access codes of our own (not keys to any service). They live only in boss's service definition.
const env = {
  MODE: 'live', PORT: '8080', DB: '/home/sprite/boss/data/boss.sqlite', WEB_DIST: '/home/sprite/boss/site', ALARM_PORT: '8081', NODE_NO_WARNINGS: '1',
  AI_ENABLED: process.env.AI_ENABLED ?? before.AI_ENABLED ?? 'true',
  JUDGE_CODE: before.JUDGE_CODE ?? randomBytes(9).toString('base64url'), DESK_KEY: before.DESK_KEY ?? randomBytes(18).toString('base64url'),
  ...(process.argv.includes('--own') || before.OWN_MODEL ? { OWN_MODEL: arg('model') ?? before.OWN_MODEL ?? 'anthropic/claude-sonnet-5.6' } : {}),
  INTERN_ENV: JSON.stringify(provider), SEED: JSON.stringify(seed), ...(arg('ip-header') ?? before.IP_HEADER ? { IP_HEADER: arg('ip-header') ?? before.IP_HEADER } : {}),
};
api('PUT', `/v1/sprites/${BOSS}/services/http`, {
  description: 'Last Intern Standing: the site, the game and the real floor', endpoint: { port: 8080, protocol: 'http' }, restart: 'always',
  process: { argv: [NODE, '/home/sprite/boss/boss.mjs'], env },
});
fly(['sprites', 'services', 'restart', BOSS, 'http'], { ok: true });
let floor = '';
const standing = () => /"phase":"(READY|RESTING)"/.test(floor);
for (let i = 0; i < 20; i++) { await sleep(1500); floor = run(BOSS, 'sh', '-c', 'curl -s -m 20 http://127.0.0.1:8080/api/floor || true').trim(); if (standing()) break; }
say(floor);
if (!standing()) throw new Error('boss is not ready, see: fly sprites services logs boss http');
say(`done: ${[BOSS, ...mine].join(', ')}. The site stays private. Codes: node ops/links.mjs`);
