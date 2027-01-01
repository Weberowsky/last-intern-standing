import { toSend, type Lane } from '@lis/core';
import { useEffect, useLayoutEffect, useMemo, useRef, useState, useSyncExternalStore } from 'react';
import * as d from './game/director.ts';
import { layout } from './stage/geometry.ts';
import { mailOf, REAL, Stage } from './stage/Stage.tsx';
import { Panel } from './panel/Panel.tsx';
import { Badge } from './badge/Badge.tsx';
import { Rules } from './game/Rules.tsx';
import { drawBadge } from './badge/draw.ts';
import { Tour } from './tour/Tour.tsx';

const MOVING: d.Step[] = ['testfall', 'testland', 'wide', 'fall', 'ride', 'rfall', 'bossfall'];

export function App() {
  const st = useSyncExternalStore(d.subscribe, d.getState);
  const root = useRef<HTMLDivElement>(null), panel = useRef<HTMLDivElement>(null);
  const [size, setSize] = useState({ w: innerWidth, h: innerHeight });
  const [ph, setPh] = useState(190);
  const [copied, setCopied] = useState<Lane | null>(null);

  useEffect(() => { d.begin(); }, []);
  useLayoutEffect(() => {
    const ro = new ResizeObserver(() => { const r = root.current!.getBoundingClientRect(); setSize({ w: r.width, h: r.height }); });
    ro.observe(root.current!); return () => ro.disconnect();
  }, []);
  // The camera keeps the trapdoors just above the panel, however tall it is.
  const moving = MOVING.includes(st.step);
  useLayoutEffect(() => {
    if (moving || !panel.current) return;
    const el = panel.current, read = () => setPh(el.offsetHeight);
    read(); const ro = new ResizeObserver(read); ro.observe(el); return () => ro.disconnect();
  }, [moving, st.step === 'badge']);
  useEffect(() => { (window as unknown as { lis: unknown }).lis = { ...d, drawBadge, get state() { return d.getState(); } }; }, []);

  // On a phone the message shrinks once it has been read, and steps aside when a reason is due.
  const mailBox = useRef<HTMLDivElement>(null), [mailEnd, setMailEnd] = useState(0);
  const read = ['left', 'right', 'pick', 'rleft', 'rpick'].includes(st.step), aside = ['why', 'rwhy'].includes(st.step);
  useLayoutEffect(() => { const el = mailBox.current; setMailEnd(!el || aside ? 48 : !mail ? 50 : el.offsetTop + el.offsetHeight); });

  // The rest of the building is for before and after. In the middle of a game a thumb must not scroll the room away.
  const free = ['test', 'wait', 'badge'].includes(st.step);
  useEffect(() => {
    const html = document.documentElement, lock = () => html.classList.toggle('playing', !free && scrollY < 4);
    lock(); addEventListener('scroll', lock, { passive: true });
    return () => { removeEventListener('scroll', lock); html.classList.remove('playing'); };
  }, [free]);

  // Keyboard: arrows pull the levers, digits give the reason, and focus follows the panel instead of getting lost.
  const keyed = useRef(false);
  useEffect(() => {
    const down = (e: KeyboardEvent) => {
      keyed.current = true;
      if (e.ctrlKey || e.metaKey || e.altKey || (e.target as HTMLElement).tagName === 'TEXTAREA' || (e.target as HTMLElement).tagName === 'INPUT') return;
      const lanes = panel.current?.querySelectorAll<HTMLButtonElement>('.two button'), list = panel.current?.querySelectorAll<HTMLButtonElement>('.list button');
      if (e.key === 'ArrowLeft') lanes?.[0]?.click(); else if (e.key === 'ArrowRight') lanes?.[1]?.click();
      else if (/^[1-6]$/.test(e.key)) list?.[Number(e.key) - 1]?.click();
      else if (e.key === 'Escape') (panel.current?.querySelector('.list ~ .link') as HTMLButtonElement | null)?.click();
    };
    const point = () => { keyed.current = false; };
    addEventListener('keydown', down); addEventListener('pointerdown', point);
    return () => { removeEventListener('keydown', down); removeEventListener('pointerdown', point); };
  }, []);
  useEffect(() => { if (keyed.current && !moving && document.activeElement === document.body) panel.current?.querySelector<HTMLElement>('button:not(:disabled), textarea')?.focus({ preventScroll: true }); }, [st.step, moving]);

  const L = useMemo(() => layout({ ...size, panel: Math.min(ph, size.h * 0.5) }), [size, ph]);
  const s = st.step, mail = mailOf(st), start = s === 'test', dark = REAL.includes(s) || s === 'badge' || !['pick', 'wide', 'testfall', 'fall', 'bossfall'].includes(s);
  const deep = ['testfall', 'testland', 'fall', 'land', 'rfall', 'rland', 'reveal', 'bossfall', 'bossland'].includes(s);
  const night = REAL.includes(s) || s === 'badge';

  async function copy(l: Lane) { try { await navigator.clipboard.writeText(toSend(st.real.answers[l])); setCopied(l); setTimeout(() => setCopied(null), 1600); } catch { /* not allowed */ } }

  return (
    <>
      <div id="top" ref={root} className={`game ${L.desk ? 'desk' : 'phone'} ${L.compact ? 'compact' : ''} ${dark ? 'on-dark' : ''}`} style={{ ['--u' as string]: L.desk ? Math.max(0.85, Math.min(1.45, size.h / 800)) : 1 }}>
        <Stage st={st} L={L} mailEnd={mailEnd} onCopy={copy} copied={copied} />

        <header style={{ opacity: s === 'wide' ? 0 : 1 }}>
          <b className="logo" style={{ opacity: deep || (L.compact && mail) ? 0 : 1 }}>Last Intern Standing</b>
          <nav style={{ opacity: deep ? 0 : 1, visibility: deep || s === 'wide' ? 'hidden' : 'visible' }}>
            <button onClick={d.toggleMute}>{st.mute ? 'Sound off' : 'Sound on'}</button>
            {!night && s !== 'ride' && (L.desk || !mail || s === 'clone') && <button onClick={() => d.skipToReal()}>{L.desk ? 'Skip to the real floor' : 'Real floor'}</button>}
          </nav>
        </header>
        {night && s !== 'badge' && (L.desk || ((!mail || aside) && !d.kept() && !['rland', 'reveal'].includes(s))) && <div className="tag">{s === 'replay' || (st.replay && !st.real.dropId && ['rfall', 'rland', 'proof'].includes(s)) ? st.replay?.kind : 'The real floor'}</div>}
        {!night && !start && !deep && s !== 'wide' && L.desk && <div className="tag">Practice floor</div>}

        {!L.desk && <div ref={mailBox} className={`mail ${read ? 'read' : ''}`} style={{ top: L.mailTop, opacity: mail && s !== 'clone' && !aside ? 1 : 0 }}><small>{mail?.from}</small><b className={(mail?.text.length ?? 0) > 62 || read ? 'small' : ''}>{mail?.text}</b></div>}

        <div className="title" aria-hidden={s !== 'wide'} style={{ top: L.titleTop ?? undefined, opacity: s === 'wide' ? 1 : 0, transition: s === 'wide' ? 'opacity .6s .7s' : 'opacity .25s' }}>
          <h1><span>Last Intern</span> <span>Standing</span></h1><p><span>Two AI interns.</span> <span>One trapdoor.</span></p>
        </div>
        {(s === 'wide' || s === 'testland') && <button className="skip" onClick={d.skipIntro}>Skip intro</button>}

        {s !== 'badge' && <div ref={panel} className="panel" data-hidden={moving} inert={moving} style={{ left: L.panelX, width: L.panelW }}><Panel st={st} /></div>}
        <Rules st={st} />
        <div className="caption" style={{ opacity: moving && st.say ? 1 : 0 }}>{st.say}</div>
        {s === 'badge' && st.mine && <Badge st={st} />}
        <div className="rotate">Turn your phone upright. The interns fall downwards.</div>
      </div>
      <Tour drop={st.real.progress?.gone ? `${st.real.progress.id} ${st.real.progress.phase}` : ''} />
    </>
  );
}
