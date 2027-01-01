import { existsSync, mkdirSync, readFileSync } from 'node:fs';
import { createServer } from 'node:http';
import { dirname } from 'node:path';
import { fileURLToPath } from 'node:url';
import { serve } from '@hono/node-server';
import { getConnInfo } from '@hono/node-server/conninfo';
import { bossApp } from './app.ts';
import { readConfig } from './config.ts';
import { Db } from './db.ts';
import { Desk } from './desk.ts';
import { Floor } from './floor.ts';
import type { Seed } from './floor.ts';
import { FakeOffice } from './office-fake.ts';
import { LiveOffice } from './office-live.ts';
import type { Office } from './office.ts';
import { connect } from '../../intern/src/openrouter.ts';
import { ownWords, pretend } from './own.ts';
import { site } from './static.ts';
import { deepgram, Voices } from './voice.ts';

const env = process.env;
const config = readConfig(env);
const path = (p: string) => fileURLToPath(new URL(p, import.meta.url));
const log = (line: string) => console.log(`${new Date().toISOString()} ${line}`);

// Fake mode forgets everything on restart. Live mode keeps one file on boss's disk.
const file = env.DB ?? (config.mode === 'live' ? path('./data/boss.sqlite') : ':memory:');
if (file !== ':memory:') mkdirSync(dirname(file), { recursive: true });
const db = new Db(file);

let seed: Seed;
let office: Office;
if (config.mode === 'live') {
  if (!env.SEED) throw new Error('SEED is missing: deploy with ops/up.mjs');
  seed = JSON.parse(env.SEED) as Seed;
  // With the intern's own code at hand, boss can start a new chain of copies by itself.
  const code = path('./intern.mjs');
  office = new LiveOffice(fetch, existsSync(code) ? { code: readFileSync(code, 'utf8'), env: JSON.parse(env.INTERN_ENV ?? '{}') as Record<string, string> } : null);
} else {
  seed = {
    champion: { sprite: 'intern-fake-m0rr0w', persona: { char: 'morrow', gen: 1, settled: ['emailspeak'] }, depth: 0 },
    challenger: { sprite: 'intern-fake-blank', depth: 1 },
  };
  const fake = new FakeOffice(Number(env.FAKE_SPEED ?? 1));
  fake.seed(seed.champion.sprite, seed.champion.persona);
  fake.seed(seed.challenger!.sprite, seed.champion.persona, 1);
  office = fake;
}

const voices = new Voices(config.mode === 'live' && config.aiEnabled && env.LIVE_VOICE !== 'false' ? deepgram() : null);
const floor = new Floor({ db, office, config, log, onLastWords: (id, char, text) => voices.say(id, char, text) });
await floor.start(seed);
const desk = new Desk({ db, floor, office, owner: config.owner });

// On a Sprite every socket belongs to the platform's proxy. IP_HEADER names the header it puts the visitor's address in.
let headerNames: string[] = [];
const chat = env.OWN_MODEL ? connect({ model: env.OWN_MODEL, timeoutMs: 12_000 }) : null;
const app = bossApp({
  db, floor, desk, office, config, voices,
  own: chat ? (q) => ownWords(q, chat) : config.mode === 'fake' ? async (q) => { await new Promise((ok) => setTimeout(ok, 1800)); return pretend(q); } : null,
  address: (c) => {
    if (config.mode === 'fake') return getConnInfo(c).remote.address ?? null;
    headerNames = [...c.req.raw.headers.keys()];
    return (env.IP_HEADER && c.req.header(env.IP_HEADER)?.split(',')[0]?.trim()) || null;
  },
});
app.get('*', site(env.WEB_DIST ?? path('../../web/dist')));

const port = Number(env.PORT ?? 8797);
serve({ fetch: app.fetch, port, hostname: config.mode === 'live' ? '0.0.0.0' : '127.0.0.1' });
log(`boss on http://127.0.0.1:${port} mode=${config.mode} ai=${config.aiEnabled}`);

// The 8:00 alarm knocks here. Loopback only, so no visitor and no intern can reach it.
if (env.ALARM_PORT) {
  createServer((req, res) => {
    if (req.method === 'POST' && req.url === '/refresh') {
      try { floor.refresh(); res.end('waiting for a clean Sprite\n'); } catch { res.writeHead(503).end('busy\n'); }
      return;
    }
    if (req.method === 'GET' && req.url === '/headers') { res.end(JSON.stringify(headerNames)); return; }   // names only, to find IP_HEADER
    if (req.method === 'GET' && req.url === '/depth') { res.end(JSON.stringify({ depth: floor.depth(), ...floor.seats() })); return; }
    if (req.method !== 'POST' || req.url !== '/morning') { res.writeHead(404).end(); return; }
    desk.work().then((n) => { log(`morning: ${n} drafted`); res.end(`${n} drafted\n`); }, () => { res.writeHead(503).end('busy\n'); });
  }).listen(Number(env.ALARM_PORT), '127.0.0.1');
}
