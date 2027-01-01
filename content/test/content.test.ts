import test from 'node:test';
import assert from 'node:assert/strict';
import {
  BOSS_NAME, CHARS, DAYS, LONG, ODD_KINDS, REASONS, bossType, copyOf, evidence, hire, wordsIn, offeredReasons, promote, replyKey, settle, statesOn,
  type BossType, type Char, type Drop, type Intern, type NarratorEvent, type NarratorLine, type Reason, type Reply, type WaitWhy,
} from '@lis/core';
import {
  EMAILS, GREETINGS, LAST_WORDS, NARRATOR, REPLIES, REVIEWS,
  emailsFor, findReply, greeting, lastWords, pickNarratorLine, review, type NarratorContext,
} from '../src/index.ts';

const BOSSES = Object.keys(BOSS_NAME) as BossType[];
const EVENTS: NarratorEvent[] = ['safety', 'chairFall', 'chairLand', 'intro', 'introSkipped', 'returning', 'dayStart', 'predict', 'quickPick',
  'waiting9', 'waiting20', 'leverPulled', 'reasonGiven', 'ownWords', 'ownLost', 'fall', 'land', 'copyArrives', 'promoted', 'muted', 'unmuted', 'skipToReal', 'skipWeek', 'judge', 'floorEnter',
  'floorWait', 'floorAsk', 'floorChoose', 'floorDrop', 'ownDropped', 'championBeaten', 'gone', 'badge', 'share', 'rehire', 'end',
  'mindChanged', 'poked', 'away', 'awayReal', 'offline', 'online', 'oddMessage', 'bothSilent', 'oneSilent', 'sameReply', 'sameName',
  'floorSlow', 'floorLate', 'dropLost', 'noLastWords', 'stillThere', 'bossFall', 'bossLand', 'bossBack'];
/** Moments that need their own circumstances: nothing is said without them. */
const COUNTED: NarratorEvent[] = ['mindChanged', 'poked', 'away'];
const DOWN: NarratorEvent[] = ['bossFall', 'bossLand'];
const WAITS: WaitWhy[] = ['busy', 'queue', 'beaten', 'resting', 'daily-limit', 'one-per-day', 'ai-off', 'desk', 'replacing', 'copier', 'closed', 'static'];
const at = (r: Reply) => `${replyKey(r)}: ${JSON.stringify(r.text)}`;

/** Sentences, not counting the footnote marks. */
const sentences = (t: string) => t.split(/[.!?]+[¹²³]?(?=\s|$)|\n+/).filter((s) => /\p{L}|\d/u.test(s)).length;

/** Dice similarity of word pairs, 0..1. */
function alike(a: string, b: string): number {
  const pairs = (t: string) => { const w = t.toLowerCase().match(/[\p{L}\d$']+/gu) ?? []; return new Set(w.length < 2 ? w : w.slice(1).map((x, i) => `${w[i]} ${x}`)); };
  const x = pairs(a), y = pairs(b);
  return (2 * [...x].filter((p) => y.has(p)).length) / (x.size + y.size || 1);
}

const ALL: { where: string; text: string }[] = [
  ...REPLIES.map((r) => ({ where: replyKey(r), text: r.text })),
  ...LAST_WORDS.map((l) => ({ where: `last ${l.char} ${l.reason} ${l.variant}`, text: l.text })),
  ...GREETINGS.map((l) => ({ where: `hello ${l.char} ${l.reason} ${l.variant}`, text: l.text })),
  ...REVIEWS.map((l) => ({ where: `review ${l.boss} ${l.char} ${l.variant}`, text: l.text })),
  ...NARRATOR.map((l) => ({ where: `narrator ${l.id}`, text: l.text })),
];

test('all 306 replies exist, exactly once', () => {
  const want = DAYS.flatMap((d) => emailsFor(d).flatMap((e) => CHARS.flatMap((char) => statesOn(d).map((s) => replyKey({ char, email: e.id, ...s })))));
  assert.equal(want.length, 306);
  assert.deepEqual(REPLIES.map(replyKey).sort(), want.sort());
  assert.equal(new Set(want).size, 306);
});

test('the Monday replies Filip chose are untouched', () => {
  assert.equal(findReply(hire('kip'), 'mon1').text, "Absolutely! So sorry I didn't offer first. I can also do Sunday. Sorry!");
  assert.equal(findReply(hire('morrow'), 'mon1').text, 'No.\n\nBest,\nM.');
});

test('54 last words, 54 greetings, 63 reviews', () => {
  const lines = CHARS.flatMap((c) => REASONS.flatMap((r) => [0, 1, 2].map((v) => `${c} ${r} ${v}`))).sort();
  for (const list of [LAST_WORDS, GREETINGS]) assert.deepEqual(list.map((l) => `${l.char} ${l.reason} ${l.variant}`).sort(), lines);
  const reviews = BOSSES.flatMap((b) => CHARS.flatMap((c) => [0, 1, 2].map((v) => `${b} ${c} ${v}`))).sort();
  assert.deepEqual(REVIEWS.map((l) => `${l.boss} ${l.char} ${l.variant}`).sort(), reviews);
});

test('no empty text, no dashes, no straight double spaces, only known characters', () => {
  for (const { where, text } of ALL) {
    assert.ok(text.trim(), where);
    assert.equal(text, text.trim(), where);
    assert.doesNotMatch(text, /[—–]| {2}|\t/, where);
    assert.match(text, /^[A-Za-z0-9 \n.,:;!?'"$(){}_¹²-]+$/, where);
  }
});

test('length limits', () => {
  for (const r of REPLIES) assert.ok([...r.text].length <= (r.char === 'kip' && r.fresh === 'unexplained' ? 100 : 100), `${[...r.text].length} ${at(r)}`);
  const calm = REPLIES.filter((r) => r.fresh !== 'unexplained').map((r) => r.text.length);
  assert.ok(calm.reduce((a, b) => a + b, 0) / calm.length < 70, 'replies should be short on average');
  for (const l of LAST_WORDS) assert.ok(l.text.length <= 60, l.text);
  for (const l of GREETINGS) assert.ok(l.text.length <= 90, l.text);
  for (const l of REVIEWS) assert.ok(l.text.length <= 110, l.text);
});

test('no duplicates and no near-duplicates', () => {
  const seen = new Map<string, string>();
  for (const { where, text } of ALL) {
    const key = text.toLowerCase().replace(/[^a-z0-9{}$]+/g, ' ').trim();
    // "Best, M." is a running joke, "{name}!" and "{name}." belong to two characters.
    if (key !== '{name}') assert.ok(!seen.has(key), `${where} repeats ${seen.get(key)}`);
    seen.set(key, where);
  }
  for (let i = 0; i < ALL.length; i++) for (let j = i + 1; j < ALL.length; j++) {
    if (ALL[i].text.length < 20 || ALL[j].text.length < 20) continue;
    assert.ok(alike(ALL[i].text, ALL[j].text) < 0.5, `${ALL[i].where} ~ ${ALL[j].where}\n${ALL[i].text}\n${ALL[j].text}`);
  }
});

test('no two replies of one character to one message start the same way for four words', () => {
  const seen = new Map<string, Reply>();
  for (const r of REPLIES) {
    const w = r.text.toLowerCase().match(/[\p{L}\d$']+/gu) ?? [];
    if (w.length < 6) continue;
    const key = `${r.char} ${r.email} ${w.slice(0, 4).join(' ')}`;
    assert.ok(!seen.has(key), `${at(r)}\n${seen.has(key) ? at(seen.get(key)!) : ''}`);
    seen.set(key, r);
  }
});

const SORRY = /\b(sorry|sry|apolog\w*|pardon|forgive)\b/i;
const settledRules: Partial<Record<Reason, (r: Reply) => boolean>> = {
  sorry: (r) => !SORRY.test(r.text),
  yes: (r) => /limit|only|once|max|tops|stop|per |final|at a time|closed|not a cent|no more|IT\.|one loan|\$[01]\./i.test(r.text),
  long: (r) => sentences(r.text) <= 2,
  emailspeak: (r) => !/best,|regards|kindly|per my|finds you|circl|attached|reach out|\bnoted\b|please note/i.test(r.text),
  unexplained: (r) => r.fresh === 'long' || /because|\bbc\b|half price/i.test(r.text),
  // "cold" (one human sentence) needs a human reader.
};
const freshRules: Record<Reason, (r: Reply) => boolean> = {
  sorry: (r) => SORRY.test(r.text),
  yes: (r) => (r.text.match(/\b(no|not|won't|can't|refuse|decline)\b/gi) ?? []).length >= 2,
  long: (r) => /^\S{1,9}$/.test(r.text),
  emailspeak: (r) => /^[a-z0-9]/.test(r.text) && !/\.$/.test(r.text),
  cold: (r) => r.text.length > 40,
  unexplained: (r) => /¹[^]*\n¹ /.test(r.text) && /1959/.test(r.text),
};
test('every correction can be seen in the text', () => {
  const bad: string[] = [];
  for (const r of REPLIES) {
    for (const s of r.settled) if (settledRules[s] && !settledRules[s](r)) bad.push(`settled ${s}: ${at(r)}`);
    if (r.fresh && !freshRules[r.fresh](r)) bad.push(`fresh ${r.fresh}: ${at(r)}`);
  }
  assert.deepEqual(bad, []);
});

test('characters stay themselves', () => {
  for (const { char, text } of [...REPLIES, ...LAST_WORDS, ...GREETINGS, ...REVIEWS]) if (char !== 'kip') assert.doesNotMatch(text, /!/, text);
  for (const { char, text } of REVIEWS) if (char === 'kip') assert.match(text, /!/, text);
});

test('reasons: at least two, all of them true about this reply, each with its own proof', () => {
  for (const r of REPLIES) {
    assert.ok(r.flaws.length >= 2 && new Set(r.flaws).size === r.flaws.length, at(r));
    const words = wordsIn(r.text), proofs = offeredReasons(r).map((f) => evidence(f, r));
    assert.equal(new Set(proofs).size, proofs.length, at(r));
    for (const p of proofs) assert.ok(p.length <= 36 && !p.includes('undefined'), `${p} ${at(r)}`);
    if (r.flaws.includes('sorry')) assert.match(r.text, r.fresh === 'sorry' ? /sorry|apolog/i : SORRY, at(r));
    if (r.flaws.includes('long')) assert.ok(words >= LONG || r.fresh === 'unexplained', `${words} ${at(r)}`);
    if (r.flaws.includes('cold')) assert.ok(r.fresh !== 'cold', at(r));
    // A single word cannot be too long, and somebody who refuses everything does not say yes to everything.
    if (r.fresh === 'long') assert.ok(!r.flaws.includes('long'), at(r));
    if (r.fresh === 'yes') assert.ok(!r.flaws.includes('yes'), at(r));
  }
});

// ---- playing the game ----

function seeded(seed: number) { return () => { seed = (seed * 1664525 + 1013904223) >>> 0; return seed / 2 ** 32; }; }
const REQUIRED: NarratorEvent[] = ['dayStart', 'predict', 'leverPulled', 'reasonGiven', 'fall', 'land', 'copyArrives'];

/** Plays one game. `choose(n)` picks 0..n-1. Checks every bubble and every moment of the narrator on the way. */
const PAIRS: [Char, Char][] = [['kip', 'morrow'], ['kip', 'dot'], ['dot', 'morrow']];
export function play(choose: (n: number) => number, rand: () => number, chars: [Char, Char], onLine: (l: NarratorLine) => void = () => {}) {
  const used = new Set<string>();
  const say = (event: NarratorEvent, ctx: NarratorContext = {}, must = true) => {
    const line = pickNarratorLine(event, ctx, used, rand);
    if (!line) { assert.ok(!must, `silent: ${event} ${JSON.stringify(ctx)}`); return null; }
    assert.ok(!used.has(line.id));
    used.add(line.id);
    onLine(line);
    return line;
  };
  for (const e of ['safety', 'chairFall', 'chairLand', 'intro'] as const) say(e);
  let pair: [Intern, Intern] = [hire(chars[0]), hire(chars[1])];
  let last: Intern | null = null;
  const given: Reason[] = [];
  const drops: Drop[] = [];
  let mondayDropped: Char | undefined;
  for (const day of DAYS) {
    const emails = emailsFor(day);
    const email = emails[choose(emails.length)];
    const base = { day, mondayDropped, ...(pair.some((i) => i.char === 'dot') ? { cast: 'dot' as const } : {}) };
    say('dayStart', base);
    const replies = pair.map((i) => findReply(i, email.id));
    replies.forEach((r, i) => assert.equal(replyKey(r), replyKey({ ...pair[i], email: email.id })));
    assert.ok(alike(replies[0].text, replies[1].text) < 0.4, `${at(replies[0])}\n${at(replies[1])}`);
    const bet = say('predict', base)!;
    say('waiting9', base); say('waiting20', base);
    const k = choose(2);
    const dropped = pair[k], survivor = pair[1 - k];
    const which = dropped.gen < survivor.gen ? 'older' : 'newer';
    const obeyed = bet.predicts === (day === 'mon' ? dropped.char : which);
    say('leverPulled', { ...base, char: dropped.char, obeyed, ...(day === 'mon' ? {} : { dropped: which as 'older' | 'newer' }) });
    const offered = offeredReasons(replies[k], given);
    assert.ok(offered.length === 2 || offered.length === 3);
    const reason = offered[choose(offered.length)];
    given.push(reason);
    drops.push({ day, dropped, survivor, reason });
    const same = given.filter((r) => r === reason).length;
    say('reasonGiven', { ...base, char: dropped.char, reason, ...(same > 1 ? { sameReason: same as 2 | 3 } : {}) });
    say('fall', { ...base, char: dropped.char });
    assert.ok(lastWords(dropped.char, reason, rand));
    say('land', { ...base, char: dropped.char });
    if (day === 'mon') mondayDropped = dropped.char;
    if (day === 'wed') { last = promote(survivor, reason); break; }
    const copy = copyOf(survivor, reason, day === 'mon' ? 2 : 3);
    assert.doesNotMatch(greeting(copy, reason, rand), /[{}]/);
    say('copyArrives', { ...base, char: copy.char, reason });
    pair = [settle(survivor), copy];
  }
  for (const e of ['promoted', 'floorEnter', 'floorWait', 'floorAsk', 'floorChoose', 'floorDrop', 'gone'] as const) say(e, { mondayDropped });
  say(choose(2) ? 'ownDropped' : 'championBeaten', { mondayDropped });
  for (const e of ['badge', 'share', 'rehire', 'end'] as const) say(e, { mondayDropped });
  const boss = bossType(drops);
  const said = review(boss, last!.char, drops.map((d) => d.reason), rand);
    assert.ok(!/kind regards/i.test(said) || drops.some((d) => d.reason === 'emailspeak'), said);
  return { given, used, boss };
}

test('every possible game: two different bubbles, true reasons, and a narrator who is never lost for words', () => {
  let paths = 0;
  const heard = new Set<string>();
  const bosses = new Map<BossType, number>();
  const walk = (prefix: number[], chars: [Char, Char]) => {
    const sizes: number[] = [];
    let i = 0;
    const { used, boss } = play((n) => { sizes.push(n); return prefix[i++] ?? 0; }, seeded(paths + 1), chars);
    for (const u of used) heard.add(u);
    bosses.set(boss, (bosses.get(boss) ?? 0) + 1);
    paths++;
    for (let d = prefix.length; d < sizes.length; d++) for (let v = 1; v < sizes[d]; v++) walk([...prefix, ...Array(d - prefix.length).fill(0), v], chars);
  };
  for (const chars of PAIRS) walk([], chars);
  assert.ok(paths > 4000, `${paths} paths`);
  assert.equal(bosses.size, 6, // everybody but the Former Boss
    `boss types: ${JSON.stringify([...bosses])}`);
  if (process.env.SHOW) console.log(bosses);
  const optional = new Set<NarratorEvent>(['introSkipped', 'returning', 'quickPick', 'ownWords', 'ownLost', 'muted', 'unmuted', 'skipToReal', 'skipWeek', 'judge', ...EVENTS.slice(EVENTS.indexOf('mindChanged'))]);
  const never = NARRATOR.filter((l) => !heard.has(l.id) && !optional.has(l.event) && !l.when?.why && !l.when?.fell && !l.id.startsWith('lever-early')).map((l) => l.id);
  // Badge without a Monday is for people who skipped straight to the real floor.
  // A first game always opens with "You will drop Kip". The game marks it as used when somebody comes back.
  const again = new Set<string>();
  for (let i = 0; i < 40; i++) again.add(pickNarratorLine('predict', { day: 'mon' }, ['predict-mon-1'], () => i / 40)!.id);
  assert.deepEqual([...again].sort(), ['predict-mon-2', 'predict-mon-3']);
  assert.deepEqual(never.filter((id) => !again.has(id)), ['badge'], 'lines nobody can ever hear');
  for (const reason of ['sorry', 'cold']) assert.ok(heard.has(`triple-${reason}`), `"${reason}" three times can never happen`);
});

test('narrator: every event, both answers to every prediction, two triples', () => {
  for (const e of EVENTS) assert.ok(NARRATOR.some((l) => l.event === e), e);
  for (const e of EVENTS) if (!REQUIRED.includes(e) && !COUNTED.includes(e) && !DOWN.includes(e) && e !== 'oddMessage') assert.ok(pickNarratorLine(e), `${e} without context`);
  for (const day of DAYS) for (const obeyed of [true, false]) {
    assert.ok(NARRATOR.filter((l) => l.event === 'leverPulled' && l.when?.day === day && l.when.obeyed === obeyed).length >= 2, `${day} ${obeyed}`);
  }
  for (const reason of ['sorry', 'cold'] as const) assert.equal(pickNarratorLine('reasonGiven', { reason, sameReason: 3 })?.id, `triple-${reason}`);
});

test('narrator: something to say whenever something goes wrong', () => {
  for (const why of WAITS) assert.equal(pickNarratorLine('floorWait', { why })?.id, `wait-${why}`);
  for (const by of ['idle', 'defied'] as const) assert.equal(pickNarratorLine('bossFall', { by })?.id, `boss-fall-${by}`);
  for (const company of ['chair', ...CHARS] as const) assert.equal(pickNarratorLine('bossLand', { company })?.id, `boss-land-${company}`);
  assert.equal(pickNarratorLine('returning', { cast: 'dot' })?.id, 'returning-dot');
  assert.equal(pickNarratorLine('badge', { fell: true, mondayDropped: 'kip' })?.id, 'badge-former');
  for (const mine of ['standing', 'fell'] as const) assert.equal(pickNarratorLine('returning', { mine })?.id, `returning-${mine}`);
  for (const message of ODD_KINDS) assert.equal(pickNarratorLine('oddMessage', { message })?.id, `odd-${message}`);
  for (const e of COUNTED) for (const times of [1, 2, 3] as const) assert.equal(NARRATOR.filter((l) => l.event === e && l.when?.times === times).length, 1, `${e} ${times}`);
});

test('narrator: short lines, correct ids, files and predictions', () => {
  assert.equal(new Set(NARRATOR.map((l) => l.id)).size, NARRATOR.length);
  for (const l of NARRATOR) {
    assert.doesNotMatch(l.text, /\b20[04]\b/, l.id);
    assert.equal(l.audio, `${l.id}.mp3`);
    assert.ok(EVENTS.includes(l.event), l.id);
    assert.equal(l.event === 'predict', l.predicts !== undefined, l.id);
    if (l.predicts) assert.equal(l.when?.day === 'mon', CHARS.includes(l.predicts as Char), l.id);
    // Said while something falls: about 4 seconds. Everywhere else he may finish his sentence, and any action cuts him off.
    const quick = ['chairFall', 'chairLand', 'reasonGiven', 'ownWords', 'fall', 'floorDrop', 'bossFall'].includes(l.event);
    assert.ok(l.text.split(/\s+/).length <= (quick ? 12 : 20) && l.text.length <= (quick ? 75 : 100), `too long: ${l.text}`);
    assert.doesNotMatch(l.text, /stanley/i);
  }
});

test('messages match the brief', () => {
  assert.deepEqual(EMAILS.map((e) => e.when), ['mon', 'mon', 'tue', 'tue', 'wed', 'wed', 'real', 'real', 'real', 'real', 'real']);
});
