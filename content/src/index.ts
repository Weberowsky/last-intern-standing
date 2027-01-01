// Every prepared text of the game and the functions that find the right one.
// Works in Vite and in plain Node 24. No AI, no network, no other dependencies.

import {
  internName, replyKey,
  type BossReview, type BossType, type Char, type CharReasonLine, type Email, type Intern,
  type NarratorEvent, type NarratorLine, type NarratorWhen, type Reason, type Reply,
} from '@lis/core';
import emailsJson from '../data/emails.json' with { type: 'json' };
import repliesJson from '../data/replies.json' with { type: 'json' };
import lastWordsJson from '../data/last-words.json' with { type: 'json' };
import greetingsJson from '../data/greetings.json' with { type: 'json' };
import reviewsJson from '../data/reviews.json' with { type: 'json' };
import narratorJson from '../data/narrator.json' with { type: 'json' };

export const EMAILS = emailsJson as Email[];
export const REPLIES = repliesJson as Reply[];
export const LAST_WORDS = lastWordsJson as CharReasonLine[];
export const GREETINGS = greetingsJson as CharReasonLine[];
export const REVIEWS = reviewsJson as BossReview[];
export const NARRATOR = narratorJson as NarratorLine[];

/** What the last one dropped says when the boss lands next to them. */
export const FIRST_TIME = { kip: 'Boss! You came! Is this about my review?', morrow: 'You get used to it.', dot: 'Good, you came. Did you get my invite?', chair: '(The chair says nothing. It was here first.)' };

export type Rand = () => number;
type State = Pick<Intern, 'char' | 'settled' | 'fresh'>;

const byKey = new Map(REPLIES.map((r) => [replyKey(r), r]));
const pick = <T>(list: T[], rand: Rand): T => list[Math.min(list.length - 1, Math.floor(rand() * list.length))];

/** The two messages of a practice day, or the five ready-made ones for the real floor. */
export const emailsFor = (when: Email['when']): Email[] => EMAILS.filter((e) => e.when === when);

/** What this intern answers to this message. The library is complete (tested), the fallbacks only guard a bad call. */
export function findReply(intern: State, emailId: string): Reply {
  const at = (settled: Reason[], fresh: Reason | null) => byKey.get(replyKey({ char: intern.char, email: emailId, settled, fresh }));
  const found = at(intern.settled, intern.fresh) ?? at([], intern.fresh) ?? at(intern.settled.slice(0, 1), null) ?? at([], null);
  if (!found) throw new Error(`No reply for ${intern.char} to ${emailId}`);
  return found;
}

/** What the falling intern says in the basement. */
export function lastWords(char: Char, reason: Reason, rand: Rand = Math.random): string {
  return pick(LAST_WORDS.filter((l) => l.char === char && l.reason === reason), rand).text;
}

/** How the new copy introduces itself. The reason defaults to the correction it took too literally. */
export function greeting(copy: Pick<Intern, 'char' | 'gen' | 'fresh'>, reason: Reason | null = copy.fresh, rand: Rand = Math.random): string {
  if (!reason) throw new Error('A greeting needs a reason');
  return pick(GREETINGS.filter((l) => l.char === copy.char && l.reason === reason), rand).text.replaceAll('{name}', internName(copy));
}

/** The last intern's review of the player, for the badge. With the reasons given, it never mentions what did not happen. */
export function review(boss: BossType, char: Char, reasons?: Reason[], rand: Rand = Math.random): string {
  const all = REVIEWS.filter((r) => r.boss === boss && r.char === char);
  const so = reasons ? all.filter((r) => (reasons.includes('emailspeak') || !/kind regards/i.test(r.text)) && (reasons.length > 2 || !/\b(two|twice|third)\b/i.test(r.text))) : all;
  return pick(so.length ? so : all, rand).text;
}

/** Everything the page knows at this moment. Leave out what it does not know. */
export type NarratorContext = NarratorWhen;

/**
 * The narrator's next line, or null when he has nothing new to say. Each line is used once per game:
 * add the returned id to `alreadyUsed` yourself, and start with an empty set in a new game.
 * The highest priority wins; ties are random. On `predict`, compare line.predicts with
 * the player's choice to get `obeyed` for the lines that follow.
 */
export function pickNarratorLine(event: NarratorEvent, context: NarratorContext = {}, alreadyUsed: Iterable<string> = [], rand: Rand = Math.random): NarratorLine | null {
  const used = new Set(alreadyUsed);
  const fits = NARRATOR.filter((l) => l.event === event && !used.has(l.id)
    && Object.entries(l.when ?? {}).every(([k, v]) => context[k as keyof NarratorContext] === v));
  if (!fits.length) return null;
  const top = Math.max(...fits.map((l) => l.priority));
  return pick(fits.filter((l) => l.priority === top), rand);
}
