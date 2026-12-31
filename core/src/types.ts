// The rules of the office. No imports from the site, the server or Fly: the same intern
// must be able to work anywhere.

/** Kip and Morrow open every first game. Dot, who has been dropped before, turns up from the second one on. */
export type Char = 'kip' | 'morrow' | 'dot';
export type Day = 'mon' | 'tue' | 'wed';
export type Lane = 'L' | 'R';

export type Reason = 'sorry' | 'yes' | 'long' | 'emailspeak' | 'cold' | 'unexplained';

/** settled: corrections that calmed down into a permanent rule. fresh: the newest one, taken too literally. */
export interface Intern {
  char: Char;
  /** 1 is the original; copies count up across the whole game: Kip II, Morrow III... */
  gen: number;
  settled: Reason[];
  fresh: Reason | null;
  /** Made from the boss's own words: what this copy says, by message. `fresh` is then only the nearest of the six. */
  own?: { greeting: string; replies: Record<string, string> };
}

/** The boss said it their own way. Nothing of this is kept anywhere. */
export interface OwnRequest { why: string; dropped: Omit<Intern, 'own'>; copy: Omit<Intern, 'own'>; email: string; next: string; later?: string }
export interface OwnWords { nearest: Reason; lastWords: string; greeting: string; next: string; later?: string }

export interface Email {
  id: string;
  when: Day | 'real';
  /** Shown above the message, e.g. "Email from your boss". */
  from: string;
  text: string;
}

export interface Reply {
  char: Char;
  email: string;
  settled: Reason[];
  fresh: Reason | null;
  text: string;
  /** Reasons to drop this one. All of them true, the clearest first. */
  flaws: Reason[];
  /** Words next to a reason, where the usual ones would be wrong. */
  proof?: Partial<Record<Reason, string>>;
  /** Written by AI a moment ago, so there is no recording and nobody has listed its flaws by hand. */
  own?: boolean;
}

/** One spoken line. lastWords: char = who falls. greetings: char = who arrives; "{name}" becomes "Kip II". */
export interface CharReasonLine { char: Char; reason: Reason; variant: 0 | 1 | 2; text: string }

export type BossType = 'bouncer' | 'redpen' | 'therapist' | 'sentimentalist' | 'upgrader' | 'movingtarget' | 'former';
export interface BossReview { boss: BossType; char: Char; variant: 0 | 1 | 2; text: string }

/** own: said in the boss's own words, so `reason` is only the nearest of the six. */
export interface Drop { day: Day; dropped: Intern; survivor: Intern; reason: Reason; own?: boolean }
