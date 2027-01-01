import { createHash, randomBytes, randomInt, timingSafeEqual } from 'node:crypto';
import { internName, WORTH_WAITING } from '../../core/src/index.ts';
import type { Answers, Diary, DropProgress, FloorPhase, FloorState, Lane, Persona, Place, Reason, Ticket } from '../../core/src/index.ts';
import { readDiary } from '../../intern/src/diary.ts';
import { cannedLastWords } from '../../intern/src/canned.ts';
import type { Config, Seat } from './config.ts';
import { dayOf } from './db.ts';
import type { Db } from './db.ts';
import { assertIntern, OfficeError } from './office.ts';
import type { Office } from './office.ts';

type Phase = Exclude<FloorPhase, 'RESTING'>;
type Who = 'champion' | 'challenger';

interface Visit { ticket: string; expiresAt: number; judge: boolean; person: string; persona: Persona; assigned: boolean; left: Who | null }

/** One drop in progress. Written before every step, so a restart continues where it stopped. */
interface Job {
  drop: number | null;        // null: nobody was dropped, an intern is being replaced
  loser: { sprite: string; persona: Persona } | null;
  reason: Reason | null;
  startedAt: number;
  destroyFrom: number | null;
  checkpoint: string | null;
  fresh: string | null;
  forkFrom: number | null;
  /** The end of a fork chain. try: use a clean Sprite if there is one. wait: do not copy until there is one. */
  clean: 'no' | 'try' | 'wait';
  /** The survivor's old computer, after it moved to a clean one. */
  discard: string | null;
}
/** Somebody in line. Only in memory: after a restart the pages simply ask for a place again. */
interface Waiting { place: string; person: string; judge: boolean; seen: number; turnFrom: number | null }
interface State {
  phase: Phase;
  champion: Seat & { survived: number };
  challenger: { sprite: string; depth: number } | null;
  visit: Visit | null;
  job: Job | null;
  restUntil: number;
}

/** Fly allows 8 ancestors. From 7 on the survivor moves to a clean Sprite: only its files go along, and the count starts again. */
export const MOVE_AT_DEPTH = 7;
export const MAX_DEPTH = 8;
/** A normal drop takes 4 to 7 seconds. After this long the site stops promising a time. */
export const JAMMED_MS = 60_000;
/** The page asks every 2.5 seconds. Whoever stays silent for this long has closed it. */
export const GONE_MS = 15_000;
const LINE_MAX = 40, PLACES_PER_PERSON = 3;
/** What one visit takes when people read, for the guess on the page. */
const VISIT_MS = 60_000;

export class FloorError extends Error {
  readonly status: 400 | 404 | 409 | 429 | 502 | 503;
  constructor(code: string, status: 400 | 404 | 409 | 429 | 502 | 503 = 409) { super(code); this.status = status; }
}

export interface Seed { champion: Seat; challenger: { sprite: string; depth: number } | null }
interface Deps { db: Db; office: Office; config: Config; now?: () => number; sleep?: (ms: number) => Promise<void>; log?: (line: string) => void;
  /** Told about last words that were written on the spot, so that somebody can say them. */
  onLastWords?: (drop: number, char: Persona['char'], text: string) => void }

const hash = (s: string) => createHash('sha256').update(s).digest('hex');
const same = (a: string, b: string) => timingSafeEqual(Buffer.from(hash(a)), Buffer.from(hash(b)));

export class Floor {
  readonly #db: Db; readonly #office: Office; readonly #config: Config;
  readonly #now: () => number; readonly #sleep: (ms: number) => Promise<void>; readonly #log: (line: string) => void;
  #state!: State;
  #assigning: Promise<void> | null = null;
  #working: Promise<void> | null = null;
  #deskBusy = false;
  #line: Waiting[] = [];
  readonly #missed = new Map<string, number>();
  #stopped = false;
  readonly #onLastWords: NonNullable<Deps['onLastWords']>;

  constructor(d: Deps) {
    this.#db = d.db; this.#office = d.office; this.#config = d.config;
    this.#now = d.now ?? Date.now;
    this.#sleep = d.sleep ?? ((ms) => new Promise((r) => setTimeout(r, ms)));
    this.#log = d.log ?? (() => {});
    this.#onLastWords = d.onLastWords ?? (() => {});
  }

  /** Call once. Continues an interrupted drop and replaces interns that went missing. */
  async start(seed: Seed): Promise<void> {
    const saved = this.#db.get<State>('floor');
    this.#state = saved ?? { phase: 'READY', champion: { ...seed.champion, survived: 0 }, challenger: seed.challenger, visit: null, job: null, restUntil: 0 };
    const s = this.#state;
    if (s.phase === 'REPLY') { s.phase = 'ASSIGN'; }  // the message was never stored, so the visitor asks again
    if (s.visit) s.visit.assigned = false;
    this.#save();
    if (s.job) { this.#log(`resume ${s.phase}`); this.#work(); return; }
    if (!saved) await this.#sitDown();
    await this.#rollCall(seed);
    if (!this.#state.job) void this.#readDiary();
  }
  /** Read while the champion is awake anyway, so that visitors of the page never wake anybody. */
  async #readDiary(): Promise<void> {
    const { sprite, persona } = this.#state.champion;
    const md = await this.#office.diary(sprite).catch(() => null);
    if (md === null || sprite !== this.#state.champion.sprite || this.#stopped) return;
    this.#db.set('diary', { name: internName(persona), sprite, at: new Date(this.#now()).toISOString(), lines: readDiary(md).slice(-60) } satisfies Diary);
  }
  /** Tests: pretend the process died. */
  kill(): void { this.#stopped = true; }
  async settled(): Promise<void> { while (this.#working) await this.#working; }

  // ---- what the site sees

  isJudge(code: unknown): boolean { return typeof code === 'string' && this.#config.judgeCode !== null && same(code, this.#config.judgeCode); }

  view(person: string, code?: unknown, place?: unknown): FloorState {
    this.#expire();
    const s = this.#state;
    const now = this.#now();
    const mine = this.#line.find((w) => w.place === place);
    if (mine) mine.seen = now;
    this.#moveUp(now);
    const { why, ms } = this.#door(person, this.isJudge(code), now, place);
    const at = this.#line.findIndex((w) => w.place === place);
    const turnFrom = this.#line[at]?.turnFrom ?? null;
    return {
      phase: s.phase === 'READY' && s.restUntil > now ? 'RESTING' : s.phase,
      mode: this.#office.mode,
      open: why === null, opensInMs: ms, why,
      champion: { name: internName(s.champion.persona), char: s.champion.persona.char, dropsSurvived: s.champion.survived },
      replay: this.#db.basement(1)[0] ?? null,
      line: {
        length: this.#line.length,
        ahead: at < 0 ? null : at,
        etaMs: at < 0 ? null : at * VISIT_MS + this.#untilFree(now),
        turnMs: turnFrom === null ? null : Math.max(0, turnFrom + this.#config.turnMs - now),
        missed: typeof place === 'string' && this.#missed.has(place),
      },
      live: s.job && s.job.drop !== null ? this.#db.drop(s.job.drop)?.drop ?? null : null,
    };
  }

  // ---- the line

  /** Judges with the code go before everybody else, but behind other judges. */
  join(person: string, code?: unknown): Place {
    this.#expire();
    const now = this.#now(); const judge = this.isJudge(code);
    this.#moveUp(now);
    const { why } = this.#closed(person, judge, now);
    if (why && !WORTH_WAITING.includes(why)) throw new FloorError(why);
    if (this.#line.length >= LINE_MAX || this.#line.filter((w) => w.person === person).length >= PLACES_PER_PERSON) throw new FloorError('line-full');
    const w: Waiting = { place: randomBytes(12).toString('hex'), person, judge, seen: now, turnFrom: null };
    const before = judge ? this.#line.findIndex((x) => !x.judge) : -1;
    this.#line.splice(before < 0 ? this.#line.length : before, 0, w);
    this.#moveUp(now);
    return { place: w.place };
  }

  /** Lets go of people who left, and of whoever does not walk in when the door is open. */
  #moveUp(now: number): void {
    for (const [place, at] of this.#missed) if (now - at > 600_000) this.#missed.delete(place);
    this.#line = this.#line.filter((w) => now - w.seen <= GONE_MS);
    for (let first; (first = this.#line[0]);) {
      const { why } = this.#closed(first.person, first.judge, now);
      if (why && !WORTH_WAITING.includes(why)) { this.#line.shift(); continue; }   // their page shows the new reason
      if (why) first.turnFrom = null; else first.turnFrom ??= now;
      if (first.turnFrom === null || now - first.turnFrom < this.#config.turnMs) return;
      this.#missed.set(first.place, now);
      this.#line.shift();
    }
  }

  #untilFree(now: number): number {
    const s = this.#state;
    if (s.visit) return Math.min(VISIT_MS / 2, s.visit.expiresAt - now) + 8000 + this.#config.cooldownMs;
    if (s.job) return 6000 + this.#config.cooldownMs;
    return Math.max(0, s.restUntil - now);
  }

  /** #closed, and then the line. The judge code does not wait behind visitors when the floor is free. */
  #door(person: string, judge: boolean, now: number, place: unknown): { why: FloorState['why']; ms: number | null } {
    const c = this.#closed(person, judge, now);
    const first = this.#line[0];
    if (c.why || !first || first.place === place || (judge && !first.judge)) return c;
    return { why: 'queue', ms: null };
  }

  #closed(person: string, judge: boolean, now: number): { why: FloorState['why']; ms: number | null } {
    const c = this.#config; const s = this.#state;
    if (!c.aiEnabled) return { why: 'ai-off', ms: null };
    const day = dayOf(now);
    const used = this.#db.dropsOn(day);
    if (used.all >= c.dropsPerDay || (!judge && used.players >= c.dropsPerDay - c.reservedForJudges)) return { why: 'daily-limit', ms: untilTomorrow(now) };
    if (this.#asks(day) >= c.asksPerDay * (judge ? 1.25 : 1)) return { why: 'daily-limit', ms: untilTomorrow(now) };
    if (!judge && c.onePerDay) {
      const v = this.#db.visit(day, person);
      if (v.drops > 0 || v.enters >= c.entersPerDay) return { why: 'one-per-day', ms: untilTomorrow(now) };
    }
    if (s.visit) return { why: 'busy', ms: Math.max(1000, s.visit.expiresAt - now) };
    if (s.job && (s.job.clean === 'wait' || now - s.job.startedAt > JAMMED_MS)) return { why: 'copier', ms: null };
    if (s.job && s.job.drop === null) return { why: 'replacing', ms: null };
    if (s.phase !== 'READY') return { why: 'busy', ms: 6000 + (judge ? 0 : c.cooldownMs) };
    if (this.#deskBusy) return { why: 'desk', ms: null };
    if (!s.challenger) return { why: 'replacing', ms: null };
    if (!judge && s.restUntil > now) return { why: 'resting', ms: s.restUntil - now };
    return { why: null, ms: null };
  }

  #asks(day: string): number { const a = this.#db.get<{ day: string; n: number }>('asks'); return a?.day === day ? a.n : 0; }

  enter(persona: Persona, person: string, code?: unknown, place?: unknown): Ticket {
    this.#expire();
    const now = this.#now();
    const judge = this.isJudge(code);
    this.#moveUp(now);
    const { why } = this.#door(person, judge, now, place);
    if (why) throw new FloorError(why);
    this.#line = this.#line.filter((w) => w.place !== place);
    const ticket = randomBytes(24).toString('hex');
    if (!judge) this.#db.countVisit(dayOf(now), person, 'enters');
    this.#state.visit = { ticket: hash(ticket), expiresAt: now + this.#config.ticketMs, judge, person, persona, assigned: false, left: null };
    this.#to('ASSIGN');
    void this.#office.stayAwake(this.#config.ticketMs * 2).catch(() => {});
    void this.#office.health(this.#state.champion.sprite).catch(() => {});  // wake it while the visitor types
    void this.#assign().catch(() => {});
    return { ticket, expiresInMs: this.#config.ticketMs };
  }

  #assign(): Promise<void> {
    const s = this.#state; const v = s.visit;
    if (!v || !s.challenger) return Promise.reject(new FloorError('ticket-expired'));
    if (v.assigned) return Promise.resolve();
    return this.#assigning ??= this.#office.assign(s.challenger.sprite, v.persona)
      .then(() => { v.assigned = true; this.#save(); })
      .finally(() => { this.#assigning = null; });
  }

  #holder(ticket: unknown): Visit {
    this.#expire();
    const v = this.#state.visit;
    if (typeof ticket !== 'string' || !v || v.ticket !== hash(ticket)) throw new FloorError('ticket-expired');
    return v;
  }

  /** The message lives in this call only. */
  async ask(ticket: unknown, message: string): Promise<Answers> {
    const v = this.#holder(ticket);
    const s = this.#state;
    if (s.phase !== 'ASSIGN') throw new FloorError('already-asked');
    const day = dayOf(this.#now());
    this.#db.set('asks', { day, n: this.#asks(day) + 1 });
    this.#to('REPLY');
    try {
      await this.#assign();
      const [a, b] = await Promise.all([this.#answer(s.champion.sprite, message), this.#answer(s.challenger!.sprite, message)]);
      if (a === null && b === null) throw new OfficeError('nobody-answered', 0, true);
      const champion = a ?? '', challenger = b ?? '';
      v.left = randomInt(2) === 0 ? 'champion' : 'challenger';
      v.expiresAt = this.#now() + this.#config.ticketMs;
      this.#to('CHOOSE');
      const quiet: Who | null = a === null ? 'champion' : b === null ? 'challenger' : null;
      return {
        ...(v.left === 'champion' ? { left: champion, right: challenger } : { left: challenger, right: champion }),
        ...(quiet && { silent: quiet === v.left ? 'L' as const : 'R' as const }),
      };
    } catch {
      // Nobody was dropped, so it costs the visitor nothing: same ticket, try again.
      v.expiresAt = this.#now() + this.#config.ticketMs;
      this.#to('ASSIGN');
      void this.#checkBoth();
      throw new FloorError('reply-failed', 502);
    }
  }

  /**
   * Asks twice. null: the computer is fine but nothing came out, and one silent intern is still a choice.
   * A computer that does not answer at all is a different problem, so that one throws.
   */
  async #answer(sprite: string, message: string): Promise<string | null> {
    const from = this.#now();
    try { return await this.#office.reply(sprite, message); } catch (e) {
      if (this.#now() - from < 10_000) try { return await this.#office.reply(sprite, message); } catch { /* it had its chance */ }
      if (await this.#office.health(sprite).catch(() => false)) return null;
      throw e;
    }
  }

  drop(ticket: unknown, lane: Lane, reason: Reason): { id: number } {
    // The answer to the first click may get lost on the way. The second click must not look like a failure.
    const done = this.#db.get<{ ticket: string; id: number }>('last-drop');
    if (typeof ticket === 'string' && done?.ticket === hash(ticket)) return { id: done.id };
    const v = this.#holder(ticket);
    const s = this.#state;
    if (s.phase !== 'CHOOSE' || !v.left || !s.challenger) throw new FloorError('nothing-to-drop');
    const dropped: Who = (lane === 'L') === (v.left === 'champion') ? 'champion' : 'challenger';
    const own = { sprite: s.challenger.sprite, persona: v.persona, depth: s.challenger.depth };
    const loser = dropped === 'champion' ? s.champion : own;
    const survivor = dropped === 'champion' ? { ...own, survived: 1 } : { ...s.champion, survived: s.champion.survived + 1 };
    const now = this.#now();
    const id = this.#db.atomically(() => {
      const n = this.#db.addDrop({
        at: now, judge: v.judge, droppedOwn: dropped === 'challenger',
        drop: { name: internName(loser.persona), char: loser.persona.char, reason, sprite: loser.sprite, survivor: internName(survivor.persona), survivorWasChampion: dropped === 'challenger', mode: this.#office.mode },
      });
      if (!v.judge) this.#db.countVisit(dayOf(now), v.person, 'drops');
      this.#db.set('last-drop', { ticket: v.ticket, id: n });
      s.champion = survivor; s.challenger = null; s.visit = null;
      s.job = { drop: n, loser: { sprite: loser.sprite, persona: loser.persona }, reason, startedAt: now, destroyFrom: null, checkpoint: null, fresh: null, forkFrom: null, clean: survivor.depth >= MOVE_AT_DEPTH ? 'try' : 'no', discard: null };
      s.phase = 'DROP';
      this.#save();
      return n;
    });
    this.#work();
    return { id };
  }

  progress(id: number): DropProgress {
    const row = this.#db.drop(id);
    if (!row) throw new FloorError('no-such-drop', 404);
    const s = this.#state;
    return { id, phase: s.job?.drop === id ? s.phase : 'READY', gone: row.drop.goneStatus === 404, droppedOwn: row.droppedOwn, drop: row.drop };
  }

  seats(): { champion: string; challenger: string | null } { return { champion: this.#state.champion.sprite, challenger: this.#state.challenger?.sprite ?? this.#state.job?.fresh ?? null }; }

  /** The champion's morning job. Holds the trapdoor shut while it works. */
  async withChampion<T>(f: (sprite: string, name: string) => Promise<T>, waitMs = 180_000): Promise<T> {
    const until = this.#now() + waitMs;
    for (;;) {
      this.#expire();
      if (this.#state.phase === 'READY' && !this.#state.visit && !this.#deskBusy) break;
      if (this.#now() > until) throw new FloorError('busy');
      await this.#sleep(500);
    }
    this.#deskBusy = true;
    try {
      void this.#office.stayAwake(waitMs).catch(() => {});
      return await f(this.#state.champion.sprite, internName(this.#state.champion.persona));
    } finally { this.#deskBusy = false; void this.#office.maySleep().catch(() => {}); }
  }

  // ---- state

  #save(): void { this.#db.set('floor', this.#state); }
  #to(phase: Phase): void { this.#state.phase = phase; this.#save(); }
  #expire(): void {
    const s = this.#state;
    if (s.visit && (s.phase === 'ASSIGN' || s.phase === 'CHOOSE') && s.visit.expiresAt <= this.#now()) { s.visit = null; this.#to('READY'); }
  }

  // ---- the drop itself

  #work(): void {
    this.#working ??= this.#run().finally(() => { this.#working = null; if (this.#state.job && !this.#stopped) this.#work(); });
  }

  async #run(): Promise<void> {
    let tries = 0;
    let step: Phase | null = null;
    while (this.#state.job && !this.#stopped) {
      const s = this.#state;
      if (step !== s.phase) { tries = 0; step = s.phase; }
      try {
        // Awake for the length of a normal drop. If something is badly wrong, boss may sleep and go on later.
        if (this.#now() - s.job!.startedAt < 600_000) void this.#office.stayAwake(120_000).catch(() => {});
        await this.#step(s, s.job!);
      } catch (e) {
        if (this.#stopped) return;
        const known = e instanceof OfficeError ? e : null;
        tries++;
        this.#log(`${s.phase} failed (${known?.code ?? 'error'} ${known?.status ?? ''}), try ${tries}`);
        await this.#sleep(Math.max(known?.afterMs ?? 0, Math.min(500 * 2 ** tries, 30_000)));
      }
    }
  }

  async #step(s: State, job: Job): Promise<void> {
    switch (s.phase) {
      case 'DROP': return this.#to('LAST_WORDS');

      case 'LAST_WORDS': {
        const { loser, reason, drop } = job;
        if (loser && reason && drop !== null) {
          const text = await this.#office.lastWords(loser.sprite, reason).catch(() => cannedLastWords(loser.persona, reason));
          this.#db.patchDrop(drop, { lastWords: text });
          // The prepared ones were recorded long ago and are on the site already.
          if (text !== cannedLastWords(loser.persona, reason)) this.#onLastWords(drop, loser.persona.char, text);
        }
        return this.#to('DESTROY');
      }

      case 'DESTROY': {
        if (job.loser) {
          job.destroyFrom ??= this.#now(); this.#save();
          try {
            const { status } = await this.#office.destroy(job.loser.sprite);
            if (job.drop !== null) this.#db.patchDrop(job.drop, { destroyStatus: status });
          } catch (e) {
            // After a restart it may already be gone. That is what we wanted, but we do not invent a status for it.
            if (!(e instanceof OfficeError && e.status === 404)) throw e;
          }
          const gone = await this.#untilGone(job.loser.sprite);
          if (job.drop !== null) this.#db.patchDrop(job.drop, { goneStatus: gone, destroyMs: this.#now() - job.destroyFrom });
        }
        return this.#to('CHECKPOINT');
      }

      case 'CHECKPOINT': {
        if (job.drop !== null && job.loser && job.reason) await this.#office.survived(s.champion.sprite, job.drop, job.loser.persona, job.reason).catch(() => {});
        if (job.clean !== 'no') {
          const known = [s.champion.sprite, ...(job.loser ? [job.loser.sprite] : [])];
          const name = await this.#office.hireClean(s.champion.sprite, known);
          if (name) {
            assertIntern(name);
            job.discard = s.champion.sprite;
            s.champion = { ...s.champion, sprite: name, depth: 0 };
          } else if (job.clean === 'wait' || s.champion.depth >= MAX_DEPTH) throw new OfficeError('waiting-for-a-clean-sprite', 0, true);
          job.clean = 'no'; this.#save();
        }
        if (job.discard) {
          await this.#office.destroy(job.discard).catch((e) => { if (!(e instanceof OfficeError && e.status === 404)) throw e; });
          await this.#untilGone(job.discard);
          job.discard = null;
        }
        job.checkpoint ??= `lis-${randomBytes(5).toString('hex')}`; this.#save();
        try { await this.#office.checkpoint(s.champion.sprite, job.checkpoint); }
        catch (e) { if (!(e instanceof OfficeError && e.code === 'checkpoint_already_exists')) throw e; }
        job.fresh = `intern-${randomBytes(4).toString('hex')}`;
        return this.#to('FORK');
      }

      case 'FORK': {
        const fresh = job.fresh!;
        job.forkFrom ??= this.#now(); this.#save();
        let depth = s.champion.depth + 1;
        try {
          depth = (await this.#office.fork(s.champion.sprite, job.checkpoint!, fresh)).depth ?? depth;
        } catch (e) {
          const code = e instanceof OfficeError ? e.code : '';
          if (code === 'checkpoint_not_found') { job.checkpoint = null; this.#to('CHECKPOINT'); throw e; }
          if (/depth/.test(code)) { job.clean = 'wait'; job.checkpoint = null; this.#to('CHECKPOINT'); throw e; }
          // Boss may have died after Fly made the copy. Then Fly says already_exists, or free_plan_limit when it
          // counts Sprites before it looks at names. Our own name in the list settles it.
          if (code !== 'already_exists' && !(await this.#office.list()).some((x) => x.name === fresh && x.status !== 'deleting')) throw e;
        }
        s.challenger = { sprite: fresh, depth };
        return this.#to('HEALTH');
      }

      case 'HEALTH': {
        const fresh = s.challenger!.sprite;
        for (let i = 0; i < 12; i++) {
          if (await this.#office.health(fresh).catch(() => false)) {
            if (job.drop !== null && job.forkFrom !== null) this.#db.patchDrop(job.drop, { forkMs: this.#now() - job.forkFrom });
            const dropped = job.drop !== null;
            s.job = null;
            if (dropped) s.restUntil = this.#now() + this.#config.cooldownMs;
            this.#to('READY');
            void this.#readDiary();
            void this.#office.maySleep().catch(() => {});
            return;
          }
          await this.#sleep(1000);
        }
        // A copy that never wakes up is replaced by another one.
        this.#log(`${fresh} never became healthy`);
        await this.#office.destroy(fresh).catch(() => {});
        await this.#untilGone(fresh);
        s.challenger = null; job.checkpoint = null; job.fresh = null; job.forkFrom = null;
        return this.#to('CHECKPOINT');
      }
      default: throw new Error(`no step for ${s.phase}`);
    }
  }

  async #untilGone(sprite: string): Promise<404> {
    for (let i = 0; i < 300; i++) {
      const g = await this.#office.gone(sprite);
      if (g === 404) return g;
      await this.#sleep(200);
    }
    throw new OfficeError('still-there', 0, true);
  }

  // ---- keeping two interns on the floor

  /** ops/fresh.mjs: let the challenger go and wait for a clean Sprite, so that the chain of copies starts again. */
  refresh(): void {
    this.#expire();
    const s = this.#state;
    if (s.phase !== 'READY' || s.visit || !s.challenger || this.#deskBusy) throw new FloorError('busy');
    this.#replace({ sprite: s.challenger.sprite, persona: s.champion.persona }, 'wait');
  }
  depth(): number { return this.#state.champion.depth; }

  #replace(loser: { sprite: string; persona: Persona } | null, clean?: Job['clean']): void {
    const s = this.#state;
    s.challenger = null; s.visit = null;
    s.job = { drop: null, loser, reason: null, startedAt: this.#now(), destroyFrom: null, checkpoint: null, fresh: null, forkFrom: null, clean: clean ?? (s.champion.depth >= MOVE_AT_DEPTH ? 'try' : 'no'), discard: null };
    this.#to('DESTROY');
    this.#work();
  }

  /** The champion's own Sprite has to know who it is. */
  async #sitDown(): Promise<void> {
    const { sprite, persona } = this.#state.champion;
    for (let i = 0; i < 3; i++) { try { await this.#office.assign(sprite, persona); return; } catch { await this.#sleep(1000); } }
    this.#log(`${sprite} did not take its persona`);
  }
  async #rollCall(seed: Seed): Promise<void> {
    const s = this.#state;
    let there: Set<string>;
    try { there = new Set((await this.#office.list()).filter((x) => x.status !== 'deleting').map((x) => x.name)); } catch { return; }
    const champion = there.has(s.champion.sprite); const challenger = s.challenger !== null && there.has(s.challenger.sprite);
    if (champion && challenger) return;
    if (!champion && !challenger) {
      if (!there.has(seed.champion.sprite)) { this.#log('no interns left: run ops/up.mjs'); return; }
      // The owner brought new Sprites. The champion sits down at the first one.
      s.champion = { ...s.champion, sprite: seed.champion.sprite, depth: seed.champion.depth };
      s.challenger = seed.challenger && there.has(seed.challenger.sprite) ? seed.challenger : null;
      s.visit = null; this.#to('READY');
      await this.#sitDown();
      if (!s.challenger) this.#replace(null);
      return;
    }
    if (!champion) await this.#promote();
    this.#log('one intern is missing, making another');
    this.#replace(null);
  }
  /** The challenger is a copy of the champion's computer, so the champion can move into it. */
  async #promote(): Promise<void> {
    const s = this.#state;
    await this.#office.assign(s.challenger!.sprite, s.champion.persona).catch(() => {});
    s.champion = { ...s.champion, ...s.challenger! };
    s.challenger = null;
  }
  async #checkBoth(): Promise<void> {
    const s = this.#state;
    const alive = async (n: string) => { for (let i = 0; i < 3; i++) { if (await this.#office.health(n).catch(() => false)) return true; await this.#sleep(1500); } return false; };
    const { champion, challenger, visit } = s;
    if (!challenger) return;
    const [a, b] = await Promise.all([alive(champion.sprite), alive(challenger.sprite)]);
    // Only act if nothing else has started meanwhile, and never when both look dead: that is a network problem.
    if (s.job || s.phase !== 'ASSIGN' || s.visit !== visit || a === b) return;
    this.#log(`${a ? challenger.sprite : champion.sprite} is not answering, replacing it`);
    if (a) return this.#replace({ sprite: challenger.sprite, persona: champion.persona });
    const dead = { sprite: champion.sprite, persona: champion.persona };
    await this.#promote();
    this.#replace(dead);
  }
}

function untilTomorrow(now: number): number {
  const today = dayOf(now);
  let lo = now; let hi = now + 26 * 3_600_000;
  while (hi - lo > 1000) { const mid = (lo + hi) / 2; if (dayOf(mid) === today) lo = mid; else hi = mid; }
  return Math.ceil(hi - now);
}
