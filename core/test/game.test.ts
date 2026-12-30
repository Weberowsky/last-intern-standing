import test from 'node:test';
import assert from 'node:assert/strict';
import { DAYS, REASONS, bossType, copyOf, hire, internName, offeredReasons, promote, replyKey, settle, statesOn, type BossType, type Day, type Drop, type Intern } from '../src/index.ts';

test('204 replies: 4 + 28 + 172', () => {
  const n = (d: Day) => statesOn(d).length * 2 * 2;
  assert.deepEqual(DAYS.map(n), [4, 28, 172]);
});

test('copies are numbered and calm down when they survive', () => {
  const kip2 = copyOf(hire('kip'), 'cold', 2);
  assert.equal(internName(kip2), 'Kip II');
  assert.deepEqual(settle(kip2), { char: 'kip', gen: 2, settled: ['cold'], fresh: null });
  assert.deepEqual(promote(kip2, 'long').settled, ['long', 'cold']);
});

test('a stubborn boss can give the same reason three times', () => {
  const kip = hire('kip'), morrow = hire('morrow');
  for (const r of REASONS) assert.ok(offeredReasons({ flaws: REASONS.filter((x) => x !== r).slice(0, 3) }, settle(copyOf(kip, r === 'yes' ? 'sorry' : 'yes', 2)), [r, r]).includes(r));
  assert.ok(!offeredReasons({ flaws: ['long'] }, settle(copyOf(morrow, 'long', 2)), ['long']).includes('long'));
});

test('every path stays inside the library, and every boss type is reachable', () => {
  const known = Object.fromEntries(DAYS.map((d) => [d, new Set(statesOn(d).map((s) => replyKey({ char: 'kip', email: 'x', ...s })))])) as Record<Day, Set<string>>;
  const seen = new Set<BossType>();
  let paths = 0;
  const play = (pair: [Intern, Intern], day: number, gen: number, drops: Drop[]) => {
    if (day === 3) { seen.add(bossType(drops)); paths++; return; }
    const d = DAYS[day];
    for (const i of pair) assert.ok(known[d].has(replyKey({ ...i, char: 'kip', email: 'x' })), `${d} ${JSON.stringify(i)}`);
    for (const k of [0, 1]) for (const flaw of REASONS) {
      const dropped = pair[k], survivor = pair[1 - k];
      const offered = offeredReasons({ flaws: [flaw] }, survivor);
      assert.equal(offered.length, 3);
      const reason = offered[0];
      play([settle(survivor), copyOf(survivor, reason, gen + 1)], day + 1, gen + 1, [...drops, { day: d, dropped, survivor, reason }]);
    }
  };
  play([hire('kip'), hire('morrow')], 0, 1, []);
  assert.equal(paths, 12 ** 3);
  assert.equal(seen.size, 6);
});
