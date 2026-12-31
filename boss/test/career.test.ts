import assert from 'node:assert/strict';
import { test } from 'node:test';
import { REASONS } from '../../core/src/index.ts';
import { isOurs, readDiary, survivedLine, wakeUpLine } from '../../intern/src/diary.ts';
import { diaryPage, internPage } from '../src/intern-page.ts';
import { kip, morrow, setup, visit } from './helpers.ts';

const J = 'let-me-in';

test('an intern that won lives on after its boss has left, until somebody drops it', async () => {
  const { floor, db } = await setup();
  await visit(floor, { win: true, code: J });
  assert.deepEqual([db.career(1)!.name, db.career(1)!.standing, db.career(1)!.survived], ['Kip III', true, 1]);
  await visit(floor, { win: false, code: J, persona: { char: 'morrow', gen: 4, settled: [] }, reason: 'long' });
  const k = db.career(1)!;
  assert.deepEqual([k.survived, k.beat.map((b) => b.name)], [2, ['Morrow IV', 'Morrow']]);
  assert.deepEqual([db.career(2)!.standing, db.career(2)!.byOwnBoss, db.career(2)!.name], [false, true, 'Morrow IV']);
  await visit(floor, { win: true, code: J, persona: { char: 'morrow', gen: 5, settled: [] }, reason: 'yes' });
  const end = db.career(1)!;
  assert.deepEqual([end.standing, end.survived, end.fell!.name, end.fell!.reason, end.byOwnBoss], [false, 2, 'Kip III', 'yes', false]);
  assert.equal(db.career(3)!.standing, true);
  assert.equal(db.career(99), null);
});

test('the diary: read from the survivor after a drop, inherited by the copy', async () => {
  const { floor, db } = await setup();
  await visit(floor, { win: true, code: J, reason: 'cold' });
  await new Promise((r) => setTimeout(r, 5));
  const d = db.get<{ name: string; sprite: string; lines: string[] }>('diary')!;
  assert.equal(d.name, 'Kip III'); assert.equal(d.sprite, floor.seats().champion);
  assert.equal(d.lines.at(-1), survivedLine(kip, morrow, 'cold', 1));
  assert.ok(d.lines.includes('I am Kip III. Why do I remember being Morrow?'));
});

test('only our own sentences get into the public diary', () => {
  for (const me of [kip, morrow, { char: 'dot' as const, gen: 2, settled: [] }]) for (const reason of REASONS) for (const n of [1, 2]) assert.ok(isOurs(survivedLine(me, { char: 'kip', gen: 14, settled: [] }, reason, n)));
  assert.ok(isOurs(wakeUpLine(kip, null)));
  assert.ok(isOurs('Kip IV went through the floor. "Too long". I kept the stapler. (drop 3)'));
  assert.deepEqual(readDiary('- I am Kip. The chair is adjustable.\n- My landlord raised the rent\n- Kip <b>II</b>. Too long. (drop 2)\nhello\n'), ['I am Kip. The chair is adjustable.']);
});

test('the pages say what happened and let no markup through', async () => {
  const { floor, db } = await setup();
  await visit(floor, { win: true, code: J });
  assert.match(internPage(db.career(1)!, 'https://x.y'), /Kip III is still standing\.[^]*og:image" content="https:\/\/x\.y\/share\/standing-kip\.png/);
  await visit(floor, { win: true, code: J, persona: { char: 'morrow', gen: 2, settled: [] } });
  db.patchDrop(2, { lastWords: '<script>alert(1)</script>' });
  const page = internPage(db.career(1)!, 'https://x.y');
  assert.match(page, /has left the building/); assert.doesNotMatch(page, /<script>alert/);
  assert.match(diaryPage(null, 'fake', ''), /The diary is empty/);
});
