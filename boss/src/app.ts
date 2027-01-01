import { createHash, randomBytes, timingSafeEqual } from 'node:crypto';
import { Hono } from 'hono';
import type { Context } from 'hono';
import { bodyLimit } from 'hono/body-limit';
import { getCookie, setCookie } from 'hono/cookie';
import emails from '../../content/data/emails.json' with { type: 'json' };
import type { Building, Diary } from '../../core/src/index.ts';
import { cleanPersona, isPersona, isReason } from '../../intern/src/persona.ts';
import type { Config } from './config.ts';
import type { Db } from './db.ts';
import { dayOf } from './db.ts';
import { deskPage } from './desk-page.ts';
import { isMark } from './desk.ts';
import type { Desk } from './desk.ts';
import { diaryPage, internPage } from './intern-page.ts';
import { FloorError } from './floor.ts';
import type { Floor } from './floor.ts';
import type { Office } from './office.ts';
import { readOwn } from './own.ts';
import type { OwnRequest, OwnWords } from '../../core/src/index.ts';
import type { Voices } from './voice.ts';

export const MAX_PLAYER_MESSAGE = 300;
const PRESETS = new Map(emails.filter((e) => e.when === 'real').map((e) => [e.id, e.text]));

interface Deps { db: Db; floor: Floor; desk: Desk; office: Office; config: Config; /** null when the platform does not say who is calling. */
  address: (c: Context) => string | null; now?: () => number;
  /** Turns a typed complaint into a copy that took it literally. Missing when there is no AI. */
  own?: ((q: OwnRequest) => Promise<OwnWords | null>) | null;
  voices?: Voices | null }
type Body = Record<string, unknown>;

export function bossApp({ db, floor, desk, office, config, address, now = Date.now, own = null, voices = null }: Deps): Hono {
  const app = new Hono();
  app.onError((e, c) => {
    if (e instanceof FloorError) return c.json({ error: e.message }, e.status);
    console.error(`500 ${c.req.method} ${e.name}`);   // never the message: it could quote the visitor
    return c.json({ error: 'internal' }, 500);
  });
  app.use('/api/*', bodyLimit({ maxSize: 8 * 1024, onError: (c) => c.json({ error: 'too-big' }, 413) }));
  app.use('/desk/*', bodyLimit({ maxSize: 32 * 1024, onError: (c) => c.json({ error: 'too-big' }, 413) }));

  // Addresses are not kept: only a hash with a salt that changes every day. Without an address a cookie has to do;
  // whoever clears it gets another go, and the daily limit still holds.
  const person = (c: Context) => {
    let who = address(c);
    if (who === null) {
      who = getCookie(c, 'lis') ?? '';
      if (!/^[0-9a-f]{32}$/.test(who)) setCookie(c, 'lis', who = randomBytes(16).toString('hex'), { httpOnly: true, sameSite: 'Lax', secure: true, path: '/api', maxAge: 86_400 });
    }
    const day = dayOf(now());
    let salt = db.get<{ day: string; salt: string }>('salt');
    if (salt?.day !== day) db.set('salt', salt = { day, salt: randomBytes(16).toString('hex') });
    return createHash('sha256').update(salt.salt + who).digest('hex').slice(0, 24);
  };
  const body = async (c: Context): Promise<Body> => {
    const b: unknown = await c.req.json().catch(() => null);
    if (typeof b !== 'object' || b === null || Array.isArray(b)) throw new FloorError('bad-request', 400);
    return b as Body;
  };

  app.get('/api/health', (c) => c.json({ ok: true, mode: config.mode }));
  app.get('/api/floor', (c) => { c.header('cache-control', 'no-store'); const who = person(c);
    return c.json({ ...floor.view(who, c.req.query('code'), c.req.query('place')), own: ownLeft(who) });
  });

  app.post('/api/floor/enter', async (c) => {
    const b = await body(c);
    if (!isPersona(b.persona)) throw new FloorError('bad-persona', 400);
    return c.json(floor.enter(cleanPersona(b.persona), person(c), b.code, b.place));
  });
  app.post('/api/floor/line', async (c) => c.json(floor.join(person(c), (await body(c)).code)));

  app.post('/api/floor/ask', async (c) => {
    const b = await body(c);
    const text = b.preset !== undefined ? PRESETS.get(String(b.preset)) : b.message;
    if (typeof text !== 'string' || !text.trim() || text.length > MAX_PLAYER_MESSAGE) throw new FloorError('bad-message', 400);
    return c.json(await floor.ask(b.ticket, text.trim()));
  });

  app.post('/api/floor/drop', async (c) => {
    const b = await body(c);
    if (b.lane !== 'L' && b.lane !== 'R') throw new FloorError('bad-lane', 400);
    if (!isReason(b.reason)) throw new FloorError('bad-reason', 400);
    return c.json(floor.drop(b.ticket, b.lane, b.reason));
  });
  app.get('/api/floor/drops/:id', (c) => { c.header('cache-control', 'no-store'); return c.json(floor.progress(Number(c.req.param('id')) || 0)); });

  // Asked for at the moment of the drop, so this waits until the words exist and somebody has said them. 204: read the caption.
  app.get('/api/floor/drops/:id/voice', async (c) => {
    const id = Number(c.req.param('id')) || 0, until = Date.now() + 14_000;
    for (let d = floor.progress(id).drop; voices?.on; d = floor.progress(id).drop) {
      const said = voices.get(id);
      if (said) { const b = await said; if (!b) break; c.header('cache-control', 'private, max-age=3600'); return c.body(b, 200, { 'content-type': 'audio/mpeg' }); }
      if (d.lastWords || Date.now() > until) break;
      await new Promise((r) => setTimeout(r, 80));
    }
    return c.body(null, 204);
  });

  const ownUsed = () => { const day = dayOf(now()), u = db.get<{ day: string; total: number; by: Record<string, number> }>('own'); return u?.day === day ? u : { day, total: 0, by: {} }; };
  const ownLeft = (who: string) => { const n = ownUsed(); return !!own && config.aiEnabled && n.total < config.ownPerDay && (n.by[who] ?? 0) < config.ownPerPerson; };
  // The practice floors need no server, except for this. The text goes to the model and nowhere else: no log, no database.
  app.post('/api/practice/own', async (c) => {
    const q = readOwn(await body(c));
    if (!q) throw new FloorError('bad-request', 400);
    if (!own || !config.aiEnabled) throw new FloorError('ai-off', 503);
    const who = person(c), n = ownUsed();
    if (!ownLeft(who)) throw new FloorError('daily-limit', 429);
    n.total++; n.by[who] = (n.by[who] ?? 0) + 1; db.set('own', n);
    const words = await own(q).catch(() => null);
    return words ? c.json(words) : c.json({ error: 'no-words' }, 502);
  });

  let servers: { at: number; list: { name: string; status: string }[] } = { at: 0, list: [] };
  app.get('/api/building', async (c) => {
    if (now() - servers.at > 3000) servers = { at: now(), list: await office.list().catch(() => servers.list) };
    const seats = floor.seats();
    const status = (n: string) => servers.list.find((s) => s.name === n)?.status ?? 'being copied';
    const out: Building = {
      accounting: db.accounting(),
      servers: [
        { name: 'boss', role: 'boss', status: 'running' },
        { name: seats.champion, role: 'champion', status: status(seats.champion) },
        ...(seats.challenger ? [{ name: seats.challenger, role: 'challenger' as const, status: status(seats.challenger) }] : []),
      ],
      basement: db.basement(24),
      diary: db.get<Diary>('diary'),
      shift: desk.shift(),
      samples: desk.samples(),
    };
    return c.json(out);
  });
  app.get('/api/interns/:id', (c) => { c.header('cache-control', 'no-store'); const k = db.career(Number(c.req.param('id')) || 0); return k ? c.json(k) : c.json({ error: 'no-such-intern' }, 404); });
  app.all('/api/*', (c) => c.json({ error: 'not-found' }, 404));

  // Pages for people who come from a link, with their own preview text. Previews want an absolute address.
  const origin = (c: Context) => { const u = new URL(c.req.url), host = c.req.header('host') ?? u.host; return `${/^(localhost|127\.)/.test(host) ? 'http' : 'https'}://${host}`; };
  app.get('/i/:id', async (c, next) => { const k = db.career(Number(c.req.param('id')) || 0); if (!k) return next(); c.header('cache-control', 'no-store'); return c.html(internPage(k, origin(c))); });
  app.get('/diary', (c) => { c.header('cache-control', 'no-store'); return c.html(diaryPage(db.get<Diary>('diary'), config.mode, origin(c))); });

  // The owner's page. A wrong key looks exactly like a page that does not exist.
  const digest = (s: string) => createHash('sha256').update(s).digest();
  const opens = (key: string) => config.deskKey !== null && timingSafeEqual(digest(key), digest(config.deskKey));
  app.use('/desk/:key/*', async (c, next) => {
    if (!opens(c.req.param('key') ?? '')) return c.json({ error: 'not-found' }, 404);
    c.header('cache-control', 'no-store'); c.header('referrer-policy', 'no-referrer'); c.header('x-robots-tag', 'noindex');
    await next();
  });
  app.get('/desk/:key', (c) => (opens(c.req.param('key')) ? c.html(deskPage) : c.json({ error: 'not-found' }, 404)));
  app.get('/desk/:key/api/state', (c) => c.json({ mail: desk.today(), line: desk.shift()?.line ?? null, champion: floor.view('desk').champion.name }));
  app.post('/desk/:key/api/messages', async (c) => {
    const b = await body(c);
    if (typeof b.text !== 'string' || !b.text.trim() || b.text.length > 2000) throw new FloorError('bad-message', 400);
    desk.add(typeof b.sender === 'string' ? b.sender : '', b.text.trim());
    return c.json({ ok: true });
  });
  app.post('/desk/:key/api/work', async (c) => c.json({ drafted: await desk.work() }));
  app.post('/desk/:key/api/mark', async (c) => {
    const b = await body(c);
    if (!Number.isInteger(b.id) || !isMark(b.mark)) throw new FloorError('bad-request', 400);
    return c.json({ ok: desk.mark(b.id as number, b.mark) });
  });
  app.all('/desk/*', (c) => c.json({ error: 'not-found' }, 404));
  return app;
}
