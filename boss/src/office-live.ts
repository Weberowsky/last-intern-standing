import type { Persona, Reason } from '../../core/src/index.ts';
import { assertIntern, OfficeError } from './office.ts';
import type { Answer, Office } from './office.ts';

const HOST = 'http://sprite.internal';
type Json = Record<string, unknown>;

interface Discovery { service_grants?: { service_name: string; destinations?: { name: string; status: string }[] }[] }

/**
 * Real Sprites. boss holds no token: the platform knows which Sprite is calling and checks its service grants.
 */
export class LiveOffice implements Office {
  readonly mode = 'live' as const;
  readonly #fetch: typeof fetch;
  constructor(f: typeof fetch = fetch) { this.#fetch = f; }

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

  async list() {
    const d = (await this.#call(`${HOST}/v1/discovery`, undefined, 'GET', 10_000)).json as Discovery;
    const all = new Map<string, { name: string; status: string }>();
    for (const g of d.service_grants ?? []) for (const x of g.destinations ?? []) if (x.name.startsWith('intern-')) all.set(x.name, { name: x.name, status: x.status });
    return [...all.values()];
  }
  async health(n: string) { return (await this.#intern(n, '/health')).json.ok === true; }
  async assign(n: string, persona: Persona) { await this.#intern(n, '/assign', { persona }); }
  async reply(n: string, message: string) { return String((await this.#intern(n, '/reply', { message })).json.text); }
  async lastWords(n: string, reason: Reason) { return String((await this.#intern(n, '/last-words', { reason }, 12_000)).json.text); }
  async survived(n: string, drop: number, other: Persona, reason: Reason) { await this.#intern(n, '/survived', { drop, other, reason }, 15_000); }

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
   * boss never creates Sprites itself. The owner's machine does (ops/fresh.mjs), and boss takes in the newcomer
   * and moves the persona and the diary over.
   */
  async hireClean(from: string, known: string[]) {
    const fresh = (await this.list()).find((s) => s.status !== 'deleting' && !known.includes(s.name));
    if (!fresh || !(await this.health(fresh.name).catch(() => false))) return null;
    const { persona, diary } = (await this.#intern(from, '/memory')).json;
    await this.#intern(fresh.name, '/memory', { persona, diary });
    return fresh.name;
  }
  async stayAwake(ms: number) { await this.#call(`${HOST}/v1/self/keep-awake`, { duration_ms: ms }, 'POST', 5000); }
  async maySleep() { await this.#call(`${HOST}/v1/self/keep-awake`, undefined, 'DELETE', 5000); }
}
