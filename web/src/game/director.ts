import { FIRST_TIME, GREETINGS, NARRATOR } from '../../../content/src/index.ts';
import {
  WORTH_WAITING, DAYS, flawsIn, nearest, charOf, NAME, bossType, copyOf, hire, internName, roman, oddOf, offeredReasons, promote, settle,
  type BossType, type Career, type Char, type Day, type Drop, type DropProgress, type Email, type FloorState, type Intern, type Lane, type OwnWords,
  type NarratorEvent, type NarratorLine, type NarratorWhen, type RealDrop, type Reason, type Reply, type WaitWhy,
} from '@lis/core';
import { emails, findReply, greeting, lastWords, review, pickNarratorLine } from './content.ts';
import { sound } from '../sound/sound.ts';
import * as floor from './floor.ts';

export type Step =
  | 'test' | 'testfall' | 'testland' | 'wide'
  | 'mail' | 'left' | 'right' | 'pick' | 'why' | 'fall' | 'land' | 'clone'
  | 'bossfall' | 'bossland'
  | 'ride' | 'night' | 'wait' | 'replay' | 'ask' | 'think' | 'rleft' | 'rpick' | 'rwhy' | 'rfall' | 'rland' | 'reveal' | 'proof'
  | 'badge';

/**
 * What went wrong on the real floor, if anything. Never an error message, always something that happens in an office.
 * beaten: somebody else got in. late: 90 seconds passed. mute: nobody wrote anything, twice. lost: no word about the drop.
 * missed: it was their turn in line and nobody went in.
 */
export type Trouble = 'beaten' | 'late' | 'mute' | 'lost' | 'missed';

export interface State {
  step: Step;
  day: number;
  pair: Record<Lane, Intern>;
  emails: Email[];
  replies: Record<Lane, Reply | null>;
  gen: number;
  drops: Drop[];
  who: Lane | null;
  reason: Reason | null;
  lastWords: string;
  /** They typed the reason themselves, and the one on the mattress is still thinking about it. */
  thinking: boolean;
  /** The second reply can be read while the first is still being said. */
  both: boolean;
  greeting: string;
  /** What the narrator is saying. Always shown as a caption. */
  say: string;
  mute: boolean;
  returning: boolean;
  /** The lever the player is reaching for. The intern above it notices. */
  aim: Lane | null;
  /** The boss went through the floor. then: where the lift takes them afterwards. */
  fell: { by: 'idle' | 'defied'; then: 'pick' | 'ride' } | null;
  /** The intern this browser left on the real floor, now or on an earlier visit. */
  career: Career | null;
  /** Names of people really dropped here, for the boxes in the basement. */
  shelf: string[];
  /** The intern who rides to the real floor and ends up on the badge. */
  mine: Intern | null;
  /** They dropped it themselves on the real floor, so the badge must not call it the last one standing. */
  ownFell: boolean;
  /** Its name was taken by the champion, so it got the next number. */
  renamed: string | null;
  boss: BossType;
  review: string;
  real: {
    state: FloorState | null; ticket: string | null; message: string; from: string; answers: Record<Lane, string>;
    dropId: number | null; progress: DropProgress | null; landed: boolean;
    trouble: Trouble | null; silent: Lane | null;
    /** Written while waiting in line. ready: goes in by itself when it is their turn. */
    draft: string; ready: boolean;
  };
  offline: boolean;
  /** Somebody clicked an intern instead of the lever. The number restarts the little hop. */
  poked: { lane: Lane; n: number } | null;
  replay: { drop: RealDrop; kind: 'Live' | 'Replay' | 'Recording' } | null;
}

const rnd = <T,>(xs: T[]): T => xs[Math.floor(Math.random() * xs.length)];
const today = () => DAYS[Math.min(state.day, 2)];
export const calm = () => matchMedia('(prefers-reduced-motion: reduce)').matches;
const wait = (ms: number) => new Promise<void>((r) => setTimeout(r, ms));
const store = {
  get: (k: string) => { try { return localStorage.getItem(k); } catch { return null; } },
  set: (k: string, v: string) => { try { localStorage.setItem(k, v); } catch { /* private mode */ } },
};

/** The first game is always Kip against Morrow. Dot takes somebody's place in the second one, and may turn up in any later one. */
function cast(returning: boolean): [Char, Char] {
  if (!returning) return ['kip', 'morrow'];
  if (store.get('lis-dot') !== '1') return rnd<[Char, Char]>([['kip', 'dot'], ['dot', 'morrow']]);
  return rnd<[Char, Char]>([['kip', 'morrow'], ['kip', 'dot'], ['dot', 'morrow']]);
}

function fresh(returning: boolean): State {
  const [left, right] = cast(returning);
  return {
    step: 'test', day: 0,
    pair: { L: hire(left), R: hire(right) },
    emails: DAYS.map((d, i) => { const two = emails.filter((e) => e.when === d); return !returning && i === 0 ? two[0] : rnd(two); }),
    replies: { L: null, R: null }, gen: 1, drops: [], who: null, reason: null, both: false, lastWords: '', thinking: false, greeting: '', say: '',
    mute: store.get('lis-mute') === '1', returning, shelf: state?.shelf ?? [], mine: null, ownFell: false, renamed: null, boss: 'movingtarget', review: '', aim: null, fell: null, career: state?.career ?? null,
    real: { state: null, ticket: null, message: '', from: '', answers: { L: '', R: '' }, dropId: null, progress: null, landed: false, trouble: null, silent: null, draft: '', ready: false },
    replay: null, offline: typeof navigator !== 'undefined' && navigator.onLine === false, poked: null,
  };
}

let state: State;
// Judges always start at the chair: they may open the link twice, and the chair is the best ten seconds we have.
state = fresh(store.get('lis-seen') === '1' && !floor.judge);
const listeners = new Set<() => void>();
export const getState = () => state;
export const subscribe = (f: () => void) => { listeners.add(f); return () => void listeners.delete(f); };
function set(patch: Partial<State>) { state = { ...state, ...patch }; listeners.forEach((f) => f()); }
const setReal = (patch: Partial<State['real']>) => set({ real: { ...state.real, ...patch } });

/* ---------- time ---------- */
let timers: number[] = [];
const later = (ms: number, f: () => void) => void timers.push(window.setTimeout(f, ms));
const stop = () => { timers.forEach(clearTimeout); timers = []; };
/** From Tuesday on everything is a third faster. */
const pace = (ms: number) => (calm() ? Math.min(ms, 900) : state.day > 0 && state.step !== 'wide' ? ms * 0.67 : ms);

export const FALL = { chair: 1900, intern: 3300, delay: 120 };

/* ---------- the narrator ---------- */
const used = new Set<string>();
let prediction: NarratorLine['predicts'];
let obeyed: boolean | undefined;

function context(): NarratorWhen {
  const last = state.drops.at(-1);
  // Nobody said one of the six when they used their own words, so he must not quote one.
  const same = last && !last.own ? state.drops.filter((d) => d.reason === last.reason && !d.own).length : 0;
  const falling = state.who && ['why', 'fall', 'land', 'clone'].includes(state.step) ? state.pair[state.who] : last?.dropped;
  const other = state.who ? state.pair[state.who === 'L' ? 'R' : 'L'] : last?.survivor;
  return {
    day: today(), char: falling?.char, reason: last?.own ? undefined : state.reason ?? undefined, obeyed,
    sameReason: same === 3 ? 3 : same === 2 ? 2 : undefined,
    dropped: state.day > 0 && falling && other && falling.gen !== other.gen ? (falling.gen < other.gen ? 'older' : 'newer') : undefined,
    cast: state.day < 3 && [state.pair.L, state.pair.R].some((i) => i.char === 'dot') ? 'dot' : undefined,
    mondayDropped: state.day > 0 ? state.drops[0]?.dropped.char : undefined,
  };
}

/** Only the player may interrupt somebody who is talking. The game itself waits for the end of the sentence. */
const whenQuiet = (f: () => void) => { const left = sound.left(); if (left) later(left + 180, () => whenQuiet(f)); else f(); };

/** Remarks about what is on the screen right now. If they had to wait and the screen has changed, nobody needs them. */
const MOMENT: NarratorEvent[] = ['predict', 'waiting9', 'waiting20', 'away', 'awayReal', 'poked', 'mindChanged', 'quickPick', 'leverPulled', 'floorChoose', 'oneSilent', 'sameReply'];

/** Says one line for this moment, at most once a game. `heard` runs when he starts saying it. */
function narrate(event: NarratorEvent, delay = 0, keep = false, more: NarratorWhen = {}, heard?: (l: NarratorLine) => void): NarratorLine | null {
  const line = pickNarratorLine(event, { ...context(), ...more }, used);
  if (!line) { if (!keep) set({ say: '' }); return null; }
  used.add(line.id);
  const then = state.step;
  const go = () => whenQuiet(() => { if (state.step !== then && MOMENT.includes(event)) return; set({ say: line.text }); heard?.(line); sound.narrator(line); });
  if (delay) later(delay, go); else go();
  return line;
}

/** A remark about something the player just did. It may cut him off, but only when there is a remark. */
function answer(event: NarratorEvent, more: NarratorWhen = {}) {
  if (!pickNarratorLine(event, { ...context(), ...more }, used)) return;
  sound.hush(); narrate(event, 0, true, more);
}

/* ---------- things nobody planned ---------- */
const counts = { mindChanged: 0, poked: 0, away: 0 };
let defied = 0;
const again3 = (k: keyof typeof counts) => ({ times: Math.min(++counts[k], 3) as 1 | 2 | 3 });

/** They clicked the intern. The intern hops, the narrator objects. */
export function aim(lane: Lane | null) { if (state.aim !== lane) set({ aim: lane }); }
export function poke(lane: Lane) {
  if (!['mail', 'left', 'right', 'pick', 'rpick', 'ask'].includes(state.step)) return;
  set({ poked: { lane, n: (state.poked?.n ?? 0) + 1 } }); sound.pop();
  answer('poked', again3('poked'));
}

let leftAt = 0;
function watch() {
  document.addEventListener('visibilitychange', () => {
    if (document.hidden) { leftAt = Date.now(); sound.hush(); return; }
    if (Date.now() - leftAt < 8000) return;
    if (['mail', 'left', 'right', 'pick', 'why', 'land', 'clone'].includes(state.step)) narrate('away', 400, true, again3('away'));
    else if (['ask', 'rpick', 'rwhy'].includes(state.step)) narrate('awayReal', 400, true);
  });
  const net = (offline: boolean) => {
    if (offline === state.offline) return;
    set({ offline });
    if (!['testfall', 'wide', 'fall', 'ride', 'rfall', 'rland', 'reveal'].includes(state.step)) narrate(offline ? 'offline' : 'online', 0, true);
  };
  addEventListener('offline', () => net(true)); addEventListener('online', () => net(false));
}

/** His lines in the order in which they can come up. The first ones are fetched while the player still looks at the chair. */
const ORDER: NarratorEvent[] = ['chairFall', 'intro', 'dayStart', 'predict', 'leverPulled', 'quickPick', 'introSkipped', 'returning', 'reasonGiven', 'ownWords', 'fall', 'land', 'copyArrives', 'mindChanged', 'skipToReal', 'skipWeek', 'promoted', 'floorEnter', 'floorAsk', 'floorChoose'];
function prepareVoices() {
  const rank = (e: NarratorEvent) => (ORDER.indexOf(e) + 1 || ORDER.length + 1), days = ['mon', 'tue', 'wed'], day = (l: NarratorLine) => Math.max(0, days.indexOf(String(l.when?.day)));
  void sound.prepareNarrator([...NARRATOR].sort((a, b) => (rank(a.event) > 2 && rank(b.event) > 2 ? day(a) - day(b) : 0) || rank(a.event) - rank(b.event)));
}

/* ---------- the chair, the title, three practice days ---------- */
export function begin() {
  sound.setMute(state.mute); watch();
  window.setTimeout(() => { sound.warm(); prepareVoices(); }, 400);
  floor.state().then((s) => { setReal({ state: s }); lend(); if (s) void floor.building().then((b) => b && set({ shelf: b.basement.slice(0, 7).map((x) => x.name) })); });
  // Everybody starts at the chair, also the second time: it is the best ten seconds here, and phones stay silent until the first tap.
  if (state.returning) { used.add('predict-mon-1'); void remember(); narrate('safety'); }
  else narrate(floor.judge ? 'judge' : 'safety');
}
const narrateReturn = () => narrate('returning', 0, false, { mine: state.career ? (state.career.standing ? 'standing' : 'fell') : undefined });

/** Looks up what became of the intern they left here last time. Never holds the game up for long. */
async function remember() {
  const id = Number(store.get('lis-mine')) || 0; if (!id || __STATIC__) return;
  const c = await Promise.race([floor.career(id), wait(700).then(() => null)]);
  if (c) set({ career: c });
}

/** A second visit is greeted on Monday, after the chair. */
const firstDay = () => (state.returning ? narrateReturn : undefined);
export function dropChair() {
  if (state.step !== 'test') return;
  sound.hush(); sound.unlock(); sound.lever(); sound.fall(FALL.chair);
  set({ step: 'testfall' }); narrate('chairFall');
  later(calm() ? 50 : FALL.chair + FALL.delay, () => {
    set({ step: 'testland' }); sound.thump();
    later(1500, () => { set({ step: 'wide' }); narrate('intro'); later(6300, () => startDay(firstDay())); });
  });
}

export function skipIntro() {
  stop(); sound.unlock(); sound.hush(); store.set('lis-seen', '1');
  if (state.returning) { startDay(narrateReturn); return; }
  narrate('introSkipped'); startDay(() => null, 2200);
}

/** A copy made from the boss's own words brought its replies along. Everybody else's were written and recorded before. */
function replyOf(i: Intern, email: string): Reply {
  const text = i.own?.replies[email]; if (!text) return findReply(i, email);
  const flaws = flawsIn(text);
  return { char: i.char, email, settled: i.settled, fresh: null, text, flaws: flaws.length ? flaws : ['unexplained'], own: true };
}
const speak = (r: Reply | null) => (r?.own ? 0 : sound.reply(r));
/** Words without a recording stay as long as it takes to read them. */
const reading = (r: Reply | null) => (r?.own ? 700 + r.text.length * 45 : 0);

function startDay(say: () => unknown = () => narrate('dayStart'), firstBeat?: number) {
  stop(); store.set('lis-seen', '1');
  const e = state.emails[state.day];
  if (state.pair.L.char === 'dot' || state.pair.R.char === 'dot') store.set('lis-dot', '1');
  obeyed = undefined; prediction = undefined;
  rightAt = 0;
  set({ step: 'mail', both: false, who: null, reason: null, poked: null, replies: { L: replyOf(state.pair.L, e.id), R: replyOf(state.pair.R, e.id) } });
  sound.prepare([state.replies.L, state.replies.R].filter((r) => !r?.own), e);
  say();
  // Each of them reads its own reply. A tap on the room, or a lever, is always faster than they are.
  const right = () => {
    if (!state.both) { sound.pop(); rightAt = performance.now(); }
    set({ step: 'right', both: true });
    const spoken = speak(state.replies.R);
    beat2(Math.max(pace(1500), spoken + 250, reading(state.replies.R)), () => {
      set({ step: 'pick' });
      // He keeps quiet while you read, then tells you what you are about to do.
      const words = `${state.replies.L?.text} ${state.replies.R?.text}`.split(/\s+/).length;
      later(spoken ? 350 : Math.min(4200, 700 + words * 90), () => narrate('predict', 0, true, {}, (l) => { prediction = l.predicts; }));
      waitForThem();
    });
  };
  const left = () => {
    set({ step: 'left' }); sound.pop();
    const spoken = speak(state.replies.L), soon = pace(1900);
    // Everybody knows the rules after Monday, so both replies are there at once and the levers are lit.
    if (state.day > 0) { set({ both: true }); rightAt = performance.now(); } else if (spoken > soon + 600) later(soon, () => { set({ both: true }); sound.pop(); rightAt = performance.now(); });
    beat2(Math.max(soon, spoken + 250, reading(state.replies.L)), right);
  };
  // First the narrator, then the message in the voice of whoever sent it, then the interns.
  const read = () => {
    const spoken = sound.mail(e); if (!spoken) return left();
    set({ say: '' }); beat2(spoken + 350, left);
  };
  beat2(pace(firstBeat ?? 2600), () => whenQuiet(read), left);
}

/** The next thing in line, which an impatient player can have at once. */
let next: (() => void) | null = null, rightAt = 0;
function beat2(ms: number, f: () => void, now = f) { next = now; later(ms, () => whenQuiet(f)); }
export function hurry() {
  if (!['mail', 'left', 'right'].includes(state.step) || !next) return;
  const f = next; next = null; stop(); sound.unlock(); sound.hush(); f();
}

function waitForThem() {
  later(13_000, () => { sound.nudge(); narrate('waiting9', 0, true); });
  later(24_000, () => narrate('waiting20', 0, true));
  // The narrator has a lever too. Once a game, and only if somebody is there to see it.
  const patience = () => {
    if (state.step !== 'pick' || state.fell) return;
    if (document.hidden || scrollY > innerHeight / 3) { later(5000, patience); return; }
    bossFalls('idle', 'pick');
  };
  later(42_000, patience);
}

/** The trapdoor under the boss. They land among the people they dropped, and take the lift back to where they were. */
function bossFalls(by: 'idle' | 'defied', then: 'pick' | 'ride') {
  stop(); sound.hush();
  set({ step: 'bossfall', fell: { by, then }, aim: null, say: '', who: null });
  sound.trapdoor(); sound.fall(FALL.intern); narrate('bossFall', 0, false, { by });
  later(calm() ? 50 : FALL.intern + FALL.delay, () => {
    const company = state.drops.at(-1)?.dropped.char ?? 'chair';
    set({ step: 'bossland' }); sound.thump();
    whenQuiet(() => {
      set({ say: '' });
      const spoken = company === 'chair' ? 0 : sound.voice(company, FIRST_TIME[company]);
      later(Math.max(spoken, 1300) + 250, () => narrate('bossLand', 0, false, { company }));
    });
  });
}

export function bossBack() {
  if (state.step !== 'bossland' || !state.fell) return;
  stop(); sound.hush(); sound.lift();
  if (state.fell.then === 'ride') { ride(); return; }
  set({ step: 'pick', say: '' }); narrate('bossBack');
}

export function pull(lane: Lane) {
  if (!['mail', 'left', 'right', 'pick'].includes(state.step)) return;
  // Whoever has had the second reply in front of them for a while may well have read it, even if it is still being said.
  const quick = state.step !== 'pick' && !(rightAt && performance.now() - rightAt > 1500);
  next = null;
  stop(); sound.unlock(); sound.hush(); sound.lever();
  const it = state.pair[lane], other = state.pair[lane === 'L' ? 'R' : 'L'];
  obeyed = prediction === undefined ? undefined
    : prediction === it.char || (prediction === 'older' && it.gen < other.gen) || (prediction === 'newer' && it.gen > other.gen);
  if (obeyed === false) defied++;
  set({ step: 'why', who: lane, aim: null });
  narrate(quick ? 'quickPick' : 'leverPulled');
}

export function changeMind() {
  const real = state.step === 'rwhy';
  if (!real && state.step !== 'why') return;
  if (!real && obeyed === false) defied--;
  sound.hush(); set({ step: real ? 'rpick' : 'pick', who: null, say: '' });
  narrate('mindChanged', 0, true, again3('mindChanged'));
}

export const reasonsNow = (): Reason[] => {
  if (!state.who) return [];
  const r = state.replies[state.who];
  return offeredReasons({ flaws: r?.flaws ?? [] }, state.drops.map((x) => x.reason));
};

export function giveReason(reason: Reason) {
  if (state.step !== 'why' || !state.who) return;
  stop(); sound.hush();
  const lane = state.who, dropped = state.pair[lane], survivor = state.pair[lane === 'L' ? 'R' : 'L'];
  const drops = [...state.drops, { day: today(), dropped, survivor, reason }];
  set({ step: 'fall', reason, drops, lastWords: lastWords(dropped.char, reason) });
  sound.prepareVoice(dropped.char, state.lastWords); sound.trapdoor(); sound.fall(FALL.intern);
  if (!narrate('reasonGiven', 0, true)) narrate('fall');
  later(calm() ? 50 : FALL.intern + FALL.delay, () => {
    set({ step: 'land' }); sound.thump();
    if (state.day < 2) {
      const copy = copyOf(survivor, reason, state.gen + 1);
      for (const g of GREETINGS) if (g.char === copy.char && g.reason === reason) sound.prepareVoice(copy.char, g.text.replaceAll('{name}', internName(copy)));
    }
    whenQuiet(() => {
      set({ say: '' });
      const spoken = sound.voice(dropped.char, state.lastWords);
      later(Math.max(spoken, 1100) + 250, () => narrate('land'));
    });
  });
}

/** Their own words need a server, and a copy that can overdo them. On Wednesday nobody is copied. */
export const canSayIt = () => !__STATIC__ && !state.offline && state.day < 2 && !!state.real.state?.own;

/** The question on its way, and what came back. Null: nothing usable, and the nearest of the six has to do. */
let asked: Promise<OwnWords | null> | null = null, heardYou: OwnWords | null = null;
const bare = ({ char, gen, settled, fresh }: Intern): Intern => ({ char, gen, settled, fresh });

/** The same drop, for a reason we never prepared. The fall and the mattress are the time in which the answer is written. */
export function giveOwnReason(why: string) {
  if (state.step !== 'why' || !state.who || !why.trim()) return;
  stop(); sound.hush();
  const lane = state.who, dropped = state.pair[lane], survivor = state.pair[lane === 'L' ? 'R' : 'L'];
  const guess = nearest(why, state.replies[lane]?.flaws), drop: Drop = { day: today(), dropped, survivor, reason: guess, own: true };
  const [email, tomorrow, after] = state.emails.slice(state.day).map((e) => e.id);
  const question = floor.own({ why: why.trim(), dropped: bare(dropped), copy: { ...bare(settle(survivor)), gen: state.gen + 1 }, email, next: tomorrow, ...(after && { later: after }) });
  asked = question; heardYou = null;
  set({ step: 'fall', reason: guess, drops: [...state.drops, drop], lastWords: '', thinking: true });
  sound.trapdoor(); sound.fall(FALL.intern); narrate('ownWords');
  const answered = (w: OwnWords | null) => {
    if (asked !== question) return;   // they started over meanwhile
    asked = null; heardYou = w;
    const reason = w?.nearest ?? guess;
    void floor.state().then((s) => s && setReal({ state: s }));   // perhaps that was their last one for today
    set({ reason, drops: state.drops.map((d) => (d === drop ? { ...d, reason } : d)), lastWords: w?.lastWords ?? lastWords(dropped.char, reason), thinking: false });
    whenQuiet(() => {
      set({ say: '' });
      const spoken = w ? 700 + w.lastWords.length * 45 : sound.voice(dropped.char, state.lastWords);
      later(Math.max(spoken, 1100) + 250, () => narrate(w ? 'land' : 'ownLost'));
    });
  };
  later(calm() ? 50 : FALL.intern + FALL.delay, () => { set({ step: 'land' }); sound.thump(); void question.then(answered); });
}

/** After Monday and Tuesday a copy arrives. After Wednesday nobody is copied: the lift goes to the real floor. */
export function up() {
  if (state.step !== 'land' || !state.who || !state.reason || state.thinking) return;
  stop(); sound.hush();
  const lane = state.who, keep: Lane = lane === 'L' ? 'R' : 'L', survivor = state.pair[keep];
  if (state.day === 2) {
    const mine = promote(survivor, state.reason);
    set({ mine });
    if (defied >= 3 && !state.fell) bossFalls('defied', 'ride'); else ride();
    return;
  }
  const gen = state.gen + 1, w = state.drops.at(-1)?.own ? heardYou : null, [, tomorrow, after] = state.emails.slice(state.day).map((e) => e.id);
  const copy: Intern = { ...copyOf(survivor, state.reason, gen), ...(w && { own: { greeting: w.greeting, replies: { [tomorrow]: w.next, ...(after && w.later && { [after]: w.later }) } } }) };
  set({ step: 'clone', say: '', gen, greeting: copy.own?.greeting ?? greeting(copy), pair: { [keep]: survivor, [lane]: copy } as Record<Lane, Intern> });
  sound.lift();
  later(calm() ? 200 : 1500, () => {
    sound.pop();
    const spoken = copy.own ? 900 + state.greeting.length * 50 : sound.voice(copy.char, state.greeting);
    later(Math.max(spoken, 1200) + 250, () => narrate('copyArrives'));
  });
}

const given = () => state.drops.filter((x) => !x.own).map((x) => x.reason);
function ride() {
  const mine = state.mine!, boss = state.fell ? 'former' : bossType(state.drops);
  set({ boss, review: review(boss, mine.char, given()), step: 'ride', say: '' });
  narrate('promoted');
  later(calm() ? 1200 : 4200, enterNight);
}

export function nextDay() {
  if (state.step !== 'clone' || !state.who) return;
  const lane = state.who, keep: Lane = lane === 'L' ? 'R' : 'L';
  sound.hush();
  set({ day: state.day + 1, pair: { ...state.pair, [keep]: settle(state.pair[keep]) } });
  startDay();
}

/* ---------- the real floor ---------- */
/** The office lends the opposite of the champion, so the two never answer alike. */
const lent = () => (state.real.state?.champion?.char === 'morrow' ? 'kip' as const : 'morrow' as const);
/** Somebody fast can skip before the champion is known. Swap the borrowed intern while nobody has met it. */
function lend() {
  if (!borrowed() || !state.mine || !['night', 'wait'].includes(state.step) || state.mine.char === lent()) return;
  const mine = { ...state.mine, char: lent() }; set({ mine, review: review(state.boss, mine.char) });
}
export const judge = floor.judge;
export function skipToReal() {
  if (state.mine && ['night', 'wait', 'ask'].includes(state.step)) return;
  stop(); clearDeadline(); sound.unlock(); sound.hush(); store.set('lis-seen', '1');
  // Nobody was raised yet, so the office lends one. A half-finished week keeps its own survivor.
  const last = state.drops.at(-1);
  // Whoever has met the copy takes the copy: that is the one they have just made.
  const met = last && (state.step === 'clone' || state.day >= state.drops.length) ? [state.pair.L, state.pair.R].find((i) => i.gen === state.gen) : undefined;
  const mine = met ? settle(met) : last ? promote(last.survivor, last.reason) : { char: lent(), gen: 2, settled: ['long' as const], fresh: null };
  const boss = state.fell ? 'former' : state.drops.length === 3 ? bossType(state.drops) : 'movingtarget';
  set({ mine, boss, review: review(boss, mine.char), who: null });
  narrate(state.drops.length ? 'skipWeek' : 'skipToReal');
  enterNight(true);
}

async function enterNight(keepSay?: boolean) {
  set({ step: 'night', day: 3, who: null });
  if (keepSay !== true) narrate('floorEnter');
  const s = await floor.state();
  setReal({ state: s }); rename();
}
/** Two characters with one name help nobody. The champion was here first. */
function rename() {
  const champion = state.real.state?.champion, mine = state.mine;
  if (!champion || !mine || champion.name !== internName(mine)) return;
  set({ renamed: champion.name, mine: { ...mine, gen: mine.gen + 1 } });
}

/** One request at a time: a double click on a slow line must not count as two people. */
let asking = false;
export async function enterFloor() {
  if (asking || !['night', 'wait'].includes(state.step)) return;
  asking = true;
  try {
    stop(); sound.hush(); title();
    let s = await floor.state(), beaten = false;
    setReal({ state: s, trouble: null, silent: null }); rename();
    if (s?.open && state.mine) {
      const t = await floor.enter(state.mine);
      if (t) {
        const { ready, draft } = state.real;
        floor.leaveLine(); stopBeat();
        setReal({ ticket: t.ticket, ready: false }); set({ step: 'ask' });
        if (ready && draft.trim()) void ask(draft.trim()); else narrate('floorAsk');
        return;
      }
      beaten = ['busy', 'resting', 'queue'].includes(floor.lastError);
      s = await floor.state(); setReal({ state: s });
    }
    waitOutside(beaten ? 'beaten' : null);
  } finally { asking = false; }
}

/** The player never sees an error. The office gives a reason of its own and shows an earlier drop. */
function waitOutside(trouble: Trouble | null) {
  clearDeadline();
  const s = state.real.state, drop = s?.replay ?? floor.RECORDING;
  setReal({ trouble, ticket: null });
  set({ step: 'wait', who: null, replay: drop ? { drop, kind: s?.replay ? 'Replay' : 'Recording' } : null });
  if (trouble === 'late') narrate('floorLate');
  else if (trouble === 'lost') narrate('dropLost');
  else if (trouble !== 'missed') {
    const why: WaitWhy | undefined = __STATIC__ ? 'static' : !s ? 'closed' : trouble === 'beaten' ? 'beaten' : s.why ?? undefined;
    narrate('floorWait', 0, false, { why });
  } else set({ say: '' });
  lastSeen = Math.max(lastSeen, s?.replay?.id ?? 0);
  if (!trouble || trouble === 'beaten') void queue(); else beat();
}

/* The ticket lasts 90 seconds after the answers. The interns say so before they leave. */
let deadline: number[] = [];
const clearDeadline = () => { deadline.forEach(clearTimeout); deadline = []; };
function startDeadline() {
  clearDeadline();
  const choosing = () => ['rleft', 'rpick', 'rwhy'].includes(state.step);
  deadline.push(window.setTimeout(() => choosing() && narrate('floorSlow', 0, true), 58_000));
  deadline.push(window.setTimeout(() => { if (choosing()) tooLate(); }, 88_000));
}
async function tooLate() {
  stop(); sound.hush();
  setReal({ state: await floor.state() });
  waitOutside('late');
}

/* ---------- the line ---------- */
const clear = (t: number) => window.clearTimeout(t);
let beating = 0, lastSeen = 0;
const stopBeat = () => { clear(beating); beating = 0; };
const waiting = () => state.step === 'wait' || (floor.inLine() && ['replay', 'rfall', 'rland', 'proof'].includes(state.step));
const title = (t?: string) => { document.title = t ?? pageTitle; };
const pageTitle = typeof document === 'undefined' ? '' : document.title;

/** Takes a place, if this is something that passes by itself. */
export async function queue() {
  const why = state.real.state?.why;
  if (!__STATIC__ && !floor.inLine() && why && WORTH_WAITING.includes(why)) await floor.join();
  if (state.step !== 'wait') { floor.leaveLine(); return; }
  if (state.real.trouble === 'missed') setReal({ trouble: null });
  const s = await floor.state();
  if (state.step === 'wait') { if (s) setReal({ state: s }); beat(); }
}

/** While you wait, this keeps your place, shows other people's drops as they happen, and tells you when it is your turn. */
function beat() {
  stopBeat();
  beating = window.setTimeout(async () => {
    if (!waiting()) { floor.leaveLine(); title(); return; }
    const s = await floor.state(), seen = state.real.state;
    if (!waiting()) { beat(); return; }
    // While the door is shut for the same reason, keep the clock that is already running.
    setReal({ state: s && seen && s.why === seen.why && s.phase === seen.phase && !floor.inLine() && s.why !== 'busy' ? { ...s, opensInMs: seen.opensInMs } : s });
    if (s?.line && floor.inLine() && s.line.ahead === null) {
      floor.leaveLine(); title();
      // Not missed: the office restarted and forgot everybody, or the reason changed. Ask again.
      if (s.line.missed) { setReal({ trouble: 'missed', ready: false }); set({ say: '' }); } else if (!s.open) await floor.join();
    }
    const mine = s?.open && s.line?.ahead === 0;
    if (mine && document.title === pageTitle) { title('Your turn!'); sound.nudge(); }
    if (!mine && document.title !== pageTitle) title();
    // Written and marked as ready: no need to click again. But nobody goes in from another tab.
    if (mine && state.step === 'wait' && state.real.ready && !document.hidden) { void enterFloor(); return; }
    const drop = s?.live?.lastWords ? s.live : s?.replay;
    if (state.step === 'wait' && !mine && floor.inLine() && drop && drop.id > lastSeen) { lastSeen = drop.id; watch1(drop, 'Live'); }
    else if (state.replay && drop?.id === state.replay.drop.id && drop.goneStatus !== state.replay.drop.goneStatus) set({ replay: { ...state.replay, drop } });
    beat();
  }, 2500);
}
export function setDraft(draft: string, ready = false) { setReal({ draft, ready }); }

export function watchReplay() { if (state.replay) watch1(state.replay.drop, state.replay.kind); }
function watch1(d: RealDrop, kind: NonNullable<State['replay']>['kind']) {
  stop(); sound.hush(); sound.unlock();
  set({ step: 'replay', who: 'L', lastWords: d.lastWords, say: '', replay: { drop: d, kind } });
  const voice = kind === 'Recording' ? Promise.resolve(null) : floor.voice(d.id);
  later(900, () => {
    set({ step: 'rfall' }); sound.trapdoor(); sound.fall(FALL.intern);
    later(calm() ? 50 : FALL.intern + FALL.delay, () => {
      sound.thump(); set({ step: 'rland' }); void lastWordsAloud(d, voice);
      later(kind === 'Live' ? 2600 : 3600, () => { set({ step: 'proof' }); if (floor.inLine()) later(3600, backToLine); });
    });
  });
}
export function backToLine() {
  if (!state.replay || state.step !== 'proof') return;
  stop(); sound.hush(); set({ step: 'wait', who: null, lastWords: '', say: '', replay: { ...state.replay, kind: 'Replay' } });
  if (!beating) beat();
}
export const inLine = floor.inLine;

export async function ask(message: string, preset?: Email) {
  if (state.step !== 'ask' || !state.real.ticket) return;
  stop(); sound.hush();
  setReal({ message: preset?.text ?? message, from: preset?.from ?? 'Your message', silent: null, draft: '' });
  set({ step: 'think', say: '' });
  const odd = preset ? null : oddOf(message), spoken = preset ? sound.mail(preset) + 300 : 0;
  if (odd) narrate('oddMessage', 500, true, { message: odd });
  const q = preset ? { preset: preset.id } : { message };
  const answer = async () => {
    const a = await floor.ask(state.real.ticket!, q);
    if (a || floor.lastError !== 'ticket-expired') return a;
    // It ran out while they were typing. Go in again without making a scene.
    const t = await floor.enter(state.mine!); if (!t) return null;
    setReal({ ticket: t.ticket }); return floor.ask(t.ticket, q);
  };
  const [a] = await Promise.all([answer(), wait(Math.max(odd ? 2800 : 1500, spoken))]);
  if (!a) return nobodyWrote();
  muted = 0;
  setReal({ answers: { L: a.left, R: a.right }, silent: a.silent ?? null, trouble: null });
  startDeadline();
  set({ step: 'rleft' }); sound.pop();
  later(1500, () => { set({ step: 'rpick' }); sound.pop(); later(2600, () => narrate(a.silent ? 'oneSilent' : a.left.trim().toLowerCase() === a.right.trim().toLowerCase() ? 'sameReply' : 'floorChoose', 0, true)); });
}

/** Nobody was dropped and the ticket still works, so the message goes back into the box. Twice is enough, though. */
let muted = 0;
async function nobodyWrote() {
  if (floor.lastError === 'reply-failed' && ++muted < 2) {
    setReal({ trouble: 'mute' }); set({ step: 'ask' }); narrate('bothSilent'); return;
  }
  const beaten = ['busy', 'resting', 'queue'].includes(floor.lastError);
  setReal({ state: await floor.state() });
  waitOutside(beaten ? 'beaten' : muted ? 'mute' : null); muted = 0;
}

export function pullReal(lane: Lane) {
  if (!['rleft', 'rpick'].includes(state.step)) return;
  stop(); sound.hush(); sound.lever();
  set({ step: 'rwhy', who: lane, say: '', aim: null });
}

export async function giveRealReason(reason: Reason) {
  if (asking || state.step !== 'rwhy' || !state.who || !state.real.ticket) return;
  asking = true; stop(); sound.hush(); clearDeadline();
  const { ticket } = state.real, lane = state.who;
  let res = await floor.drop(ticket, lane, reason);
  // The drop may have happened and only the answer got lost. Asking again gives the same number.
  if (!res && !floor.lastError) { await wait(900); res = await floor.drop(ticket, lane, reason); }
  asking = false;
  if (!res) {
    const late = floor.lastError === 'ticket-expired';
    setReal({ state: await floor.state() }); waitOutside(late ? 'late' : 'lost'); return;
  }
  voiced = floor.voice(res.id); spokenFor = 0;
  setReal({ dropId: res.id, progress: null, landed: false });
  store.set('lis-mine', String(res.id)); set({ career: null });
  set({ step: 'rfall', reason, lastWords: '' });
  sound.trapdoor(); sound.fall(FALL.intern); narrate('floorDrop');
  pollDrop(res.id);
  later(calm() ? 50 : FALL.intern + FALL.delay, () => { sound.thump(); set({ step: 'rland', say: '' }); setReal({ landed: true }); landedReal();
    // Words that never arrive must not leave anybody staring at a mattress.
    later(16_000, () => {
      if (state.step !== 'rland' || state.lastWords) return;
      set({ step: state.real.progress ? 'reveal' : 'proof' }); narrate('noLastWords');
      if (state.real.progress) later(4200, () => set({ step: 'proof' }));
    });
  });
}

function pollDrop(id: number) {
  const tick = async () => {
    const p = await floor.progress(id);
    if (state.real.dropId !== id) return;
    if (p) {
      const first = !state.lastWords && p.drop.lastWords;
      setReal({ progress: p });
      if (first) { set({ lastWords: p.drop.lastWords }); if (state.real.landed) landedReal(); }
      if (p.gone && !goneSaid && ['reveal', 'proof'].includes(state.step)) { goneSaid = true; narrate('gone', 0, true); }
      // Done: the board on the roof gets the new champion.
      if (p.gone && (p.phase === 'READY' || p.phase === 'RESTING')) { void floor.state().then((f) => f && setReal({ state: f })); return; }
    }
    if (polls++ < 200) window.setTimeout(tick, 700);
  };
  let polls = 0; goneSaid = false; tick();
}
let goneSaid = false;

/** The voice is made while they fall. It has until three seconds after the words are on the screen, then the caption was enough. */
let voiced: Promise<ArrayBuffer | null> = Promise.resolve(null), spokenFor = 0;
const LATE = 3000;
async function lastWordsAloud(d: RealDrop, voice: Promise<ArrayBuffer | null>): Promise<number> {
  if (sound.recorded(d.char, d.lastWords)) return sound.voice(d.char, d.lastWords);
  const b = await Promise.race([voice, wait(LATE).then(() => null)]);
  return b && state.step === 'rland' ? sound.live(b) : 0;
}

async function landedReal() {
  const p = state.real.progress;
  if (!state.lastWords || !p || state.step !== 'rland' || spokenFor === p.id) return;
  spokenFor = p.id;
  const from = performance.now(), spoken = await lastWordsAloud(p.drop, voiced);
  if (state.step !== 'rland' || state.real.dropId !== p.id) return;
  later(Math.max(spoken, 1400 - (performance.now() - from)) + 500, () => {
    // A borrowed intern was never "yours", so the narrator keeps those lines for people who raised one.
    set({ step: 'reveal', say: '' }); sound.pop(); 
    const line = p.drop.name === p.drop.survivor ? narrate('sameName') : borrowed() ? null : narrate(p.droppedOwn ? 'ownDropped' : 'championBeaten');
    later(line ? 6200 : 4200, () => { set({ step: 'proof' }); if (state.real.progress?.gone && !goneSaid) { goneSaid = true; narrate('gone', 0, true); }
      later(14_000, () => { if (state.step === 'proof' && !state.real.progress?.gone) narrate('stillThere', 0, true); });
    });
  });
}

/* ---------- Friday ---------- */
/** They came straight here and got an intern from the office. */
export const borrowed = () => state.drops.length === 0;
/** Everything this boss has complained about, once each. */
export const style = (): Reason[] => [...new Set([...state.drops.map((x) => x.reason), ...(state.reason ? [state.reason] : [])])];
/** The reply that was not dropped, once the other one is gone. It is theirs to send. */
export const kept = (): Lane | null => {
  const { who, step, replay, real } = state, l = who === 'L' ? 'R' : 'L';
  return step === 'proof' && who && !replay && real.progress?.gone && real.silent !== l && real.answers[l].trim() ? l : null;
};
export const canBadge = () => state.drops.length === 3 || (state.real.progress !== null && state.reason !== null);
export function toBadge() {
  if (!canBadge() || !state.mine) return;
  stop(); sound.hush(); clearDeadline(); leave(); setReal({ dropId: null });
  if (state.drops.length < 3 && state.reason) {
    // They skipped practice, so the one real reason decides.
    const boss: BossType = state.fell ? 'former' : ['sorry', 'yes'].includes(state.reason) ? 'bouncer' : ['long', 'emailspeak'].includes(state.reason) ? 'redpen' : 'therapist';
    // Their borrowed intern may be the one in the basement. The badge shows who is still standing.
    const p = state.real.progress, name = p?.drop.survivor.split(' ');
    const mine: Intern = borrowed() && p?.droppedOwn && name
      ? { char: charOf(name[0]), gen: Array.from({ length: 200 }, (_, i) => i + 1).find((n) => roman(n) === name[1]) ?? 1, settled: [state.reason], fresh: null }
      : state.mine;
    set({ boss, mine, review: review(boss, mine.char, [...given(), state.reason]) });
  }
  const p = state.real.progress;
  set({ ownFell: !borrowed() && !!p?.droppedOwn });
  void remember();
  set({ step: 'badge', day: 4 }); narrate('badge', 0, false, { fell: state.fell ? true : undefined }); later(7000, () => narrate('end', 0, true)); }
export function said(event: 'share' | 'rehire') { answer(event); }

const leave = () => { floor.leaveLine(); stopBeat(); title(); };
export function again() {
  stop(); sound.hush(); clearDeadline(); leave(); muted = 0; asked = heardYou = null; used.clear(); used.add('predict-mon-1');
  counts.mindChanged = counts.poked = counts.away = defied = 0;
  const mute = state.mute; state = { ...fresh(true), mute }; set({});
  floor.state().then((s) => setReal({ state: s })); startDay(narrateReturn);
}

export function toggleMute() {
  const mute = !state.mute; store.set('lis-mute', mute ? '1' : '0');
  if (!mute) sound.unlock();
  set({ mute }); sound.setMute(mute); narrate(mute ? 'muted' : 'unmuted', 0, true);
}

/** Jump straight to a moment. Used by the screenshot checks, never linked from the page. */
export function debugJump(patch: Partial<State>) { stop(); set(patch); }
export const nameOf = (i: Intern) => internName(i);
export const plain = (i: Intern) => NAME[i.char];
export type { Day };
