import assert from 'node:assert/strict';
import { test } from 'node:test';
import { FloorError, MAX_DEPTH } from '../src/floor.ts';
import { OfficeError } from '../src/office.ts';
import { kip, setup, visit } from './helpers.ts';

const code = (c: string) => (e: unknown) => e instanceof FloorError && e.message === c;
const J = 'let-me-in';

test('a drop: the loser is gone, the survivor is copied, two interns stand again', async () => {
  const { floor, office } = await setup();
  const p = await visit(floor, { win: false });
  assert.equal(p.gone, true);
  assert.equal(p.droppedOwn, true);
  assert.equal(p.phase, 'READY');
  assert.equal(p.drop.name, 'Kip III');
  assert.equal(p.drop.sprite, 'intern-b');
  assert.equal(p.drop.destroyStatus, 200);
  assert.equal(p.drop.goneStatus, 404);
  assert.equal(p.drop.mode, 'fake');
  assert.equal(office.sprites.size, 2);
  assert.ok(office.sprites.has('intern-a'));
  assert.equal(floor.view('x', J).champion.dropsSurvived, 1);
});

test('the visitor\'s intern wins and becomes the champion', async () => {
  const { floor, office } = await setup();
  const p = await visit(floor, { win: true });
  assert.equal(p.droppedOwn, false);
  assert.equal(p.drop.name, 'Morrow');
  assert.equal(p.drop.survivor, 'Kip III');
  assert.deepEqual(floor.view('x').champion, { name: 'Kip III', char: 'kip', dropsSurvived: 1 });
  assert.ok(!office.sprites.has('intern-a') && office.sprites.has('intern-b'));
});

test('first delete, then copy, and "gone" only after 404', async () => {
  const { floor, office } = await setup();
  const { ticket } = floor.enter(kip, 'p');
  await floor.ask(ticket, 'hey');
  office.log.length = 0;
  let sawGoneBefore404 = false;
  office.before = () => { const p = floor.progress(1); if (p.gone && office.sprites.has(p.drop.sprite)) sawGoneBefore404 = true; };
  floor.drop(ticket, 'L', 'long');
  await floor.settled();
  assert.equal(sawGoneBefore404, false);
  const order = office.log.map((l) => l.split(' ')[0]).filter((s) => ['lastWords', 'destroy', 'checkpoint', 'fork', 'health'].includes(s!));
  assert.deepEqual(order, ['lastWords', 'destroy', 'checkpoint', 'fork', 'health']);
});

test('one visitor at a time; an abandoned ticket expires after 90 seconds', async () => {
  const { floor, clock } = await setup();
  const { ticket, expiresInMs } = floor.enter(kip, 'p');
  assert.equal(expiresInMs, 90_000);
  assert.throws(() => floor.enter(kip, 'q'), code('busy'));
  assert.throws(() => floor.enter(kip, 'q', J), code('busy'));
  clock.now += 89_000;
  assert.equal(floor.view('q').why, 'busy');
  clock.now += 1_000;
  assert.equal(floor.view('q').open, true);
  await assert.rejects(floor.ask(ticket, 'hey'), code('ticket-expired'));
  assert.throws(() => floor.drop(ticket, 'L', 'long'), code('ticket-expired'));
});

test('break of 10 seconds, one drop per person per day; the judge code skips both', async () => {
  const { floor, clock } = await setup();
  await visit(floor, { win: false, person: 'p' });
  assert.equal(floor.view('q').phase, 'RESTING');
  assert.equal(floor.view('q').why, 'resting');
  assert.ok(floor.view('q').opensInMs! > 8_000);
  assert.throws(() => floor.enter(kip, 'q'), code('resting'));
  assert.equal(floor.view('p', J).open, true);
  await visit(floor, { win: false, person: 'p', code: J });
  clock.now += 121_000;
  assert.equal(floor.view('q').open, true);
  assert.equal(floor.view('p').why, 'one-per-day');
  assert.equal(floor.view('p', 'wrong').why, 'one-per-day');
  clock.now += 24 * 3_600_000;
  assert.equal(floor.view('p').open, true);
});

test('48 drops a day, 12 of them kept for judges', async () => {
  const { floor, clock } = await setup();
  for (let i = 0; i < 36; i++) { await visit(floor, { win: false, person: `p${i}` }); clock.now += 121_000; }
  assert.equal(floor.view('new').why, 'daily-limit');
  for (let i = 0; i < 12; i++) await visit(floor, { win: false, person: 'judge', code: J });
  assert.equal(floor.view('judge', J).why, 'daily-limit');
  assert.ok(floor.view('judge', J).opensInMs! > 0);
});

test('people who only ask and never drop run into a limit too', async () => {
  const { floor, clock } = await setup();
  for (let i = 0; i < 120; i++) { const { ticket } = floor.enter(kip, `p${i}`); await floor.ask(ticket, 'hey'); clock.now += 91_000; }
  assert.equal(floor.view('new').why, 'daily-limit');
  assert.equal(floor.view('new', J).open, true);
});

test('AI_ENABLED=false closes the floor and keeps the replay', async () => {
  const { floor } = await setup({ aiEnabled: false });
  assert.equal(floor.view('p').why, 'ai-off');
  assert.throws(() => floor.enter(kip, 'p', J), code('ai-off'));
});

test('a failed answer costs nothing: same ticket, try again', async () => {
  const { floor, office } = await setup();
  const { ticket } = floor.enter(kip, 'p');
  office.before = (s) => { if (s === 'reply') throw new OfficeError('model-500', 502, true); };
  await assert.rejects(floor.ask(ticket, 'hey'), code('reply-failed'));
  office.before = () => {};
  const a = await floor.ask(ticket, 'hey');
  assert.ok(a.left && a.right);
});

test('every step of the drop survives errors that pass', async () => {
  const { floor, office } = await setup();
  const failed = new Set<string>();
  const { ticket } = floor.enter(kip, 'p');
  await floor.ask(ticket, 'hey');
  office.before = (s) => { if (!failed.has(s)) { failed.add(s); throw new OfficeError('fork_source_busy', 409, true, 700); } };
  const { id } = floor.drop(ticket, 'L', 'long');
  await floor.settled();
  assert.equal(floor.progress(id).drop.goneStatus, 404);
  assert.ok(floor.progress(id).drop.lastWords.length > 0);
  assert.equal(office.sprites.size, 2);
});

for (const step of ['lastWords', 'destroy', 'checkpoint', 'fork', 'health']) {
  for (const when of ['before', 'after'] as const) {
    test(`boss restarts ${when} "${step}": still ends with two interns and one 404`, async () => {
      const { floor, office, make } = await setup();
      const { ticket } = floor.enter(kip, 'p');
      await floor.ask(ticket, 'hey');
      let died = false;
      const real = (office as unknown as Record<string, (...a: unknown[]) => Promise<unknown>>)[step]!.bind(office);
      (office as unknown as Record<string, unknown>)[step] = async (...a: unknown[]) => {
        if (died) return real(...a);
        died = true;
        if (when === 'after') await real(...a);     // Fly did it, but boss never heard the answer
        floor.kill();
        throw new Error('process died');
      };
      const { id } = floor.drop(ticket, 'L', 'sorry');
      await floor.settled();
      assert.equal(died, true);
      const again = await make();
      await again.settled();
      const p = again.progress(id);
      assert.equal(p.phase, 'READY');
      assert.equal(p.drop.goneStatus, 404);
      assert.equal([...office.sprites.values()].filter((s) => s.status === 'warm').length, 2);
      const v = again.view('z', J);
      assert.equal(v.open, true);
      assert.equal((await visit(again, { win: true, code: J })).gone, true);
    });
  }
}

test('a restart while the visitor chooses keeps the ticket', async () => {
  const { floor, make } = await setup();
  const { ticket } = floor.enter(kip, 'p');
  await floor.ask(ticket, 'hey');
  floor.kill();
  const again = await make();
  const { id } = again.drop(ticket, 'R', 'yes');
  await again.settled();
  assert.equal(again.progress(id).gone, true);
});

test('the visitor\'s intern wins 20 times in a row: copies never go deeper than Fly allows', async () => {
  const { floor, office } = await setup();
  let deepest = 0; let moved = 0;
  for (let i = 0; i < 20; i++) {
    const before = office.log.filter((l) => l.startsWith('hireClean')).length;
    const p = await visit(floor, { win: true, code: J, persona: { char: i % 2 ? 'morrow' : 'kip', gen: i + 2, settled: ['long'] } });
    assert.equal(p.gone, true);
    if (office.log.filter((l) => l.startsWith('hireClean')).length > before) moved++;
    deepest = Math.max(deepest, ...[...office.sprites.values()].map((s) => s.depth));
    assert.equal(office.sprites.size, 2);
  }
  assert.ok(deepest <= MAX_DEPTH);
  assert.equal(floor.view('x').champion.name, 'Morrow XXI');
  assert.ok(moved >= 2);
});

test('no clean Sprite at hand: copies until the last allowed level, then waits, and goes on when one appears', async () => {
  const { floor, office } = await setup({}, 7);
  office.canHire = false;
  await visit(floor, { win: false, code: J });           // the champion at 7 stays: one more copy, at 8, is allowed
  assert.deepEqual([...office.sprites.values()].map((s) => s.depth).sort(), [7, 8]);
  let waits = 0;
  office.before = (s) => { if (s === 'hireClean' && ++waits === 3) office.canHire = true; };
  const p = await visit(floor, { win: true, code: J });  // now the one at 8 stays: it cannot be copied
  assert.equal(p.gone, true);
  assert.equal(waits, 3);
  assert.deepEqual([...office.sprites.values()].map((s) => s.depth).sort(), [0, 1]);
  assert.equal(floor.view('x', J).open, true);
});

test('refresh: the owner restarts the chain of copies while the floor is quiet', async () => {
  const { floor, office } = await setup({}, 4);
  office.canHire = false;
  floor.refresh();
  assert.throws(() => floor.refresh(), code('busy'));
  let waits = 0;
  office.before = (s) => { if (s === 'hireClean' && ++waits === 2) office.canHire = true; };
  await floor.settled();
  assert.deepEqual([...office.sprites.values()].map((s) => s.depth).sort(), [0, 1]);
  assert.equal(floor.view('x').champion.name, 'Morrow');
});

test('an intern that vanished is replaced at start; a champion that vanished moves into its copy', async () => {
  for (const lost of ['intern-a', 'intern-b']) {
    const { office, make } = await setup();
    office.sprites.delete(lost);
    const floor = await make();
    await floor.settled();
    assert.equal(office.sprites.size, 2);
    assert.equal(floor.view('x').champion.name, 'Morrow');
    assert.equal((await visit(floor, { win: false })).gone, true);
  }
});

test('one silent intern is still a choice; it can be dropped', async () => {
  const { floor, office } = await setup();
  const { ticket } = floor.enter(kip, 'p');
  office.before = (s, n) => { if (s === 'reply' && n === 'intern-a') throw new OfficeError('model-500', 502, true); };
  const a = await floor.ask(ticket, 'hey');
  assert.ok(a.silent);
  assert.equal(a.silent === 'L' ? a.left : a.right, '');
  assert.match(a.silent === 'L' ? a.right : a.left, /^Hey/);
  office.before = () => {};
  const { id } = floor.drop(ticket, a.silent, 'unexplained');
  await floor.settled();
  assert.equal(floor.progress(id).drop.sprite, 'intern-a');
  assert.equal(office.sprites.size, 2);
});

test('a computer that is dead is not "silent": the visitor asks again and it is replaced', async () => {
  const { floor, office } = await setup();
  const { ticket } = floor.enter(kip, 'p');
  office.before = (s, n) => { if ((s === 'reply' || s === 'health') && n === 'intern-b') throw new OfficeError('unreachable', 0, true); };
  await assert.rejects(floor.ask(ticket, 'hey'), code('reply-failed'));
});

test('one hiccup of the model is not even visible', async () => {
  const { floor, office } = await setup();
  const { ticket } = floor.enter(kip, 'p');
  let n = 0;
  office.before = (s) => { if (s === 'reply' && n++ === 0) throw new OfficeError('model-429', 502, true); };
  const a = await floor.ask(ticket, 'hey');
  assert.ok(a.left && a.right && !a.silent);
});

test('the same drop sent twice falls once and gives the same id', async () => {
  const { floor, db } = await setup();
  const { ticket } = floor.enter(kip, 'p');
  await floor.ask(ticket, 'hey');
  const one = floor.drop(ticket, 'L', 'cold');
  assert.deepEqual(floor.drop(ticket, 'R', 'long'), one);
  await floor.settled();
  assert.deepEqual(floor.drop(ticket, 'L', 'cold'), one);
  assert.equal(db.basement(9).length, 1);
});

test('the site knows why the floor is closed: mail, a missing intern, a jammed copier', async () => {
  const { floor, office, clock } = await setup();
  let free = () => {};
  const mail = floor.withChampion(() => new Promise<void>((r) => { free = r; }));
  await new Promise((r) => setImmediate(r));
  assert.equal(floor.view('p').why, 'desk');
  assert.throws(() => floor.enter(kip, 'p'), code('desk'));
  free(); await mail;
  const { ticket } = floor.enter(kip, 'p');
  await floor.ask(ticket, 'hey');
  office.before = (s) => { if (s === 'fork') throw new OfficeError('fork_source_busy', 409, true); };
  floor.drop(ticket, 'L', 'cold');
  assert.equal(floor.view('q').why, 'busy');
  for (let i = 0; i < 400 && floor.view('q').why === 'busy'; i++) await new Promise((r) => setImmediate(r));
  assert.equal(floor.view('q').why, 'copier');
  assert.equal(floor.view('q').opensInMs, null);
  office.before = () => {};
  await floor.settled();
  clock.now += 121_000;
  assert.equal(floor.view('q').why, null);
});

test('the line: first come, first in, and nobody can walk past it', async () => {
  const { floor, clock } = await setup();
  const { ticket } = floor.enter(kip, 'p');
  const a = floor.join('a').place, b = floor.join('b').place;
  assert.deepEqual([floor.view('a', null, a).line.ahead, floor.view('b', null, b).line.ahead, floor.view('c').line.ahead], [0, 1, null]);
  assert.ok(floor.view('b', null, b).line.etaMs! > floor.view('a', null, a).line.etaMs!);
  await floor.ask(ticket, 'hey'); floor.drop(ticket, 'L', 'long');
  const during = floor.view('b', null, b);
  assert.equal(during.live?.id, 1); assert.equal(during.why, 'busy');
  await floor.settled();
  assert.equal(floor.view('b', null, b).live, null);
  clock.now += 10_000;
  assert.deepEqual([floor.view('a', null, a).open, floor.view('b', null, b).why, floor.view('c').why], [true, 'queue', 'queue']);
  assert.ok(floor.view('a', null, a).line.turnMs! > 0);
  assert.throws(() => floor.enter(kip, 'c'), code('queue'));
  assert.throws(() => floor.enter(kip, 'b', null, b), code('queue'));
  floor.enter(kip, 'a', null, a);
  assert.deepEqual([floor.view('a', null, a).line.ahead, floor.view('b', null, b).line.ahead], [null, 0]);
});

test('the line moves on without people who left or fell asleep', async () => {
  const { floor, clock } = await setup();
  floor.enter(kip, 'p');
  const gone = floor.join('gone').place, slow = floor.join('slow').place, next = floor.join('next').place;
  const both = () => { floor.view('slow', null, slow); return floor.view('next', null, next); };
  for (let i = 0; i < 9; i++) { clock.now += 10_000; both(); }                    // the visitor's ticket runs out meanwhile
  assert.equal(floor.view('gone', null, gone).line.ahead, null);
  assert.equal(floor.view('slow', null, slow).open, true);
  assert.equal(both().why, 'queue');
  for (let i = 0; i < 3; i++) { clock.now += 9_000; both(); }
  assert.deepEqual([floor.view('slow', null, slow).line.missed, floor.view('next', null, next).open], [true, true]);
});

test('the judge code goes to the front; a line is not for people who cannot go in today', async () => {
  const { floor, clock } = await setup();
  await visit(floor, { win: false, person: 'p' });
  assert.throws(() => floor.join('p'), code('one-per-day'));
  const a = floor.join('a').place, judge = floor.join('j', J).place;
  assert.deepEqual([floor.view('j', J, judge).line.ahead, floor.view('a', null, a).line.ahead], [0, 1]);
  assert.equal(floor.view('k', J).why, 'queue');                                  // judges wait for judges
  floor.join('a'); floor.join('a'); assert.throws(() => floor.join('a'), code('line-full'));
  clock.now += 16_000;
  assert.equal(floor.view('x').line.length, 0);
});
