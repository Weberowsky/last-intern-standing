import type { Char, Lane, Reason } from './types.ts';

// boss <-> browser. Every error is {error: code}; the page never shows it, it plays a replay instead.

export interface Persona { char: Char; gen: number; settled: Reason[] }

export type FloorPhase = 'READY' | 'ASSIGN' | 'REPLY' | 'CHOOSE' | 'DROP' | 'LAST_WORDS' | 'DESTROY' | 'CHECKPOINT' | 'FORK' | 'HEALTH' | 'RESTING';

/** A finished real drop. Never contains the player's message or the replies. */
export interface RealDrop {
  id: number;
  at: string;
  name: string;
  char: Char;
  reason: Reason;
  lastWords: string;
  sprite: string;
  destroyStatus: number | null;   // 204
  goneStatus: number | null;      // 404
  destroyMs: number | null;
  forkMs: number | null;
  survivor: string;
  survivorWasChampion: boolean;
  /** 'live' = real Sprites, 'fake' = MODE=fake. The page must label fake ones. */
  mode: 'live' | 'fake';
}

/**
 * Why nobody can go in. desk: the champion is doing the owner's mail. replacing: an intern went missing and another is
 * being made. copier: the copy is taking far too long, or the chain of copies has reached Fly's limit.
 */
export type ClosedWhy = 'busy' | 'resting' | 'daily-limit' | 'one-per-day' | 'ai-off' | 'desk' | 'replacing' | 'copier';

/** GET /api/floor */
export interface FloorState {
  phase: FloorPhase;
  mode: 'live' | 'fake';
  open: boolean;                  // the next visitor can enter now
  opensInMs: number | null;
  why: null | ClosedWhy;
  champion: { name: string; char: Char; dropsSurvived: number };
  replay: RealDrop | null;
}

/** POST /api/floor/enter {persona, code?} -> Ticket */
export interface Ticket { ticket: string; expiresInMs: number }

/** POST /api/floor/ask {ticket, message} | {ticket, preset} -> Answers. Who is who stays secret. */
export interface Answers {
  left: string; right: string;
  /** This intern is there but wrote nothing (its model failed twice). Its text is empty; the page makes the joke. */
  silent?: Lane;
}

/** POST /api/floor/drop {ticket, lane: Lane, reason: Reason} -> {id}. Sending it twice gives the same id. Then poll GET /api/floor/drops/:id */
export interface DropRequest { ticket: string; lane: Lane; reason: Reason }
export interface DropProgress {
  id: number;
  phase: FloorPhase;
  gone: boolean;                  // true only after GET returned 404
  droppedOwn: boolean;            // the player dropped the intern they raised
  drop: RealDrop;
}

/** GET /api/building: everything the floors below show. */
export interface Building {
  accounting: { drops: number; byReason: Partial<Record<Reason, number>> };
  servers: { name: string; role: 'boss' | 'champion' | 'challenger'; status: string }[];
  basement: RealDrop[];
  shift: { day: string; champion: string; drafted: number; sent: number; rewrote: number; binned: number; line: string } | null;
}
