import type { BossType, Char, Day, Drop, Intern, Reason, Reply } from './types.ts';
import { REASONS } from './reasons.ts';

export const DAYS: readonly Day[] = ['mon', 'tue', 'wed'];
export const NAME: Record<Char, string> = { kip: 'Kip', morrow: 'Morrow', dot: 'Dot' };
export const CHARS = Object.keys(NAME) as Char[];
/** "Dot IV" -> dot */
export const charOf = (name: string): Char => CHARS.find((c) => NAME[c] === name.split(' ')[0]) ?? 'morrow';

export function roman(n: number): string {
  const table: [number, string][] = [[1000, 'M'], [900, 'CM'], [500, 'D'], [400, 'CD'], [100, 'C'], [90, 'XC'], [50, 'L'], [40, 'XL'], [10, 'X'], [9, 'IX'], [5, 'V'], [4, 'IV'], [1, 'I']];
  let out = '';
  for (const [v, s] of table) while (n >= v) { out += s; n -= v; }
  return out;
}

export const internName = (i: Pick<Intern, 'char' | 'gen'>) => (i.gen > 1 ? `${NAME[i.char]} ${roman(i.gen)}` : NAME[i.char]);

export const hire = (char: Char): Intern => ({ char, gen: 1, settled: [], fresh: null });

const inOrder = (rs: Reason[]) => REASONS.filter((r) => rs.includes(r));

/** Whoever survives a round calms down: the overdone correction becomes a normal, permanent rule. */
export function settle(i: Intern): Intern {
  return i.fresh ? { ...i, settled: inOrder([...i.settled, i.fresh]), fresh: null } : i;
}

/** Monday and Tuesday: the survivor stays, and a copy arrives with the correction taken too literally. */
export function copyOf(survivor: Intern, reason: Reason, gen: number): Intern {
  return { char: survivor.char, gen, settled: settle(survivor).settled, fresh: reason };
}

/** Wednesday: nobody is copied. The survivor takes the last reason as one more calm rule and rides to the real floor. */
export function promote(survivor: Intern, reason: Reason): Intern {
  const s = settle(survivor);
  return { ...s, settled: inOrder([...s.settled, reason]) };
}

/**
 * Three reasons to choose from: two that fit the text, then one the boss has given before, so a stubborn
 * boss can repeat themselves. A rule the survivor already follows cannot be given again.
 */
export function offeredReasons(reply: Pick<Reply, 'flaws'>, survivor: Intern, given: Reason[] = []): Reason[] {
  const taken = settle(survivor).settled;
  return [...new Set([...reply.flaws.slice(0, 2), ...[...given].reverse(), ...reply.flaws, ...REASONS])].filter((r) => !taken.includes(r)).slice(0, 3);
}

export function replyKey(r: { char: Char; email: string; settled: Reason[]; fresh: Reason | null }): string {
  return `${r.char}|${r.email}|${inOrder(r.settled).join('+')}|${r.fresh ?? ''}`;
}

/** Every state an intern can be in on a given day: 1 on Monday, 7 on Tuesday, 43 on Wednesday. */
export function statesOn(day: Day): { settled: Reason[]; fresh: Reason | null }[] {
  const base = [{ settled: [] as Reason[], fresh: null as Reason | null }];
  if (day === 'mon') return base;
  const fresh = REASONS.map((r) => ({ settled: [] as Reason[], fresh: r as Reason | null }));
  if (day === 'tue') return [...base, ...fresh];
  const settled = REASONS.map((r) => ({ settled: [r], fresh: null as Reason | null }));
  const both = REASONS.flatMap((a) => REASONS.filter((b) => b !== a).map((b) => ({ settled: [a], fresh: b as Reason | null })));
  return [...base, ...fresh, ...settled, ...both];
}

const GROUPS: [BossType, Reason[]][] = [
  ['bouncer', ['sorry', 'yes']],
  ['redpen', ['long', 'emailspeak']],
  ['therapist', ['cold', 'unexplained']],
];

export function bossType(drops: Drop[]): BossType {
  for (const [type, rs] of GROUPS) if (drops.filter((d) => rs.includes(d.reason)).length >= 2) return type;
  const later = drops.filter((d) => d.day !== 'mon');
  if (later.length === 2 && later.every((d) => d.survivor.gen < d.dropped.gen)) return 'sentimentalist';
  if (later.length === 2 && later.every((d) => d.survivor.gen > d.dropped.gen)) return 'upgrader';
  return 'movingtarget';
}

export const BOSS_NAME: Record<BossType, string> = {
  bouncer: 'The Bouncer', redpen: 'The Red Pen', therapist: 'The Therapist',
  sentimentalist: 'The Sentimentalist', upgrader: 'The Upgrader', movingtarget: 'The Moving Target',
  // Not from the reasons: for whoever went through the floor themselves.
  former: 'The Former Boss',
};
