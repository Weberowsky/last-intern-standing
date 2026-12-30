import type { Persona } from '../../core/src/index.ts';

export interface Seat { sprite: string; persona: Persona; depth: number }
export interface Config {
  mode: 'live' | 'fake';
  aiEnabled: boolean;
  judgeCode: string | null;
  deskKey: string | null;
  owner: string;
  cooldownMs: number;
  ticketMs: number;
  dropsPerDay: number;
  reservedForJudges: number;
  /** Answers cost money even when nobody is dropped afterwards. Judges get a quarter more. */
  asksPerDay: number;
  /** One real drop per person per day. */
  onePerDay: boolean;
  entersPerDay: number;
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
    cooldownMs: real ? 120_000 : 10_000,
    ticketMs: 90_000,
    dropsPerDay: 48,
    reservedForJudges: 12,
    asksPerDay: 120,
    onePerDay: real,
    entersPerDay: real ? 4 : Infinity,
  };
}
