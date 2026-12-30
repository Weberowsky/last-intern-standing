import { internName, REASON, REASONS, roman, type Lane } from '@lis/core';
import { useEffect, useRef, useState, type ReactNode } from 'react';
import * as d from '../game/director.ts';
import { emails } from '../game/content.ts';
import lever from '../art/lever.svg?raw';

const Lever = () => <span className="lever" aria-hidden="true" dangerouslySetInnerHTML={{ __html: lever }} />;
const Big = ({ onClick, children, icon, disabled }: { onClick: () => void; children: ReactNode; icon?: boolean; disabled?: boolean }) =>
  <button className="big" onClick={onClick} disabled={disabled}>{icon && <Lever />}{children}</button>;

const presets = emails.filter((e) => e.when === 'real');
const SHORT: Record<string, string> = { real1: 'hey', real2: 'We can hear your socks', real3: 'It’s about your vacation', real4: 'It reminds you to blink', real5: 'It’s mostly the piano' };

function Head({ title, say, children }: { title: string; say?: string; children?: ReactNode }) {
  return <><h2>{title}</h2><p className="say" aria-live="polite">{say || '\u00a0'}</p>{children}</>;
}

function Clock({ ms }: { ms: number | null }) {
  const [end] = useState(() => Date.now() + (ms ?? 0));
  const [, tick] = useState(0);
  useEffect(() => { const t = setInterval(() => tick((n) => n + 1), 500); return () => clearInterval(t); }, []);
  const s = Math.max(0, Math.ceil((end - Date.now()) / 1000));
  return <b className="clock">{Math.floor(s / 60)}:{String(s % 60).padStart(2, '0')}</b>;
}

export function Panel({ st }: { st: d.State }) {
  const s = st.step, who = st.who, f = st.real.state;
  if (s === 'test') return <Head title="Safety check. Drop the chair." say={st.say}><Big icon onClick={d.dropChair}>Pull the lever</Big></Head>;

  if (['mail', 'left', 'right', 'pick'].includes(s)) {
    const name = (l: Lane) => internName(st.pair[l]);
    const hint = s === 'mail' ? 'Read the message.' : s === 'left' ? `${name('L')} answers.` : s === 'right' ? `${name('R')} answers.` : 'Which reply is worse?';
    return (
      <Head title={hint} say={st.say}>
        <div className="two" style={{ opacity: s === 'pick' ? 1 : 0.5 }}>
          {(['L', 'R'] as Lane[]).map((l) => <Big key={l} icon onClick={() => d.pull(l)}>Drop {name(l)}</Big>)}
        </div>
      </Head>
    );
  }
  if (s === 'why' && who) return (
    <Head title={`Why ${internName(st.pair[who])}?`} say={st.say}>
      <div className="list">{d.reasonsNow().map((r, i) => <button key={r} onClick={() => d.giveReason(r)}><i>{i + 1}</i>{REASON[r].label}</button>)}</div>
      <button className="link" onClick={d.changeMind}>Wait, go back</button>
    </Head>
  );
  if (s === 'land') return (
    <Head title={`${internName(st.drops.at(-1)!.dropped)} has left the building.`} say={st.say}>
      <Big onClick={d.up}>{st.day === 2 ? 'Take the lift to the real floor' : 'Go back up'}</Big>
    </Head>
  );
  if (s === 'clone') return <Head title="Meet the replacement." say={st.say}><Big onClick={d.nextDay}>{st.day === 0 ? 'Start Tuesday' : 'Start Wednesday'}</Big></Head>;

  if (s === 'night') return (
    <Head title="Those were practice interns. These two run on real computers." say={st.say}>
      {st.mine && <p className="note">One is the reigning champion. The other is <b>{internName(st.mine)}</b>, {st.drops.length ? 'yours' : 'new here'}. Drop one, and its computer is deleted for good.</p>}
      <Big onClick={d.enterFloor}>Enter the real floor</Big>
      <Leave />
    </Head>
  );
  if (s === 'wait') return (
    <Head title={waitTitle(st)} say={st.say}>
      {f?.opensInMs ? <p className="note">The floor opens in <Clock key={f.phase + f.opensInMs} ms={f.opensInMs} /></p> : null}
      {f?.open ? <Big onClick={d.enterFloor}>The floor is ready. Go in</Big>
        : st.replay ? <Big onClick={d.watchReplay}>Watch the last real drop</Big> : null}
      <Leave big={!f?.open && !st.replay} />
    </Head>
  );
  if (s === 'replay') return <Head title={st.replay!.kind} say={`${st.replay!.drop.name} was dropped here for real. Reason: ${REASON[st.replay!.drop.reason].label.toLowerCase()}.`} />;
  if (s === 'ask') return <Ask st={st} />;
  if (['think', 'rleft', 'rpick'].includes(s)) return (
    <Head title={s === 'think' ? 'Both are typing.' : 'Which reply is worse?'} say={st.say || (s === 'think' ? 'Two real computers, one awkward message.' : (st.drops.length ? 'One of these is yours. We are not saying which.' : 'One of these is the champion. We are not saying which.'))}>
      <div className="two" style={{ opacity: s === 'rpick' ? 1 : 0.5 }}>
        {(['L', 'R'] as Lane[]).map((l) => <Big key={l} icon disabled={s === 'think'} onClick={() => d.pullReal(l)}>Drop {l === 'L' ? 'A' : 'B'}</Big>)}
      </div>
    </Head>
  );
  if (s === 'rwhy') return (
    <Head title={`Why intern ${who === 'L' ? 'A' : 'B'}?`} say="This deletes a real computer. It does not come back.">
      <div className="list grid">{REASONS.map((r) => <button key={r} onClick={() => d.giveRealReason(r)}>{REASON[r].label}</button>)}</div>
      <button className="link" onClick={d.changeMind}>Wait, go back</button>
    </Head>
  );
  if (s === 'rland') return <Head title={st.lastWords ? 'Last words.' : 'Asking for last words.'} say={st.say} />;
  if (s === 'reveal') return <Head title={d.borrowed() ? (st.real.progress?.droppedOwn ? 'The champion stays.' : 'There is a new champion.') : st.real.progress?.droppedOwn ? 'You just dropped your own intern.' : 'Your intern is the new champion.'} say={st.say} />;
  if (s === 'proof') return <Proof st={st} />;
  return null;
}

/** The badge needs a week of decisions, or at least one. Without any, there is still an intern to raise. */
function Leave({ big }: { big?: boolean }) {
  const ready = d.canBadge(), go = ready ? d.toBadge : d.again;
  const text = ready ? (big ? 'What kind of boss are you?' : 'Skip to my badge') : 'Raise my own intern';
  return big ? <Big onClick={go}>{text}</Big> : <button className="link" onClick={go}>{text}</button>;
}

function waitTitle(st: d.State): string {
  const f = st.real.state;
  if (!f) return __STATIC__ ? 'This copy of the office has no real floor.' : 'The real floor is closed for a moment.';
  if (st.real.failed) return 'The real floor needs a moment.';
  switch (f.why) {
    case 'busy': return 'Someone is on the real floor right now.';
    case 'resting': return 'The survivor is being copied.';
    case 'daily-limit': return 'No more drops today. HR insists.';
    case 'one-per-day': return 'One real drop per person per day.';
    case 'ai-off': return 'The interns are off tonight.';
    default: return f.open ? 'The floor is ready.' : 'The real floor is being prepared.';
  }
}

function Ask({ st }: { st: d.State }) {
  const [text, setText] = useState('');
  const box = useRef<HTMLTextAreaElement>(null);
  const send = () => text.trim() && d.ask(text.trim());
  return (
    <Head title="What message are you avoiding?" say={st.say}>
      <form onSubmit={(e) => { e.preventDefault(); send(); }}>
        <textarea ref={box} value={text} maxLength={300} rows={2} aria-label="The message you do not want to answer" placeholder="Paste it here. Both interns will answer it, and you can keep the better reply."
          onChange={(e) => setText(e.target.value)} onKeyDown={(e) => { if (e.key === 'Enter' && !e.shiftKey) { e.preventDefault(); send(); } }} />
        {text.trim() ? <Big onClick={send}>Make them answer</Big> : (
          <div className="presets"><span>Or borrow one:</span>{presets.map((p) => <button type="button" key={p.id} onClick={() => d.ask('', p)}>{SHORT[p.id] ?? p.text}</button>)}</div>
        )}
      </form>
    </Head>
  );
}

function Proof({ st }: { st: d.State }) {
  const p = st.real.progress, drop = p?.drop ?? st.replay?.drop;
  if (!drop) return null;
  const gone = drop.goneStatus === 404;
  return (
    <Head title={gone ? 'Gone.' : 'Deleting the computer.'} say={st.say || (p ? '' : st.replay ? `${st.replay.kind} of a real drop.` : '')}>
      <dl className="proof">
        <dt>Computer</dt><dd>{drop.sprite}</dd>
        <dt>DELETE</dt><dd>{drop.destroyStatus ?? '…'}</dd>
        <dt>Is it still there?</dt><dd data-gone={gone}>{gone ? `404, gone${drop.destroyMs ? ` in ${(drop.destroyMs / 1000).toFixed(1)} s` : ''}` : 'checking…'}</dd>
      </dl>
      {drop.mode === 'fake' && <p className="note"><b>Demo mode:</b> no real computer was deleted.</p>}
      <Leave big />
    </Head>
  );
}
export { roman };
