import type { Building, Sample } from '../../core/src/index.ts';
import { dayOf } from './db.ts';
import type { Db, MailRow, Mark } from './db.ts';
import type { Floor } from './floor.ts';
import type { Office } from './office.ts';

const KEEP_MS = 48 * 3_600_000;
/** Only a message pasted with this in front of its sender may be shown on the page. Everything else is somebody's mail. */
const EXAMPLE = 'Example: ';
export const isMark = (x: unknown): x is Mark => x === 'sent' || x === 'rewrote' || x === 'binned';

/** The champion's job: drafts for the owner's real mail. The text lives in boss's database and nowhere else. */
export class Desk {
  readonly #db: Db; readonly #floor: Floor; readonly #office: Office; readonly #owner: string; readonly #now: () => number;
  #running: Promise<number> | null = null;
  constructor(d: { db: Db; floor: Floor; office: Office; owner: string; now?: () => number }) {
    this.#db = d.db; this.#floor = d.floor; this.#office = d.office; this.#owner = d.owner; this.#now = d.now ?? Date.now;
  }
  add(sender: string, text: string): void { const now = this.#now(); this.#db.addMail(dayOf(now), now, sender.slice(0, 80), text); }
  today(): MailRow[] {
    const seen = new Set<number>();
    return [...this.#db.waiting(), ...this.#db.mail(dayOf(this.#now()))].filter((m) => !seen.has(m.id) && seen.add(m.id));
  }
  mark(id: number, mark: Mark): boolean { return this.#db.mark(id, mark); }

  /** Drafts everything that waits. Safe to call twice: the second call joins the first. */
  work(): Promise<number> { return this.#running ??= this.#work().finally(() => { this.#running = null; }); }
  async #work(): Promise<number> {
    this.#db.forgetMail(this.#now() - KEEP_MS);
    const mail = this.#db.waiting();
    if (!mail.length) return 0;
    return this.#floor.withChampion(async (sprite, name) => {
      let done = 0;
      for (const m of mail) {
        const draft = await this.#office.reply(sprite, m.text!).catch(() => null);
        if (draft) { this.#db.setDraft(m.id, draft, name, dayOf(this.#now())); done++; if (m.sender.startsWith(EXAMPLE)) this.#show({ from: m.sender.slice(EXAMPLE.length), text: m.text!, draft, by: name }); }
      }
      return done;
    });
  }

  #show(s: Sample): void { this.#db.set('samples', [s, ...this.samples().filter((x) => x.text !== s.text)].slice(0, 4)); }
  samples(): Sample[] { return this.#db.get<Sample[]>('samples') ?? []; }

  /** Numbers and one line. Never the content. */
  shift(): Building['shift'] {
    const s = this.#db.lastShift();
    if (!s) return null;
    const day = new Intl.DateTimeFormat('en-US', { weekday: 'short', timeZone: 'UTC' }).format(new Date(`${s.day}T12:00:00Z`));
    return { day, champion: s.by, drafted: s.drafted, sent: s.sent, rewrote: s.rewrote, binned: s.binned, line: shiftLine(day, this.#owner, s) };
  }
}

const NTH = ['', 'first', 'second', 'third', 'fourth', 'fifth', 'sixth', 'seventh', 'eighth', 'ninth', 'tenth'];
export function shiftLine(day: string, owner: string, s: { by: string; drafted: number; sent: number; rewrote: number; binned: number }): string {
  const head = `${day}: ${s.by} drafted ${s.drafted} ${s.drafted === 1 ? 'reply' : 'replies'}.`;
  if (s.sent + s.rewrote + s.binned === 0) return `${head} ${owner} hasn't read ${s.drafted === 1 ? 'it' : 'them'} yet.`;
  const did = [s.sent && `sent ${s.sent}`, s.rewrote && `rewrote ${s.rewrote}`].filter(Boolean).join(', ');
  const quiet = s.binned === 0 ? '' : s.binned === 1 && did ? `we don't talk about the ${NTH[s.drafted] ?? 'last'}` : `we don't talk about the other ${s.binned}`;
  if (!did) return `${head} ${owner} binned ${s.binned === s.drafted ? 'all of it' : s.binned}.`;
  return `${head} ${owner} ${did}${quiet ? `, and ${quiet}` : ''}.`;
}
