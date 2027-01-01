import type { Persona, Reason } from '../../core/src/index.ts';
import { readConfig } from '../src/config.ts';
import type { Config } from '../src/config.ts';
import { Db } from '../src/db.ts';
import { Floor } from '../src/floor.ts';
import { FakeOffice } from '../src/office-fake.ts';

export const morrow: Persona = { char: 'morrow', gen: 1, settled: [] };
export const kip: Persona = { char: 'kip', gen: 3, settled: ['long'] };

/** A floor on a clock that only moves when a test (or a wait inside the floor) moves it. */
export async function setup(over: Partial<Config> = {}, depth = 0, onLastWords?: ConstructorParameters<typeof Floor>[0]['onLastWords']) {
  const clock = { now: Date.UTC(2026, 11, 31, 12) };
  const db = new Db(':memory:');
  const office = new FakeOffice(0);
  office.seed('intern-a', morrow, depth); office.seed('intern-b', morrow, depth + 1);
  const config: Config = { ...readConfig({ LIMITS: 'real', JUDGE_CODE: 'let-me-in', DESK_KEY: 'k' }), ...over };
  const seed = { champion: { sprite: 'intern-a', persona: morrow, depth }, challenger: { sprite: 'intern-b', depth: depth + 1 } };
  const make = async () => {
    const f = new Floor({ db, office, config, onLastWords, now: () => clock.now, sleep: async (ms) => { clock.now += ms; await new Promise((r) => setImmediate(r)); } });
    await f.start(seed);
    return f;
  };
  return { clock, db, office, config, make, floor: await make() };
}

/** One visit from the door to the basement. `win` decides whether the visitor's own intern stays. */
export async function visit(floor: Floor, o: { win: boolean; code?: string; person?: string; reason?: Reason; persona?: Persona } = { win: false }) {
  const persona = o.persona ?? kip;
  const { ticket } = floor.enter(persona, o.person ?? 'p', o.code);
  const { left } = await floor.ask(ticket, 'hey');
  const ownIsLeft = left.startsWith(persona.char === 'kip' ? 'Hey!' : 'Hey.');   // works while the two are different characters
  const { id } = floor.drop(ticket, ownIsLeft !== o.win ? 'L' : 'R', o.reason ?? 'cold');
  await floor.settled();
  return floor.progress(id);
}
