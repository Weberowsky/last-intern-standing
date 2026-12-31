import type { Persona } from '../../core/src/index.ts';

export interface Seat { sprite: string; persona: Persona; depth: number }
export interface Config {
  mode: 'live' | 'fake';
  aiEnabled: boolean;
  judgeCode: string | null;
  deskKey: string | null;
  owner: string;
  /** Long enough to see that the floor is full again. The champion's morning job also starts in this gap. */
  cooldownMs: number;
  /** How long the door stays open for the first person in line. */
  turnMs: number;
  ticketMs: number;
  dropsPerDay: number;
  reservedForJudges: number;
  /** Answers cost money even when nobody is dropped afterwards. Judges get a quarter more. */
  asksPerDay: number;
  /** One real drop per person per day. */
  onePerDay: boolean;
  entersPerDay: number;
  /** Reasons typed by players on the practice floors. Each one is a question to the model. */
  ownPerDay: number;
  ownPerPerson: number;
}

export function readConfig(env: Record<string, string | undefined>): Config {
  // Anything but an explicit "live" is fake, so a typo can never touch a real Sprite.
  const mode = env.MODE === 'live' ? 'live' : 'fake';
  // MODE=fake is for building the site: short breaks and no per-person limit, unless LIMITS=real.
  const real = mode === 'live' || env.LIMITS === 'real';
  return {
    mode,
    aiEnabled: env.AI_ENABLED !== 'false',
    judgeCode: env.JUDGE_CODE || (mode === 'fake' ? 'judge' : null),
    deskKey: env.DESK_KEY || (mode === 'fake' ? 'dev' : null),
    owner: env.OWNER || 'Filip',
    cooldownMs: 10_000,
    turnMs: 25_000,
    ticketMs: 90_000,
    dropsPerDay: 48,
    reservedForJudges: 12,
    asksPerDay: 120,
    onePerDay: real,
    entersPerDay: real ? 4 : Infinity,
    ownPerDay: Number(env.OWN_PER_DAY ?? 200),
    ownPerPerson: real ? 6 : Infinity,
  };
}
