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
 * being made. copier: the copy is taking far too long, or the chain of copies has reached Fly's limit. queue: the floor
 * is free, but other people are waiting in line.
 */
export type ClosedWhy = 'busy' | 'resting' | 'daily-limit' | 'one-per-day' | 'ai-off' | 'desk' | 'replacing' | 'copier' | 'queue';
/** Reasons that pass by themselves, so waiting in line makes sense. */
export const WORTH_WAITING: readonly ClosedWhy[] = ['busy', 'resting', 'desk', 'replacing', 'copier', 'queue'];

/** The line in front of the real floor. Asking for the state with your place is also what keeps you in it. */
export interface Line {
  length: number;
  /** How many people go in before you. null: you are not in line. */
  ahead: number | null;
  /** A guess: people take their time. */
  etaMs: number | null;
  /** It is your turn, and the door stays open for this long. */
  turnMs: number | null;
  /** Your turn came and nobody walked in. */
  missed: boolean;
}

/** GET /api/floor?code=&place= */
export interface FloorState {
  /** The practice floors may ask for a reason in the player's own words. */
  own?: boolean;
  phase: FloorPhase;
  mode: 'live' | 'fake';
  open: boolean;                  // the next visitor can enter now
  opensInMs: number | null;
  why: null | ClosedWhy;
  champion: { name: string; char: Char; dropsSurvived: number };
  replay: RealDrop | null;
  line: Line;
  /** What the drop in progress looks like from the outside. Never the message or the replies. */
  live: RealDrop | null;
}

/** POST /api/floor/line {code?} -> Place */
export interface Place { place: string }

/** POST /api/floor/enter {persona, code?, place?} -> Ticket */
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

/**
 * GET /api/interns/:id -> what became of the intern a visitor brought to the real floor. id is the number of the drop
 * they arrived with. The same facts are on the page /i/:id.
 */
export interface Career {
  id: number;
  name: string;
  char: Char;
  mode: 'live' | 'fake';
  since: string;
  /** Still the champion. */
  standing: boolean;
  /** Bosses it stood in front of and stayed. */
  survived: number;
  /** Who fell instead of it, newest first. */
  beat: { name: string; reason: Reason; at: string }[];
  /** How it ended. */
  fell: RealDrop | null;
  /** Dropped by the very person who raised it. */
  byOwnBoss: boolean;
  /** Replies it wrote for the owner. */
  drafted: number;
}

/** The champion's diary, read from the disk of its Sprite after every drop. */
export interface Diary { name: string; sprite: string; at: string; lines: string[] }

export interface Sample { from: string; text: string; draft: string; by: string }

/** GET /api/building: everything the floors below show. */
export interface Building {
  accounting: { drops: number; byReason: Partial<Record<Reason, number>> };
  servers: { name: string; role: 'boss' | 'champion' | 'challenger'; status: string }[];
  basement: RealDrop[];
  diary: Diary | null;
  shift: { day: string; champion: string; drafted: number; sent: number; rewrote: number; binned: number; line: string } | null;
  /** Messages written as examples, with the drafts the champion really wrote. Real mail never gets here. */
  samples: Sample[];
}
