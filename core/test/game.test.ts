import test from 'node:test';
import assert from 'node:assert/strict';
import { DAYS, REASONS, bossType, copyOf, evidence, flawsIn, hire, internName, offeredReasons, promote, replyKey, settle, statesOn, type BossType, type Day, type Drop, type Intern } from '../src/index.ts';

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
  for (const r of REASONS) assert.ok(offeredReasons({ flaws: [...REASONS.filter((x) => x !== r), r] }, [r, r]).includes(r));
  assert.deepEqual(copyOf(settle(copyOf(hire('morrow'), 'long', 2)), 'long', 3), { char: 'morrow', gen: 3, settled: [], fresh: 'long' });
});

test('nobody is offered a reason that is not true', () => {
  assert.deepEqual(offeredReasons({ flaws: ['cold', 'unexplained'] }, ['yes', 'sorry']), ['cold', 'unexplained']);
  assert.deepEqual(flawsIn('No.'), ['cold', 'unexplained']);
  assert.deepEqual(flawsIn('Of course! Sorry, sorry! I can be there at six.'), ['sorry', 'yes']);
  assert.deepEqual(flawsIn('Thank you, but I am busy on Saturday, so I will see you at work.'), []);
  assert.equal(evidence('sorry', { text: 'Sorry! So sorry. I apologise.' }), 'three in one message');
  assert.equal(evidence('cold', { text: 'No.\n\nBest,\nM.' }), 'one word, none of them nice');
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
      const reason = offeredReasons({ flaws: [flaw] })[0];
      play([settle(survivor), copyOf(survivor, reason, gen + 1)], day + 1, gen + 1, [...drops, { day: d, dropped, survivor, reason }]);
    }
  };
  play([hire('kip'), hire('morrow')], 0, 1, []);
  assert.equal(paths, 12 ** 3);
  assert.equal(seen.size, 6);
});
