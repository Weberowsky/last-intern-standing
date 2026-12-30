import type { Persona, Reason } from '../../core/src/index.ts';

/** Status codes are what the platform really answered; the site prints them as they are. */
export interface Answer { status: number; ms: number }

/** Everything boss can do to interns. Fake and live sit behind this one interface. */
export interface Office {
  readonly mode: 'live' | 'fake';
  /** Interns that exist right now. */
  list(): Promise<{ name: string; status: string }[]>;
  health(sprite: string): Promise<boolean>;
  assign(sprite: string, persona: Persona): Promise<void>;
  reply(sprite: string, message: string): Promise<string>;
  lastWords(sprite: string, reason: Reason): Promise<string>;
  survived(sprite: string, drop: number, other: Persona, reason: Reason): Promise<void>;
  destroy(sprite: string): Promise<Answer>;
  /** null while the Sprite still exists, 404 once the platform says it does not. */
  gone(sprite: string): Promise<404 | null>;
  checkpoint(sprite: string, id: string): Promise<void>;
  fork(source: string, checkpoint: string, name: string): Promise<{ depth: number | null }>;
  /** A new Sprite with no ancestors, carrying the survivor's persona and diary. For the end of a fork chain. */
  hireClean(from: string, name: string): Promise<void>;
  /** boss must not fall asleep in the middle of a drop. */
  stayAwake(ms: number): Promise<void>;
  maySleep(): Promise<void>;
}

/** The whole project deletes, creates and copies through names that pass here. */
export function assertIntern(name: string): void {
  if (!/^intern-[a-z0-9][a-z0-9-]{0,40}$/.test(name) || name.includes('--')) throw new OfficeError('not-an-intern', 0, false);
}

export class OfficeError extends Error {
  readonly code: string; readonly status: number; readonly retry: boolean; readonly afterMs: number;
  constructor(code: string, status: number, retry: boolean, afterMs = 0) {
    super(code); this.code = code; this.status = status; this.retry = retry; this.afterMs = afterMs;
  }
}
