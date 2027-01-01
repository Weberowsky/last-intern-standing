import { evidence, flawsIn, internName, possible, REASON, reasonLabel, roman, type Lane } from '@lis/core';
import { useEffect, useRef, useState, type ReactNode } from 'react';
import * as d from '../game/director.ts';
import { emails } from '../game/content.ts';
import lever from '../art/lever.svg?raw';

const Lever = () => <span className="lever" aria-hidden="true" dangerouslySetInnerHTML={{ __html: lever }} />;
const Big = ({ onClick, children, icon, disabled, aim }: { onClick: () => void; children: ReactNode; icon?: boolean; disabled?: boolean; aim?: Lane }) =>
  <button className="big" onClick={onClick} disabled={disabled} {...(aim && { onPointerEnter: () => d.aim(aim), onPointerLeave: () => d.aim(null), onFocus: () => d.aim(aim), onBlur: () => d.aim(null) })}>{icon && <Lever />}{children}</button>;

/** A few to borrow. Their own message is better, so there are not many. */
const presets = emails.filter((e) => ['real1', 'real2', 'real5'].includes(e.id));
const SHORT: Record<string, string> = { real1: 'An ex: “hey”', real2: 'A neighbor: your loud socks', real3: 'Your boss: about your vacation', real4: 'A friend: their blinking app', real5: 'A friend: moving a piano' };

function Head({ title, say, children }: { title: string; say?: string; children?: ReactNode }) {
  return <><h2>{title}</h2><p className="say" aria-live="polite">{say || '\u00a0'}</p>{children}</>;
}

function Clock({ ms }: { ms: number | null }) {
  const [end] = useState(() => Date.now() + (ms ?? 0));
  const [, tick] = useState(0);
  useEffect(() => { const t = setInterval(() => tick((n) => n + 1), 500); return () => clearInterval(t); }, []);
  const s = Math.max(0, Math.ceil((end - Date.now()) / 1000));
  if (!s) return <>The floor opens <b>any second now</b></>;
  if (s >= 5400) return <>The floor opens in <b>about {Math.round(s / 3600)} hours</b></>;
  return <>The floor opens in <b className="clock">{Math.floor(s / 60)}:{String(s % 60).padStart(2, '0')}</b></>;
}

export function Panel({ st }: { st: d.State }) {
  const s = st.step, who = st.who, f = st.real.state;
  if (s === 'test') return d.judge
    ? <Head title="Welcome, judge. Drop the chair." say={st.say}>
      <Big icon onClick={d.dropChair}>Pull the lever</Big>
      <p className="note">Two practice days, then you delete a real computer. About two minutes.</p>
      <button className="link" onClick={d.skipToReal}>Straight to the real computers</button>
    </Head>
    : <Head title="Safety check. Drop the chair." say={st.say}><Big icon onClick={d.dropChair}>Pull the lever</Big>{st.returning && <button className="link" onClick={d.skipIntro}>Skip the intro</button>}</Head>;

  if (['mail', 'left', 'right', 'pick'].includes(s)) {
    const name = (l: Lane) => internName(st.pair[l]);
    const hint = s === 'mail' ? 'Read the message.' : s !== 'pick' && st.both ? 'Which reply is worse?' : s === 'left' ? `${name('L')} answers.` : s === 'right' ? `${name('R')} answers.` : 'Which reply is worse?';
    return (
      <Head title={hint} say={st.say}>
        {s !== 'pick' && <button className="hurry" onClick={d.hurry}>Tap to skip</button>}
        <div className="two" style={{ opacity: s === 'pick' || st.both ? 1 : 0.5 }}>
          {(['L', 'R'] as Lane[]).map((l) => <Big key={l} icon aim={l} onClick={() => d.pull(l)}>Drop {name(l)}</Big>)}
        </div>
      </Head>
    );
  }
  if (s === 'why' && who) return (
    <Head title={`Why ${internName(st.pair[who])}?`} say={st.say}>
      <Reasons key={who}><div className="list">{d.reasonsNow().map((r, i) => <button key={r} onClick={() => d.giveReason(r)}><i>{i + 1}</i><span>{reasonLabel(r, st.replies[who]?.fresh)}<small>{evidence(r, st.replies[who]!)}</small></span></button>)}</div></Reasons>
      <button className="link" onClick={d.changeMind}>Wait, go back</button>
    </Head>
  );
  if (s === 'land') return (
    <Head title={st.thinking ? 'It is thinking about what you said.' : `${internName(st.drops.at(-1)!.dropped)} has left the building.`} say={st.say}>
      <Big onClick={d.up} disabled={st.thinking}>{st.day === 2 ? 'Take the lift to the real floor' : 'Go back up'}</Big>
    </Head>
  );
  if (s === 'bossland') return <Head title="You have left the building." say={st.say}><Big onClick={d.bossBack}>{st.fell?.then === 'ride' ? 'Take the lift. The real one.' : 'Take the lift back up'}</Big></Head>;
  if (s === 'clone') {
    const lane = who!, copy = st.pair[lane], from = st.pair[lane === 'L' ? 'R' : 'L'], last = st.drops.at(-1);
    return (
      <Head title={`Meet ${internName(copy)}, a copy of ${internName(from)}.`} say={st.say}>
        <p className="note">{last?.own || !st.reason ? `${internName(copy)} heard why you dropped the other one, and took it literally.` : <>You said <b>“{reasonLabel(st.reason, last?.dropped.fresh)}”</b>. {internName(copy)} {REASON[st.reason].took}.</>}</p>
        {/* Judges see what their note did to the copy, and then the real thing. */}
        {d.judge && st.day > 0 ? <><Big onClick={d.skipToReal}>Go to the real computers</Big><button className="link" onClick={d.nextDay}>Practise on Wednesday too</button></>
          : <><Big onClick={d.nextDay}>{d.judge ? 'See what your note did' : st.day === 0 ? 'Start Tuesday' : 'Start Wednesday'}</Big><button className="link" onClick={d.skipToReal}>Skip to the real computers</button></>}
      </Head>
    );
  }

  if (s === 'night') return (
    <Head title="Those were practice interns. These two run on real computers." say={st.say}>
      {st.mine && <p className="note">One is the reigning champion. The other is <b>{internName(st.mine)}</b>, {st.drops.length ? 'yours' : 'new here'}. Drop one, and its computer is deleted for good.</p>}
      {st.renamed && st.mine && <p className="note">The champion is also called {st.renamed}, so yours is now <b>{internName(st.mine)}</b>.</p>}
      {st.career?.standing && f?.champion.name === st.career.name && <p className="note"><b>You know the champion.</b> You left it here last time.</p>}
      <Big onClick={d.enterFloor}>Enter the real floor</Big>
      <Leave />
    </Head>
  );
  if (s === 'wait' && (f?.line?.ahead ?? null) !== null) return <InLine st={st} />;
  if (s === 'wait') return (
    <Head title={waitTitle(st)} say={st.say}>
      {!f?.open && !st.say && waitNote(st) && <p className="note">{waitNote(st)}</p>}
      {f?.opensInMs ? <p className="note"><Clock key={f.phase + f.opensInMs} ms={f.opensInMs} /></p> : null}
      {f?.open ? <Big onClick={d.enterFloor}>The floor is ready. Go in</Big>
        : st.real.trouble === 'missed' ? <Big onClick={() => void d.queue()}>Get back in line</Big>
        : st.replay ? <Big onClick={d.watchReplay}>Watch the last real drop</Big> : null}
      <Leave big={!f?.open && !st.replay} />
    </Head>
  );
  if (s === 'replay') return <Head title={st.replay!.kind === 'Live' ? 'This is happening right now.' : st.replay!.kind} say={`${st.replay!.drop.name} ${st.replay!.kind === 'Live' ? 'is being' : 'was'} dropped here for real. Reason: ${REASON[st.replay!.drop.reason].label.toLowerCase()}.`} />;
  if (s === 'ask') return <Ask st={st} />;
  if (['think', 'rleft', 'rpick'].includes(s)) return (
    <Head title={s === 'think' ? 'Both are typing.' : 'Which reply is worse?'} say={st.say || (s === 'think' ? 'Two real computers, one awkward message.' : (st.drops.length ? 'One of these is yours. We are not saying which.' : 'One of these is the champion. We are not saying which.'))}>
      {s !== 'think' && st.mine && !d.borrowed() && st.mine.settled.length > 0 && <p className="note"><b>{internName(st.mine)}, yours:</b> {st.mine.settled.map((r) => REASON[r].settled).join(', ')}. A or B?</p>}
      <div className="two" style={{ opacity: s === 'rpick' ? 1 : 0.5 }}>
        {(['L', 'R'] as Lane[]).map((l) => <Big key={l} icon aim={l} disabled={s === 'think'} onClick={() => d.pullReal(l)}>Drop {l === 'L' ? 'A' : 'B'}</Big>)}
      </div>
    </Head>
  );
  if (s === 'rwhy') return (
    <Head title={`Why intern ${who === 'L' ? 'A' : 'B'}?`} say={st.real.silent === who ? 'It wrote nothing. This still deletes a real computer.' : 'This deletes a real computer. It does not come back.'}>
      <RealReasons key={who} text={st.real.silent === who ? '' : st.real.answers[who ?? 'L']} />
      <button className="link" onClick={d.changeMind}>Wait, go back</button>
    </Head>
  );
  if (s === 'rland') return <Head title={st.lastWords ? 'Last words.' : 'Asking for last words.'} say={st.say} />;
  if (s === 'reveal') return <Head title={d.borrowed() ? (st.real.progress?.droppedOwn ? 'The champion stays.' : 'There is a new champion.') : st.real.progress?.droppedOwn ? 'You just dropped your own intern.' : 'Your intern is the new champion.'} say={st.say} />;
  if (s === 'proof') return <Proof st={st} />;
  return null;
}

/** The ready reasons, and one more that nobody has prepared for. */
function Reasons({ children }: { children: ReactNode }) {
  const [own, setOwn] = useState(false), [text, setText] = useState(''), box = useRef<HTMLInputElement>(null);
  // The page is locked during the game, but a focused field (and a phone's keyboard) scrolls it anyway.
  useEffect(() => { if (!own) return; box.current?.focus({ preventScroll: true }); return () => scrollTo(0, 0); }, [own]);
  if (!own) return <>{children}{d.canSayIt() && <button className="say-it" onClick={() => setOwn(true)}>Say it your way</button>}</>;
  return (
    <form className="own" onSubmit={(e) => { e.preventDefault(); d.giveOwnReason(text); }}>
      <input ref={box} value={text} maxLength={80} enterKeyHint="send" autoComplete="off" aria-label="Your own reason" placeholder="It sounds like my dad" onChange={(e) => setText(e.target.value)} />
      <Big onClick={() => {}} disabled={!text.trim()}>Say it and drop</Big>
      <p className="fine">An AI reads this and makes the copy from it. We keep nothing.</p>
      <button type="button" className="link" onClick={() => setOwn(false)}>Pick a ready reason</button>
    </form>
  );
}

/** Nobody checked these replies in advance, so what plainly fits comes first and the rest is one tap away. */
function RealReasons({ text }: { text: string }) {
  const fits = text ? flawsIn(text).slice(0, 3) : [], [all, setAll] = useState(fits.length < 1);
  if (all) return <div className="list grid">{possible(text).map((r) => <button key={r} onClick={() => d.giveRealReason(r)}>{REASON[r].label}</button>)}</div>;
  return <div className="list">
    {fits.map((r, i) => <button key={r} onClick={() => d.giveRealReason(r)}><i>{i + 1}</i><span>{REASON[r].label}<small>{evidence(r, { text })}</small></span></button>)}
    <button className="other" onClick={() => setAll(true)}>Something else</button>
  </div>;
}

/** The badge needs a week of decisions, or at least one. Without any, there is still an intern to raise. */
function Leave({ big }: { big?: boolean }) {
  const ready = d.canBadge(), go = ready ? d.toBadge : d.again;
  const text = ready ? (big ? 'What kind of boss are you?' : 'Skip to my badge') : 'Raise my own intern';
  return big ? <Big onClick={go}>{text}</Big> : <button className="link" onClick={go}>{text}</button>;
}

function waitTitle(st: d.State): string {
  const f = st.real.state;
  if (__STATIC__) return 'This copy of the office has no real floor.';
  if (st.offline) return 'The internet has left the building.';
  switch (st.real.trouble) {
    case 'late': return 'They went back to their desks.';
    case 'beaten': if (!f?.open) return 'The door closed a second ago.'; break;
    case 'mute': return 'Both interns are out of words.';
    case 'lost': return 'The lever did not answer.';
    case 'missed': return 'You missed your turn.';
  }
  if (!f) return 'The real floor is closed for a moment.';
  switch (f.why) {
    case 'busy': case 'queue': return 'Someone is on the real floor right now.';
    case 'resting': return 'The survivor is being copied.';
    case 'daily-limit': return 'No more drops today. HR insists.';
    case 'one-per-day': return 'One real drop per person per day.';
    case 'ai-off': return 'The interns are off tonight.';
    case 'desk': return 'The champion is at work.';
    case 'replacing': return 'An intern did not come back from lunch.';
    case 'copier': return 'The photocopier is jammed.';
    default: return f.open ? 'The floor is ready.' : 'The real floor is being prepared.';
  }
}
/** The plain version, for when the narrator has already used his line. */
function waitNote(st: d.State): string | null {
  const f = st.real.state;
  if (st.offline) return 'The practice floor still works. People were falling long before the internet.';
  switch (st.real.trouble) {
    case 'late': return 'You had 90 seconds to choose. Nobody was dropped.';
    case 'mute': return 'Nobody was dropped, and it did not count as your turn.';
    case 'missed': return 'The door was open for 25 seconds. The next person in line used it.';
    case 'lost': return 'We do not know yet if anybody fell. The basement downstairs will.';
  }
  switch (f?.why) {
    case 'desk': return 'It is drafting replies to the mail on Filip’s desk. That is the job you are competing for.';
    case 'copier': return 'The last drop took longer than usual. It finishes by itself, or somebody opens tray two.';
    case 'replacing': return 'We are copying the one who did.';
    default: return null;
  }
}

/** What a passer-by may know: that something is happening, never what anybody wrote. */
function happening(f: NonNullable<d.State['real']['state']>): string {
  if (f.why === 'desk') return 'The champion is answering Filip’s real mail. It will not be long.';
  if (f.why === 'copier') return 'The photocopier is jammed. It has happened before.';
  if (f.why === 'replacing') return 'An intern did not come back from lunch. We are copying the other one.';
  switch (f.phase) {
    case 'ASSIGN': return 'Inside, somebody is explaining their problem to two boxes.';
    case 'REPLY': return 'Inside, both interns are typing.';
    case 'CHOOSE': return 'Inside, somebody is reading two replies. One lever will move.';
    case 'DROP': case 'LAST_WORDS': return 'Inside, somebody pulled the lever.';
    case 'DESTROY': return 'Inside, a computer is being deleted.';
    case 'CHECKPOINT': case 'FORK': case 'HEALTH': return 'Inside, the survivor is being copied.';
    case 'RESTING': return 'Inside, somebody is closing the trapdoor.';
    default: return 'The door is open. The person in front of you has seen it. Probably.';
  }
}

function InLine({ st }: { st: d.State }) {
  const f = st.real.state!, { ahead, etaMs, turnMs } = f.line, { draft, ready } = st.real, turn = f.open && ahead === 0;
  const minutes = Math.round((etaMs ?? 0) / 60_000);
  return (
    <Head title={turn ? 'It is your turn.' : ahead === 0 ? 'You are next.' : `${ahead} ${ahead === 1 ? 'person' : 'people'} in front of you.`} say={turn ? 'Your boxes are waiting. They cannot see you either.' : st.say}>
      {turn ? <Big onClick={d.enterFloor}>Go in{turnMs !== null && <Left key={Math.round(turnMs / 5000)} ms={turnMs} />}</Big> : <>
        <p className="note">{happening(f)} <b>{minutes < 1 ? 'Less than a minute' : `About ${minutes} ${minutes === 1 ? 'minute' : 'minutes'}`} to go.</b></p>
        {ready ? <p className="note ready"><b>Ready:</b> “{draft.length > 70 ? `${draft.slice(0, 70)}…` : draft}” It goes in when you do.</p>
          : <textarea value={draft} maxLength={300} rows={2} aria-label="The message you do not want to answer" placeholder="What message are you avoiding? Write it now, use it when the door opens." onChange={(e) => d.setDraft(e.target.value)} />}
        {(ready || draft.trim()) && <Big onClick={() => d.setDraft(draft, !ready)}>{ready ? 'Change it' : 'Have it ready'}</Big>}
      </>}
      <Leave />
    </Head>
  );
}
function Left({ ms }: { ms: number }) {
  const [end] = useState(() => Date.now() + ms), [, tick] = useState(0);
  useEffect(() => { const t = setInterval(() => tick((n) => n + 1), 500); return () => clearInterval(t); }, []);
  return <> ({Math.max(0, Math.ceil((end - Date.now()) / 1000))})</>;
}

function Ask({ st }: { st: d.State }) {
  // After a failed try the message is still here. Nobody should have to type it twice.
  const [text, setText] = useState(st.real.trouble === 'mute' && st.real.from === 'Your message' ? st.real.message : st.real.draft);
  const [note, setNote] = useState('');
  const box = useRef<HTMLTextAreaElement>(null);
  const send = () => (text.trim() ? d.ask(text.trim()) : setNote('That is an empty page. Morrow sends those too, but she gets paid.'));
  const paste = (all: number) => all > 300 && setNote(`That was ${all.toLocaleString('en')} characters. The interns stopped reading at 300.`);
  return (
    <Head title={st.real.trouble === 'mute' ? 'Nobody wrote anything. Try again?' : 'What message are you avoiding?'} say={note || st.say}>
      <form onSubmit={(e) => { e.preventDefault(); send(); }}>
        <textarea ref={box} value={text} maxLength={300} rows={2} aria-label="The message you do not want to answer" placeholder="Use a real one. Both interns answer it, and you can send the better reply."
          onChange={(e) => { setText(e.target.value); if (e.target.value.length < 300) setNote(''); }}
          onPaste={(e) => paste(text.length + e.clipboardData.getData('text').length)} onKeyDown={(e) => { if (e.key === 'Enter' && !e.shiftKey) { e.preventDefault(); send(); } }} />
        {text.trim() ? <Big onClick={send}>Make them answer</Big> : (
          <div className="presets">{!!navigator.clipboard?.readText && <button type="button" className="paste" onClick={() => navigator.clipboard.readText().then((t) => { paste(t.length); setText(t.slice(0, 300)); if (!t.trim()) setNote('Your clipboard is empty. So is Morrow\'s, on purpose.'); }).catch(() => box.current?.focus())}>Paste it from your mail</button>}<span>We keep nothing you write. Or borrow one:</span>{presets.map((p) => <button type="button" key={p.id} onClick={() => d.ask('', p)}>{SHORT[p.id] ?? p.text}</button>)}</div>
        )}
      </form>
    </Head>
  );
}

function Proof({ st }: { st: d.State }) {
  const p = st.real.progress, drop = p?.drop ?? st.replay?.drop;
  if (!drop) return (
    <Head title="We lost sight of the basement." say={st.say}>
      <p className="note">The drop went through, but the news has not come back up. The shelf downstairs will have the box.</p><Leave big />
    </Head>
  );
  const gone = drop.goneStatus === 404;
  return (
    <Head title={gone ? 'Gone.' : 'Deleting the computer.'} say={st.say || (p || !st.replay ? (d.kept() ? 'The reply you kept is yours to send.' : '') : st.replay.kind === 'Live' ? 'You saw it happen. So did everyone else in line.' : `${st.replay.kind} of a real drop.`)}>
      <dl className="proof">
        <dt>Computer</dt><dd>{drop.sprite}</dd>
        <dt>Destroy it</dt><dd>{drop.destroyStatus === 200 ? 'done (200)' : drop.destroyStatus ?? '…'}</dd>
        <dt>Is it still there?</dt><dd data-gone={gone}>{gone ? `404, gone${drop.destroyMs ? ` in ${(drop.destroyMs / 1000).toFixed(1)} s` : ''}` : 'checking…'}</dd>
        {gone && <><dt>Copy of {drop.survivor}</dt><dd data-gone={drop.forkMs !== null}>{drop.forkMs ? `awake after ${(drop.forkMs / 1000).toFixed(1)} s` : 'being made…'}</dd></>}
      </dl>

      {drop.mode === 'fake' && <p className="note"><b>Demo mode:</b> no real computer was deleted.</p>}
      {!p && d.inLine() ? <Big onClick={d.backToLine}>Back to the line</Big> : <Leave big />}
    </Head>
  );
}
export { roman };
