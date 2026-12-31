import { DatabaseSync } from 'node:sqlite';
import { charOf } from '../../core/src/index.ts';
import type { Career, Reason, RealDrop } from '../../core/src/index.ts';

const WARSAW = new Intl.DateTimeFormat('en-CA', { timeZone: 'Europe/Warsaw', year: 'numeric', month: '2-digit', day: '2-digit' });
/** Days start at midnight in Warsaw. */
export const dayOf = (ms: number) => WARSAW.format(ms);

export interface NewDrop { at: number; judge: boolean; droppedOwn: boolean; drop: Omit<RealDrop, 'id' | 'at' | 'lastWords' | 'destroyStatus' | 'goneStatus' | 'destroyMs' | 'forkMs'> }
export interface DropRow { drop: RealDrop; droppedOwn: boolean }
export interface MailRow { id: number; day: string; sender: string; text: string | null; draft: string | null; by: string | null; mark: Mark | null }
export type Mark = 'sent' | 'rewrote' | 'binned';

type Row = Record<string, string | number | null>;

/** Everything boss remembers. There is no column for a player's message or for the replies. */
export class Db {
  readonly #db: DatabaseSync;
  constructor(path: string) {
    this.#db = new DatabaseSync(path);
    this.#db.exec(`
      PRAGMA journal_mode = WAL; PRAGMA synchronous = FULL; PRAGMA secure_delete = ON;
      CREATE TABLE IF NOT EXISTS kv (k TEXT PRIMARY KEY, v TEXT NOT NULL);
      CREATE TABLE IF NOT EXISTS drops (
        id INTEGER PRIMARY KEY AUTOINCREMENT, at INTEGER NOT NULL, day TEXT NOT NULL, judge INTEGER NOT NULL, dropped_own INTEGER NOT NULL,
        name TEXT NOT NULL, char TEXT NOT NULL, reason TEXT NOT NULL, last_words TEXT NOT NULL DEFAULT '', sprite TEXT NOT NULL,
        destroy_status INTEGER, gone_status INTEGER, destroy_ms INTEGER, fork_ms INTEGER,
        survivor TEXT NOT NULL, survivor_was_champion INTEGER NOT NULL, mode TEXT NOT NULL);
      CREATE INDEX IF NOT EXISTS drops_day ON drops(day);
      CREATE TABLE IF NOT EXISTS visits (day TEXT NOT NULL, person TEXT NOT NULL, enters INTEGER NOT NULL DEFAULT 0, drops INTEGER NOT NULL DEFAULT 0, PRIMARY KEY (day, person));
      CREATE TABLE IF NOT EXISTS mail (id INTEGER PRIMARY KEY AUTOINCREMENT, day TEXT NOT NULL, at INTEGER NOT NULL, sender TEXT NOT NULL, text TEXT, draft TEXT, by TEXT, mark TEXT);
    `);
  }
  close(): void { this.#db.close(); }

  get<T>(k: string): T | null {
    const row = this.#db.prepare('SELECT v FROM kv WHERE k = ?').get(k) as Row | undefined;
    return row ? JSON.parse(row.v as string) as T : null;
  }
  set(k: string, v: unknown): void { this.#db.prepare('INSERT INTO kv (k, v) VALUES (?, ?) ON CONFLICT (k) DO UPDATE SET v = excluded.v').run(k, JSON.stringify(v)); }
  atomically<T>(f: () => T): T {
    this.#db.exec('BEGIN IMMEDIATE');
    try { const out = f(); this.#db.exec('COMMIT'); return out; } catch (e) { this.#db.exec('ROLLBACK'); throw e; }
  }

  addDrop(n: NewDrop): number {
    const d = n.drop;
    const r = this.#db.prepare(`INSERT INTO drops (at, day, judge, dropped_own, name, char, reason, sprite, survivor, survivor_was_champion, mode)
      VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`).run(n.at, dayOf(n.at), +n.judge, +n.droppedOwn, d.name, d.char, d.reason, d.sprite, d.survivor, +d.survivorWasChampion, d.mode);
    return Number(r.lastInsertRowid);
  }
  patchDrop(id: number, p: { lastWords?: string; destroyStatus?: number; goneStatus?: number; destroyMs?: number; forkMs?: number }): void {
    this.#db.prepare(`UPDATE drops SET last_words = COALESCE(?, last_words), destroy_status = COALESCE(?, destroy_status), gone_status = COALESCE(?, gone_status),
      destroy_ms = COALESCE(?, destroy_ms), fork_ms = COALESCE(?, fork_ms) WHERE id = ?`)
      .run(p.lastWords ?? null, p.destroyStatus ?? null, p.goneStatus ?? null, p.destroyMs ?? null, p.forkMs ?? null, id);
  }
  drop(id: number): DropRow | null {
    const r = this.#db.prepare('SELECT * FROM drops WHERE id = ?').get(id) as Row | undefined;
    return r ? toDrop(r) : null;
  }
  /** Finished ones only: the platform has said 404. */
  basement(limit: number): RealDrop[] {
    return (this.#db.prepare('SELECT * FROM drops WHERE gone_status = 404 ORDER BY id DESC LIMIT ?').all(limit) as Row[]).map((r) => toDrop(r).drop);
  }
  /** What became of the intern somebody brought with drop `id`. Everything is already in the list of drops. */
  career(id: number): Career | null {
    const r = this.#db.prepare('SELECT * FROM drops WHERE id = ?').get(id) as Row | undefined;
    if (!r) return null;
    const { drop: first, droppedOwn } = toDrop(r);
    const end = droppedOwn ? r : this.#db.prepare('SELECT * FROM drops WHERE id > ? AND survivor_was_champion = 0 ORDER BY id LIMIT 1').get(id) as Row | undefined;
    const beat = droppedOwn ? [] : this.#db.prepare('SELECT * FROM drops WHERE id >= ? AND id < ? ORDER BY id DESC').all(id, end ? end.id as number : Number.MAX_SAFE_INTEGER) as Row[];
    const fell = end ? toDrop(end).drop : null, name = droppedOwn ? first.name : first.survivor;
    const work = this.#db.prepare('SELECT COUNT(*) AS n FROM mail WHERE by = ? AND day >= ? AND day <= ?').get(name, r.day as string, end ? end.day as string : '9999') as Row;
    return {
      id, name, char: droppedOwn ? first.char : charOf(name), mode: first.mode, since: first.at, standing: !end,
      survived: beat.length, beat: beat.slice(0, 12).map((b) => ({ name: b.name as string, reason: b.reason as Reason, at: new Date(b.at as number).toISOString() })),
      fell, byOwnBoss: droppedOwn, drafted: droppedOwn ? 0 : work.n as number,
    };
  }
  accounting(): { drops: number; byReason: Partial<Record<Reason, number>> } {
    const rows = this.#db.prepare('SELECT reason, COUNT(*) AS n FROM drops WHERE gone_status = 404 GROUP BY reason').all() as Row[];
    return { drops: rows.reduce((a, r) => a + (r.n as number), 0), byReason: Object.fromEntries(rows.map((r) => [r.reason, r.n])) };
  }
  dropsOn(day: string): { all: number; players: number } {
    const r = this.#db.prepare('SELECT COUNT(*) AS n, COALESCE(SUM(judge = 0), 0) AS p FROM drops WHERE day = ?').get(day) as Row;
    return { all: r.n as number, players: r.p as number };
  }

  visit(day: string, person: string): { enters: number; drops: number } {
    const r = this.#db.prepare('SELECT enters, drops FROM visits WHERE day = ? AND person = ?').get(day, person) as Row | undefined;
    return { enters: (r?.enters as number) ?? 0, drops: (r?.drops as number) ?? 0 };
  }
  countVisit(day: string, person: string, what: 'enters' | 'drops'): void {
    this.#db.prepare('DELETE FROM visits WHERE day < ?').run(day);
    this.#db.prepare(`INSERT INTO visits (day, person, ${what}) VALUES (?, ?, 1) ON CONFLICT (day, person) DO UPDATE SET ${what} = ${what} + 1`).run(day, person);
  }

  addMail(day: string, at: number, sender: string, text: string): void { this.#db.prepare('INSERT INTO mail (day, at, sender, text) VALUES (?, ?, ?, ?)').run(day, at, sender, text); }
  mail(day: string): MailRow[] { return this.#db.prepare('SELECT id, day, sender, text, draft, by, mark FROM mail WHERE day = ? ORDER BY id').all(day) as unknown as MailRow[]; }
  waiting(): MailRow[] { return this.#db.prepare('SELECT id, day, sender, text, draft, by, mark FROM mail WHERE draft IS NULL AND text IS NOT NULL ORDER BY id LIMIT 10').all() as unknown as MailRow[]; }
  /** The work counts for the morning it was done, not for the evening the message was pasted. */
  setDraft(id: number, draft: string, by: string, day: string): void { this.#db.prepare('UPDATE mail SET draft = ?, by = ?, day = ? WHERE id = ?').run(draft, by, day, id); }
  /** A marked message is finished with: its text goes at once, only the number stays. */
  mark(id: number, mark: Mark): boolean { return this.#db.prepare('UPDATE mail SET mark = ?, text = NULL WHERE id = ? AND draft IS NOT NULL').run(mark, id).changes > 0; }
  forgetMail(before: number): void { this.#db.prepare("UPDATE mail SET text = NULL, draft = CASE WHEN draft IS NULL THEN NULL ELSE '' END WHERE at < ?").run(before); }
  lastShift(): { day: string; by: string; drafted: number; sent: number; rewrote: number; binned: number } | null {
    const r = this.#db.prepare(`SELECT day, MAX(by) AS by, COUNT(*) AS drafted, COALESCE(SUM(mark = 'sent'), 0) AS sent, COALESCE(SUM(mark = 'rewrote'), 0) AS rewrote,
      COALESCE(SUM(mark = 'binned'), 0) AS binned FROM mail WHERE by IS NOT NULL GROUP BY day ORDER BY day DESC LIMIT 1`).get() as Row | undefined;
    return r ? r as never : null;
  }
}

function toDrop(r: Row): DropRow {
  return {
    droppedOwn: r.dropped_own === 1,
    drop: {
      id: r.id as number, at: new Date(r.at as number).toISOString(), name: r.name as string, char: r.char as never, reason: r.reason as never,
      lastWords: r.last_words as string, sprite: r.sprite as string, destroyStatus: r.destroy_status as number | null, goneStatus: r.gone_status as number | null,
      destroyMs: r.destroy_ms as number | null, forkMs: r.fork_ms as number | null, survivor: r.survivor as string,
      survivorWasChampion: r.survivor_was_champion === 1, mode: r.mode as 'live' | 'fake',
    },
  };
}
