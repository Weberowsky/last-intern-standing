import { REASON, REASONS, type Building } from '@lis/core';
import { useEffect, useRef, useState, type ReactNode } from 'react';
import * as floor from '../game/floor.ts';
import { DEEP, SHELF } from '../stage/Building.tsx';
import { ART, B } from '../stage/geometry.ts';

const base = import.meta.env.BASE_URL;

const pct = (r: { x: number; y: number; w: number; h: number }, y: number, h: number) => ({ left: `${(r.x / B.w) * 100}%`, top: `${((r.y - y) / h) * 100}%`, width: `${(r.w / B.w) * 100}%` });

/** Fly's own words for a Sprite, in ours. */
const status = (s: string) => (/^(warm|cold|stopped|suspended|warm_stopped)$/.test(s) ? 'asleep' : /^(running|started)$/.test(s) ? 'awake' : s);

/** The same floor as in the game. Point at somebody and they look up. */
function DeepSlice({ n, y, h, names }: { n: number; y: number; h: number; names: string[] }) {
  const f = DEEP.floors[n], file = (x: string) => `${base}art/deep/${x}`;
  return <>
    <img loading="lazy" alt="" src={file(f.file)} style={{ top: 0 }} />
    {n === 5 && (['mattress-L', 'mattress-R', 'box'] as const).map((k) => <img key={k} loading="lazy" alt="" src={file(DEEP.basement[k].file)} style={pct(DEEP.basement[k], y, h)} />)}
    {n === 5 && DEEP.basement.labels.map((l, i) => <span key={i} className="box-label" style={{ ...pct(l, y, h), height: `${(l.h / h) * 100}%` }}>{names[i] ?? SHELF[i]}</span>)}
    {DEEP.people.filter((p) => p.floor === f.id).map((p) => <span key={p.id} className="worker" style={pct(p, y, h)}><img loading="lazy" alt="" src={file(p.file)} /><img loading="lazy" alt="" className="look" src={file(p.look)} /></span>)}
  </>;
}

/** The rest of the page is the rest of the building. Scrolling down is falling, only slower. */
function Floor({ n, id, children, side = 'right', names = [] }: { n: number; id: string; children: ReactNode; side?: 'left' | 'right'; names?: string[] }) {
  const y = B.floors[n], h = B.floors[n + 1] - y;
  return (
    <section className={`floor ${side}`} id={id}>
      <div className="slice" style={{ aspectRatio: `${B.w} / ${h}` }}>
        {ART === 'deep' ? <DeepSlice n={n} y={y} h={h} names={names} /> : <img loading="lazy" alt="" src={`${base}art/flat/building.webp`} style={{ top: `${(-y / h) * 100}%` }} />}
      </div>
      <div className="plaque">{children}</div>
    </section>
  );
}

/** `drop` changes while a drop upstairs is being finished. */
export function Tour({ drop }: { drop: string }) {
  const [b, setB] = useState<Building | null>(null), [n] = useState(() => Math.floor(Math.random() * 12));
  const ref = useRef<HTMLElement>(null);
  useEffect(() => {
    // Asked again on every visit down here: a drop upstairs changes these numbers. The margin is there because the
    // first floor touches the bottom of the screen all the time, and touching is not visiting.
    let last = 0;
    const io = new IntersectionObserver((e) => {
      if (!e.some((x) => x.isIntersecting) || Date.now() - last < 1500) return;
      last = Date.now(); void floor.building().then((x) => x && setB(x));
    }, { rootMargin: '0px 0px -12% 0px' });
    io.observe(ref.current!); return () => io.disconnect();
  }, []);
  useEffect(() => { void floor.building().then((x) => x && setB(x)); }, [drop]);
  const sample = b?.samples?.length ? b.samples[n % b.samples.length] : null;
  const max = Math.max(1, ...Object.values(b?.accounting.byReason ?? {}));
  return (
    <main id="tour" ref={ref} className="tour">
      <Floor n={1} id="accounting">
        <h3><i>4</i>Accounting</h3>
        {b ? <>
          <p><b>{b.accounting.drops}</b> {b.accounting.drops === 1 ? 'intern' : 'interns'} dropped on the real floor.</p>
          <ul className="bars">{REASONS.map((r) => <li key={r}><span>{REASON[r].label}</span><em style={{ width: `${((b.accounting.byReason[r] ?? 0) / max) * 100}%` }} /><b>{b.accounting.byReason[r] ?? 0}</b></li>)}</ul>
        </> : <p>The numbers are kept on the live site. This copy only has the furniture.</p>}
      </Floor>
      <Floor n={2} id="how" side="left">
        <h3><i>3</i>This could have been an email</h3>
        <p>You read one awkward message and two replies. You drop the worse intern and say why. The survivor is copied, and the copy takes your note far too literally. After three practice days your intern meets the champion on the real floor, where each of them is an agent on its own Fly.io Sprite. The loser’s Sprite is destroyed, and the winner gets copied. You leave with the reply you kept and a description of how you want to sound.</p>
      </Floor>
      <Floor n={3} id="servers">
        <h3><i>2</i>Server room</h3>
        {b ? <ul className="servers">{b.servers.map((s) => <li key={s.name}><b>{s.name}</b><span>{s.role}</span><em>{status(s.status)}</em></li>)}</ul> : <p>Three Sprites: one boss, two interns. Do not pet the servers.</p>}
        {b?.diary && b.diary.lines.length > 0 && <><p className="diary-head"><b>The champion’s diary,</b> straight from its disk:</p><q className="diary">{b.diary.lines.at(-1)!.replace(/ \(drop \d+\)$/, '')}</q><p><a href="/diary">Read all of it</a></p></>}
      </Floor>
      <Floor n={4} id="kitchen" side="left">
        <h3><i>1</i>Kitchen</h3>
        {b?.shift ? <><p>The champion has a day job. At 8:00 it drafts replies to the mail on Filip's desk. Filip built this office.</p><p className="shift">{b.shift.line}</p></>
          : <p>The champion has a day job. At 8:00 it drafts replies to the mail on Filip's desk. Filip built this office. Someone also microwaves fish.</p>}
        {sample && <><p className="diary-head">An example message, from {sample.from}:</p><q className="diary">{sample.text}</q><p className="diary-head"><b>What {sample.by} really wrote back:</b></p><q className="diary">{sample.draft}</q></>}
      </Floor>
      <Floor n={5} names={(b?.basement ?? []).slice(0, 8).map((x) => x.name)} id="basement">
        <h3><i>B</i>Former interns</h3>
        {b?.basement.length ? <ul className="shelf">{b.basement.slice(0, 12).map((x) => <li key={x.id}><b>{x.name}</b><span>{REASON[x.reason].label}</span><q>{x.lastWords}</q><code>{x.sprite}</code>{x.mode === 'fake' && <small>demo</small>}</li>)}</ul>
          : <p>The shelf is empty. Everyone is still employed.</p>}
      </Floor>
      <footer>
        <p><b>What is real:</b> the three practice days use replies written in advance, unless you say it your way: then an AI writes the copy. The real floor runs live on Fly.io Sprites, and a dropped intern’s Sprite is deleted.</p>
        <section id="judges">
          <h3>For the judges</h3>
          <ul>
            <li><b>Three Sprites.</b> <code>boss</code> serves this page and holds the trapdoor. Each intern is an agent on a Sprite of its own, with a diary on its disk.</li>
            <li><b>Two connectors.</b> OpenRouter writes the replies and the last words, Deepgram says them. No key is ever on a Sprite.</li>
            <li><b>One real drop.</b> Last words, destroy, then asking until the answer is 404. The survivor is checkpointed and forked, so two are standing again a few seconds later.</li>
            <li><b>Turn boss off in the middle of a drop</b> and it finishes the job when it wakes up.</li>
            <li><b>The day job.</b> An alarm on <code>boss</code> wakes the champion at 8:00 to draft replies. The messages shown in the kitchen are examples we wrote. The drafts are its own.</li>
            <li><b>Scripted:</b> the replies on the three practice days, and the sentences in the diary. The intern adds one after each drop it survives.</li>
          </ul>
        </section>
        <a href="#top">Take the lift back up</a>
      </footer>
    </main>
  );
}
