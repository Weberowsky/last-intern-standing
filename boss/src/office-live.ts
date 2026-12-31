import { randomBytes } from 'node:crypto';
import { gzipSync } from 'node:zlib';
import type { Persona, Reason } from '../../core/src/index.ts';
import { assertIntern, OfficeError } from './office.ts';
import type { Answer, Office } from './office.ts';

const HOST = 'http://sprite.internal';
type Json = Record<string, unknown>;

interface Discovery { service_grants?: { service_name: string; destinations?: { name: string; status: string }[] }[] }

/** What a brand new intern is made of: the bundled server from intern/ and its settings. */
export interface Kit { code: string; env: Record<string, string> }

/** A small Sprite. Warm instead of suspended when idle, so that its memory is never saved to its disk. */
const SIZE = { max_cpus: 1, max_ram_gb: 1, max_disk_gb: 20, idle_timeout_ms: 30_000, auto_idle: 'warm' };
/**
 * Runs on a new Sprite. Fly does not let a Sprite define services on one it creates, so this happens from the inside.
 * The code comes in pieces: Fly refuses long arguments, and quietly ignores `env` in a command sent by another Sprite.
 */
const PIECE = 4000;
const RECEIVE = 'mkdir -p /home/sprite/intern/disk && cd /home/sprite/intern && if [ "$1" = 0 ]; then rm -f code.b64; fi && printf %s "$2" >> code.b64';
const INSTALL = `set -e
cd /home/sprite/intern
base64 -d code.b64 | gunzip > intern.new
[ "$(wc -c < intern.new)" = "$1" ]
mv intern.new intern.mjs && rm code.b64
shift
node=$(ls -d /usr/local/share/mise/installs/node/*/bin/node | tail -n 1)
exec sprite-env services create intern --restart always --http-port 8090 --env PORT=8090 --env INTERN_DIR=/home/sprite/intern/disk "$@" -- "$node" /home/sprite/intern/intern.mjs`;
export function installCommands(kit: Kit): string[][] {
  const code = gzipSync(kit.code, { level: 9 }).toString('base64');
  const pieces = Array.from({ length: Math.ceil(code.length / PIECE) }, (_, i) => ['/bin/sh', '-c', RECEIVE, 'receive', String(i), code.slice(i * PIECE, (i + 1) * PIECE)]);
  return [...pieces, ['/bin/sh', '-c', INSTALL, 'install', String(Buffer.byteLength(kit.code)), ...Object.entries(kit.env).flatMap(([k, v]) => ['--env', `${k}=${v}`])]];
}
/** Installs that failed on the same Sprite before it is thrown away for a new one. Creating is limited, trying again is not. */
const PATIENT = 5;

/**
 * Real Sprites. boss holds no token: the platform knows which Sprite is calling and checks its service grants.
 */
export class LiveOffice implements Office {
  readonly mode = 'live' as const;
  readonly #fetch: typeof fetch;
  readonly #kit: Kit | null;
  readonly #patience: number;
  readonly #failed = new Map<string, number>();
  /** Without a kit it can only take in clean Sprites that somebody else created. */
  constructor(f: typeof fetch = fetch, kit: Kit | null = null, patienceMs = 45_000) { this.#fetch = f; this.#kit = kit; this.#patience = patienceMs; }

  async #call(url: string, body: Json | undefined, method: string, timeoutMs: number): Promise<{ status: number; ms: number; json: Json }> {
    const t = performance.now();
    let res: Response; let text: string;
    try {
      res = await this.#fetch(url, { method, signal: AbortSignal.timeout(timeoutMs), headers: { 'content-type': 'application/json' }, body: body && JSON.stringify(body) });
      text = await res.text();
    } catch { throw new OfficeError('unreachable', 0, true); }
    let json: Json = {};
    try { json = JSON.parse(text.trim().split('\n').at(-1) ?? '') as Json; } catch { /* some answers have no body */ }
    const ms = Math.round(performance.now() - t);
    const error = json.error as { code?: string } | string | undefined;
    if (!res.ok || error) {
      const code = (typeof error === 'object' ? error.code : error) ?? `http-${res.status}`;
      const after = Number(res.headers.get('retry-after')) * 1000 || 0;
      throw new OfficeError(String(code), res.status, res.status === 402 || res.status === 409 || res.status === 429 || res.status >= 500, after);
    }
    return { status: res.status, ms, json };
  }
  #control(sprite: string, action: string, body: Json = {}, timeoutMs = 60_000) {
    assertIntern(sprite);
    return this.#call(`${HOST}/v1/sprites/${sprite}/control/${action}`, body, 'POST', timeoutMs);
  }
  #intern(sprite: string, path: string, body?: Json, timeoutMs = 30_000) {
    assertIntern(sprite);
    return this.#call(`http://intern--${sprite}.sprite.internal${path}`, body, body ? 'POST' : 'GET', timeoutMs);
  }

  async #discover() { return (await this.#call(`${HOST}/v1/discovery`, undefined, 'GET', 10_000)).json as Discovery; }
  async list() {
    const d = await this.#discover();
    const all = new Map<string, { name: string; status: string }>();
    for (const g of d.service_grants ?? []) for (const x of g.destinations ?? []) if (x.name.startsWith('intern-')) all.set(x.name, { name: x.name, status: x.status });
    return [...all.values()];
  }
  async health(n: string) { return (await this.#intern(n, '/health')).json.ok === true; }
  async assign(n: string, persona: Persona) { await this.#intern(n, '/assign', { persona }); }
  async reply(n: string, message: string) { return String((await this.#intern(n, '/reply', { message })).json.text); }
  async lastWords(n: string, reason: Reason) { return String((await this.#intern(n, '/last-words', { reason }, 12_000)).json.text); }
  async survived(n: string, drop: number, other: Persona, reason: Reason) { await this.#intern(n, '/survived', { drop, other, reason }, 15_000); }

  async diary(n: string) { const { json } = await this.#intern(n, '/memory'); return typeof json.diary === 'string' ? json.diary : ''; }
  async destroy(n: string): Promise<Answer> { const { status, ms } = await this.#control(n, 'destroy'); return { status, ms }; }
  /**
   * There is no GET for other Sprites from inside, so this asks twice: first the platform's list must no longer
   * have the name, then starting it must answer 404 not_found.
   */
  async gone(n: string) {
    if ((await this.list()).some((s) => s.name === n)) return null;
    try { await this.#control(n, 'start'); return null; }
    catch (e) { if (e instanceof OfficeError && e.status === 404 && e.code === 'not_found') return 404 as const; throw e; }
  }
  async checkpoint(n: string, id: string) { await this.#control(n, 'checkpoint', { checkpoint_id: id }); }
  async fork(source: string, checkpoint: string, name: string) {
    assertIntern(name);
    const { json } = await this.#control(source, 'fork', { checkpoint_id: checkpoint, new_sprite_name: name });
    const got = (json.sprite as { name?: string; fork_depth?: number } | undefined) ?? {};
    if ((json.sprite_name ?? got.name) !== name) throw new OfficeError('wrong-name', 0, false);
    return { depth: typeof got.fork_depth === 'number' ? got.fork_depth : null };
  }
  /**
   * A clean Sprite for the survivor: one that is already there, for example from before a restart, or a new one.
   * The persona and the diary move over, and the chain of copies starts again from zero.
   */
  async hireClean(from: string, known: string[]) {
    // Creating is no use without being allowed to install, and an empty Sprite would take the only free place.
    const able = this.#kit !== null && (await this.#discover()).service_grants?.some((g) => g.service_name === 'sprite.exec') === true;
    const well = (n: string) => this.health(n).catch(() => false);
    let fresh = (await this.list()).find((s) => s.status !== 'deleting' && !known.includes(s.name))?.name ?? null;
    if (!fresh && able) fresh = await this.#create();
    if (!fresh) return null;
    if (!(await well(fresh))) {
      if (!able) return null;   // somebody else is still preparing it
      try {
        for (const argv of installCommands(this.#kit!)) {
          const done = (await this.#control(fresh, 'exec', { argv, timeout_ms: 30_000, stream: false }, 40_000)).json as { exit_status?: number; stderr?: string };
          if (done.exit_status !== 0) throw new OfficeError(`exit ${done.exit_status}: ${String(done.stderr ?? '').trim().slice(-160)}`, 0, true);
        }
        const until = Date.now() + this.#patience;
        while (!(await well(fresh))) {
          if (Date.now() > until) throw new OfficeError('never-woke-up', 0, true);
          await new Promise((r) => setTimeout(r, Math.min(500, this.#patience)));
        }
      } catch (e) {
        const n = (this.#failed.get(fresh) ?? 0) + 1; this.#failed.set(fresh, n);
        console.error(`install failed on ${fresh} (${e instanceof OfficeError ? `${e.code} ${e.status}` : 'error'}), try ${n}`);
        if (n >= PATIENT) await this.destroy(fresh).catch(() => {});
        return null;
      }
    }
    const { persona, diary } = (await this.#intern(from, '/memory')).json;
    await this.#intern(fresh, '/memory', { persona, diary });
    return fresh;
  }
  async #create(): Promise<string | null> {
    const name = `intern-${randomBytes(4).toString('hex')}`;
    assertIntern(name);
    try {
      // `name`, not the `id` that sprite-env prints in its example: with `id` Fly picks a name of its own.
      const { json } = await this.#call(`${HOST}/v1/sprites/control/create`, { name, labels: ['intern'], config: SIZE, start: true }, 'POST', 90_000);
      const got = (json.sprite as { name?: string } | undefined)?.name;
      if (got !== name) throw new OfficeError('wrong-name', 0, false);
      return name;
    } catch (e) {
      console.error(`create failed (${e instanceof OfficeError ? `${e.code} ${e.status}` : 'error'})`);
      return null;
    }
  }
  async stayAwake(ms: number) { await this.#call(`${HOST}/v1/self/keep-awake`, { duration_ms: ms }, 'POST', 5000); }
  async maySleep() { await this.#call(`${HOST}/v1/self/keep-awake`, undefined, 'DELETE', 5000); }
}
