import type { Persona, Reason } from '../../core/src/index.ts';
import { cannedLastWords, cannedReply } from '../../intern/src/canned.ts';
import { internName } from '../../core/src/index.ts';
import { survivedLine, wakeUpLine } from '../../intern/src/diary.ts';
import { assertIntern, OfficeError } from './office.ts';
import type { Office } from './office.ts';

interface FakeSprite { persona: Persona; status: 'warm' | 'deleting'; depth: number; goneAt: number; diary: string[] }

/** Delays in ms, close to what real Sprites measured on 31 December (docs/noc/a-dowod.json). */
export const DELAY = { health: 900, assign: 500, reply: 1500, lastWords: 700, survived: 60, destroy: 340, gone: 1050, checkpoint: 400, fork: 1250, hireClean: 6000 };

/** A pretend account with the rules of the real one: three Sprites, eight levels of copies, slow deletes. */
export class FakeOffice implements Office {
  readonly mode = 'fake' as const;
  readonly sprites = new Map<string, FakeSprite>();
  readonly checkpoints = new Set<string>();
  readonly log: string[] = [];
  /** 1 is realistic, 0 is for tests. */
  readonly #speed: number;
  canHire = true;
  /** Tests make a step fail here. */
  before: (step: string, sprite: string) => void = () => {};
  constructor(speed = 1) { this.#speed = speed; }

  seed(name: string, persona: Persona, depth = 0): void { assertIntern(name); this.sprites.set(name, { persona, status: 'warm', depth, goneAt: 0, diary: [] }); }
  async #step(step: keyof typeof DELAY, sprite: string): Promise<void> {
    this.log.push(`${step} ${sprite}`);
    this.before(step, sprite);
    const ms = DELAY[step] * this.#speed * (0.8 + Math.random() * 0.5);
    if (ms > 0) await new Promise((r) => setTimeout(r, ms));
  }
  #sweep(): void { for (const [n, s] of this.sprites) if (s.status === 'deleting' && Date.now() >= s.goneAt) this.sprites.delete(n); }
  #get(name: string): FakeSprite {
    this.#sweep();
    const s = this.sprites.get(name);
    if (!s || s.status === 'deleting') throw new OfficeError('not_found', 404, false);
    return s;
  }
  async list() { this.#sweep(); return [...this.sprites].map(([name, s]) => ({ name, status: s.status as string })); }
  async health(n: string) { await this.#step('health', n); return this.sprites.get(n)?.status === 'warm'; }
  async assign(n: string, p: Persona) { await this.#step('assign', n); const s = this.#get(n); const was = internName(s.persona) === internName(p) ? null : internName(s.persona); s.persona = p; s.diary.push(wakeUpLine(p, was)); }
  async reply(n: string, m: string) { await this.#step('reply', n); return cannedReply(this.#get(n).persona, m); }
  async lastWords(n: string, r: Reason) { await this.#step('lastWords', n); return cannedLastWords(this.#get(n).persona, r); }
  async survived(n: string, drop: number, other: Persona, reason: Reason) { await this.#step('survived', n); const s = this.#get(n); s.diary.push(survivedLine(s.persona, other, reason, drop)); }
  async diary(n: string) { return this.#get(n).diary.map((l) => `- ${l}\n`).join(''); }
  async destroy(n: string) {
    assertIntern(n);
    const t = Date.now();
    await this.#step('destroy', n);
    const s = this.#get(n);
    s.status = 'deleting'; s.goneAt = Date.now() + DELAY.gone * this.#speed;
    return { status: 200, ms: Date.now() - t };
  }
  async gone(n: string) { this.#sweep(); return this.sprites.has(n) ? null : 404; }
  async checkpoint(n: string, id: string) { await this.#step('checkpoint', n); this.#get(n); this.checkpoints.add(`${n}@${id}`); }
  #room(n: string): void {
    this.#sweep();
    // In this order, like the real one (seen on 31 December).
    if (this.sprites.size >= 2) throw new OfficeError('free_plan_limit', 402, true);
    if (this.sprites.has(n)) throw new OfficeError('already_exists', 409, false);
  }
  async fork(source: string, cp: string, n: string) {
    assertIntern(n);
    await this.#step('fork', source);
    const s = this.#get(source);
    if (!this.checkpoints.has(`${source}@${cp}`)) throw new OfficeError('checkpoint_not_found', 404, false);
    this.#room(n);
    if (s.depth + 1 > 8) throw new OfficeError('fork_depth_exceeded', 409, false);
    this.sprites.set(n, { persona: s.persona, status: 'warm', depth: s.depth + 1, goneAt: 0, diary: [...s.diary] });
    return { depth: s.depth + 1 };
  }
  async hireClean(from: string) {
    const n = `intern-${Math.random().toString(16).slice(2, 10).padEnd(8, '0')}`;
    await this.#step('hireClean', n);
    if (!this.canHire) return null;
    const s = this.#get(from);
    this.#room(n);
    this.sprites.set(n, { persona: s.persona, status: 'warm', depth: 0, goneAt: 0, diary: [...s.diary] });
    return n;
  }
  async stayAwake() {}
  async maySleep() {}
}
