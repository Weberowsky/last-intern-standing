import { FIRST_TIME } from '../../../content/src/index.ts';
import { CHARS, charOf, internName, REASON, toSend, type Lane } from '@lis/core';
import { memo, useLayoutEffect, useRef, type CSSProperties, type ReactNode } from 'react';
import { GmailLogo } from '../panel/GmailLogo.tsx';
import { openGmail } from '../panel/send.ts';
import { calm, hurry, FALL, kept, poke, type State, type Step } from '../game/director.ts';
import { ART, B, CITY, G, type Layout, type Shot } from './geometry.ts';
import { artOf, markOf, Person, Svg } from './Figure.tsx';
import { Basement, Floors, hole, People, Shadow, Town, Trapdoor } from './Building.tsx';

const base = import.meta.env.BASE_URL;
const is = (s: Step, ...a: Step[]) => a.includes(s);
export const REAL: Step[] = ['night', 'wait', 'replay', 'ask', 'think', 'rleft', 'rpick', 'rwhy', 'rfall', 'rland', 'reveal', 'proof'];
const LANES: Lane[] = ['L', 'R'];

export function shotOf(s: Step): Shot {
  if (s === 'wide') return 'wide';
  return is(s, 'testfall', 'testland', 'fall', 'land', 'rfall', 'rland', 'reveal', 'bossfall', 'bossland') ? 'deep' : 'room';
}

/** What is lit right now. 'all' = the lights are on everywhere. */
function lightOf(st: State): 'all' | 'L' | 'R' | 'both' | 'none' | 'deepL' | 'deepR' {
  const { step: s, who } = st;
  if (is(s, 'testfall', 'wide', 'fall', 'rfall', 'pick', 'bossfall')) return 'all';
  if (s === 'test') return 'L';
  if (is(s, 'testland', 'bossland')) return 'deepL';
  if (is(s, 'left', 'rleft')) return 'L';
  if (s === 'right') return 'R';
  if (is(s, 'why', 'clone', 'rwhy', 'replay')) return who ?? 'L';
  if (is(s, 'land', 'rland', 'reveal')) return who === 'R' ? 'deepR' : 'deepL';
  if (is(s, 'rpick', 'think', 'ask')) return 'both';
  if (s === 'proof' && st.real.progress) return who === 'L' ? 'R' : 'L';
  return 'none';
}

const cone = (x: number, top: number, bottom: number, a: number, b: number) => `M${x - a} ${top} L${x - b} ${bottom} Q${x} ${bottom + 16} ${x + b} ${bottom} L${x + a} ${top} Z`;
const ROOM = `M0 ${ART === 'deep' ? 186 : 176} H${B.w} V1300 H0 Z`, DEEP = `M0 1500 H${B.w} V2406 H0 Z`;
const top = 218, floor = G.feet + 6, mat = G.feet + G.fall + 8;
const D3 = ART === 'deep';
const PLANES = D3 ? {
  none: ROOM, L: ROOM + hole('L'), R: ROOM + hole('R'), both: ROOM + hole('both'), deepL: DEEP + hole('deepL'), deepR: DEEP + hole('deepR'),
} : {
  none: ROOM,
  L: ROOM + cone(G.lane.L, top, floor, 24, 86), R: ROOM + cone(G.lane.R, top, floor, 24, 86),
  both: ROOM + cone(G.lane.L, top, floor, 24, 86) + cone(G.lane.R, top, floor, 24, 86),
  deepL: DEEP + cone(G.lane.L, 1836, mat, 34, 96), deepR: DEEP + cone(G.lane.R, 1836, mat, 34, 96),
};

const Plane = memo(function Plane({ id, on }: { id: keyof typeof PLANES; on: boolean }) {
  const deep = id.startsWith('deep'), y = deep ? 1500 : 176, h = deep ? 906 : 1124;
  return (
    <svg className="plane" aria-hidden="true" viewBox={`0 ${y} ${B.w} ${h}`} style={{ top: y, height: h, opacity: on ? (deep ? 0.6 : 0.8) : 0 }}>
      <path d={PLANES[id]} fillRule="evenodd" fill="#14212e" />
    </svg>
  );
});

function Lids({ lane, open, lit }: { lane: Lane; open: boolean; lit: boolean }) {
  const x = G.lane[lane];
  const flap = (side: -1 | 1): CSSProperties => ({
    left: side < 0 ? x - 44 : x - 2, top: 632, transformOrigin: side < 0 ? '2px 9px' : '44px 9px', transform: open ? `rotate(${side < 0 ? 88 : -88}deg)` : 'none',
  });
  const art = (
    <svg viewBox="0 0 48 18" width="48" height="18"><rect x="2" y="5" width="42" height="9" fill="#ff5a1f" stroke="#1b2a38" strokeWidth="2.2" />
      <path d="M8 13 l5 -7 h5 l-5 7 Z M21 13 l5 -7 h5 l-5 7 Z M34 13 l5 -7 h5 l-5 7 Z" fill="#1b2a38" /></svg>
  );
  return (
    <div className="lids" data-open={open} style={{ opacity: lit ? 1 : 0.3 }}>
      <div className="flap" style={flap(-1)}>{art}</div><div className="flap" style={flap(1)}>{art}</div>
    </div>
  );
}

const at = (lane: Lane, dy = 0): CSSProperties => ({ left: G.lane[lane], top: G.feet + dy });
const ease = 'cubic-bezier(.45,.02,.8,.86)';
const fallT = (ms: number) => (calm() ? 'none' : `transform ${ms}ms ${ease} ${FALL.delay}ms`);

function Bubble({ lane, children, y, tone = 'white', wide, dim, show, action, max }: { lane: Lane; children: ReactNode; y: number; tone?: 'white' | 'yellow'; wide?: boolean; dim?: boolean; show: boolean; action?: ReactNode; max?: number }) {
  const w = wide ? 214 : lane === 'L' ? 182 : 170;
  const x = lane === 'L' ? 14 : B.w - 14 - w;
  const len = typeof children === 'string' ? children.length : 0, size = wide ? 16.5 : len > 125 ? 13.2 : 14.5, box = useRef<HTMLDivElement>(null);
  // `max`: the room between the intern's head and the message. Words get smaller before they get covered.
  useLayoutEffect(() => {
    const el = box.current!; let f = size; el.style.fontSize = `${f}px`;
    while (max && f > 10.5 && el.offsetHeight > max) { f -= 0.4; el.style.fontSize = `${f}px`; }
  });
  return (
    <div ref={box} className={`bubble ${tone}${dim ? ' dim' : ''}`} style={{ left: x, width: w, bottom: B.h - y, opacity: show ? 1 : 0, visibility: show ? 'visible' : 'hidden' }}>
      {children}{action}
      <svg aria-hidden="true" viewBox="0 0 26 18" width="26" height="18" style={{ left: G.lane[lane] - x - 15 }}><path d="M1 0 L9 16 L23 0" className="tail" /></svg>
    </div>
  );
}

/** What an intern does about the lever: looks at whoever is talking, looks down when it is theirs, and steps away when it is not. */
function notice(st: State, l: Lane): { look?: 'left' | 'right' | 'down'; step: number; quick?: boolean } {
  const { step: s } = st, other = l === 'L' ? 'right' as const : 'left' as const;
  const lever = is(s, 'pick', 'rpick', 'rleft') ? st.aim : is(s, 'why', 'rwhy') ? st.who : null;
  if (lever) return lever === l ? { look: 'down', step: 0, quick: true } : { look: other, step: l === 'L' ? -9 : 9, quick: true };
  const talking = is(s, 'left', 'rleft') ? 'L' : s === 'right' ? 'R' : null;
  return { look: talking && talking !== l ? other : undefined, step: 0, quick: is(s, 'pick') };
}

const DAYNAMES = ['MON', 'TUE', 'WED', 'THU', 'FRI'];

export function Stage({ st, L, mailEnd, onCopy, copied }: { st: State; L: Layout; mailEnd: number; onCopy: (lane: Lane) => void; copied: Lane | null }) {
  const { step: s, who } = st, shot = shotOf(s), light = lightOf(st), real = REAL.includes(s) || s === 'badge';
  const chairDown = is(s, 'testfall', 'testland'), intro = s === 'test' || chairDown || s === 'wide';
  const falling = is(s, 'fall', 'land', 'rfall', 'rland', 'reveal'), down = falling ? who : null;
  const boss = is(s, 'bossfall', 'bossland');
  const deepNow = shot === 'deep', after = s === 'clone';
  const camT = calm() ? 'none'
    : is(s, 'testfall', 'testland') ? fallT(FALL.chair) : falling || boss ? fallT(FALL.intern)
    : `transform ${s === 'wide' ? '1.5s cubic-bezier(.55,0,.1,1)' : '1.35s cubic-bezier(.6,0,.15,1)'}`;
  const darkCity = light === 'all' ? (real ? 0.62 : 0) : real ? 0.86 : deepNow ? 0.55 : 0.78;
  const headY = G.feet - 200 * G.scale, deepHead = headY + G.fall;
  const room = (L.roomY + (headY - 12) * L.k - mailEnd - 6) / L.k, tight = (t: string) => (L.desk ? t : t.replace(/\n{2,}/g, '\n').replace(/(regards|Best|Warmly),\n/, '$1, '));
  const showReplies = is(s, 'left', 'right', 'pick', 'why');
  const shake = is(s, 'testland', 'land', 'rland', 'bossland') && !calm();
  const lastDrop = st.drops.at(-1);
  const revealed = is(s, 'reveal', 'proof');
  const drop = st.real.progress?.drop;

  return (
    <div className="stage" data-step={s} onClick={(e) => { if (!(e.target as HTMLElement).closest('.actor, button')) hurry(); }}>
      <div className={shake ? 'shake' : s === 'bossfall' && !calm() ? 'tumble' : ''} style={{ position: 'absolute', inset: 0 }}>
        <div className="layer" style={{ width: CITY.w, height: CITY.h, transform: L.city[shot], transition: camT }}>
          {D3 ? <Town /> : <img src={`${base}art/flat/city.webp`} alt="" width={CITY.w} height={CITY.h} />}
        </div>
        <div className="dark" style={{ opacity: darkCity }} />

        {L.desk && (
          <div className="layer boards" style={{ width: CITY.w, height: 10, transform: L.city[shot], transition: camT }}>
            <MailBoard st={st} />
            <ChampionBoard st={st} on={is(s, 'clone', 'land', 'ride', 'night', 'wait') || (st.drops.length > 0 && is(s, 'pick'))} hide={s === 'wide'} />
          </div>
        )}

        <div className="layer building" style={{ ['--ps' as string]: G.scale, width: B.w, height: B.h, transform: L.cam[shot], transition: camT }}>
          {D3 ? <>
            <Floors solid={!L.desk} />
            <People fall={chairDown ? FALL.chair : falling || boss ? FALL.intern : null} delay={FALL.delay} />
            <Basement names={st.shelf} newest={is(s, 'land', 'clone') && lastDrop ? internName(lastDrop.dropped) : is(s, 'proof') && drop ? drop.name : null} hit={s === 'testland' ? 'L' : s === 'bossland' ? 'R' : is(s, 'land', 'rland') ? who : null} />
            {LANES.map((l) => <Trapdoor key={l} lane={l} open={(chairDown && l === 'L') || (falling && who === l)} />)}
            <Shadow who="chair" lane="L" show={s === 'test'} />
            {LANES.map((l) => CHARS.map((c) => <Shadow key={l + c} who={c} lane={l} show={!intro && !real && s !== 'ride' && !(falling && who === l) && !(after && who === l) && st.pair[l].char === c} />))}
          </> : <img src={`${base}art/flat/building.webp`} alt="" width={B.w} height={B.h} />}
          {(Object.keys(PLANES) as (keyof typeof PLANES)[]).map((id) => <Plane key={id} id={id} on={light === id} />)}
          {!D3 && LANES.map((l) => <Lids key={l} lane={l} open={(chairDown && l === 'L') || (falling && who === l)} lit={light === 'all' || light === 'both' || light === l || deepNow} />)}

          {/* basement */}
          {!D3 && <div className="caretaker" style={{ opacity: s === 'testland' ? 1 : 0 }}><Svg art="caretaker" /></div>}
          <div className="say-works" style={{ opacity: s === 'testland' ? 1 : 0 }}>Works.</div>
          {!D3 && lastDrop && is(s, 'land', 'clone') && <div className={`carton ${who}`}><span>{internName(lastDrop.dropped)}</span></div>}

          <div className="actor chair" style={{ ...at('L'), opacity: intro || (boss && !lastDrop) ? 1 : 0, transform: `translate3d(0, ${chairDown || boss || s === 'wide' ? G.fall : 0}px, 0) rotate(${chairDown || boss || s === 'wide' ? -14 : 0}deg)`, transition: chairDown ? fallT(FALL.chair) : 'none' }}><Svg art="chair" /></div>

          {/* practice floor: two people */}
          {!real && s !== 'ride' && LANES.map((l) => {
            const it = st.pair[l], arriving = after && who === l, dropped = down === l;
            const lit = light === 'all' || light === l || deepNow;
            if (arriving) return (
              <div key="new" className="shaft"><div className="actor arrive" style={{ left: G.lane[l] - 12, top: G.feet - 216 }}><Person art={artOf(it.char)} gen={it.gen} mark={markOf(it)} /></div></div>
            );
            const n = notice(st, l);
            return (
              <div key={l + internName(it)} className="actor" data-look={n.look} style={{
                ...at(l), opacity: intro ? 0 : 1,
                transform: `translate3d(${intro ? (l === 'L' ? -46 : 46) : n.step}px, ${dropped ? G.fall : 0}px, 0)`,
                transition: calm() ? 'none' : falling ? fallT(FALL.intern) : n.quick ? 'transform .3s cubic-bezier(.2,.8,.3,1)' : 'transform .6s cubic-bezier(.2,.8,.3,1) .6s, opacity .4s .6s',
              }}>
                <div key={st.poked?.lane === l ? st.poked.n : 0} onClick={() => poke(l)} className={(dropped && s === 'land') || (st.poked?.lane === l && !falling) ? 'bounce' : ''}><Person art={artOf(it.char, dropped)} gen={it.gen} mark={markOf(it)} lit={lit} /></div>
              </div>
            );
          })}
          {after && lastDrop && who && <div className="actor" style={at(who, G.fall)}><Person art={artOf(lastDrop.dropped.char)} gen={lastDrop.dropped.gen} mark={markOf(lastDrop.dropped)} /></div>}
          {falling && !real && who && st.pair[who].char === 'kip' && <Papers lane={who} />}

          {/* the boss came down: whoever was dropped last says hello, and the sign from the door lands on the other mattress */}
          {boss && lastDrop && <div className="actor" style={at('L', G.fall)}><Person art={artOf(lastDrop.dropped.char)} gen={lastDrop.dropped.gen} mark={markOf(lastDrop.dropped)} /></div>}
          {boss && <div className="door-sign" style={{ left: G.lane.R, top: G.feet - 30, ['--fall' as string]: `${G.fall + 8}px`, animationDuration: `${FALL.intern + FALL.delay}ms` }}>BOSS</div>}

          {/* the real floor: two boxes with legs */}
          {real && s !== 'badge' && LANES.filter((l) => s !== 'replay' || l === 'L').map((l) => {
            const dropped = down === l || (s === 'proof' && who === l);
            const survivor = s === 'proof' && l !== who && drop ? drop.survivor : null;
            const bare = revealed && drop && (l === who || !!survivor), char = survivor ? charOf(survivor) : drop?.char ?? 'kip';
            return (
              <div key={'real' + l} className="actor" data-look={notice(st, l).look} style={{
                ...at(l), transform: `translate3d(0, ${dropped ? G.fall : 0}px, 0)`, transition: falling ? fallT(FALL.intern) : 'none',
              }}>
                <div key={st.poked?.lane === l ? st.poked.n : 0} onClick={() => poke(l)} className={(dropped && s === 'rland') || (st.poked?.lane === l && !falling) ? 'bounce' : ''}>
                  {bare ? <Person art={artOf(char)} /> : <Person art="boxed" lit={light !== 'none'} />}
                  <div className={`carton-head ${bare ? 'off' : ''}`}><Person art="box" letter={l === 'L' ? 'A' : 'B'} /></div>
                </div>
              </div>
            );
          })}

          {/* before the speech: a long reply hangs over the days, never under them */}
          <div className="days" style={{ opacity: intro || (!L.desk && is(s, 'why', 'rwhy', 'ask', 'night')) || (!L.desk && L.roomY + 175 * L.k < mailEnd + 2) ? 0 : 1 }}>
            {DAYNAMES.map((d, i) => <div key={d} data-on={i === st.day} data-done={i < st.day}>{d}</div>)}
          </div>

          {/* speech */}
          {!real && LANES.map((l) => (
            <Bubble key={l} lane={l} y={headY - 12} max={room} show={showReplies && (l === 'L' || s !== 'left' || st.both)} dim={(s === 'right' && l === 'L') || (s === 'left' && l === 'R') || (s === 'why' && who !== l)}>
              {tight(st.replies[l]?.text ?? '')}
            </Bubble>
          ))}
          {real && LANES.map((l) => (
            <Bubble key={'r' + l} lane={l} y={headY - 8} max={room} show={s === 'think' || (is(s, 'rleft', 'rpick', 'rwhy') && (l === 'L' || s !== 'rleft'))} dim={s === 'rwhy' && who !== l}
              action={is(s, 'rpick', 'rwhy') && st.real.silent !== l ? <button className="copy" onClick={() => onCopy(l)}>{copied === l ? 'Copied' : 'Copy'}</button> : undefined}>
              {s === 'think' ? '. . .' : st.real.silent === l ? <i>(says nothing, looks at the ceiling)</i> : tight(st.real.answers[l])}
            </Bubble>
          ))}
          {real && (() => { const l = kept(); return l && (
            <Bubble lane={l} y={headY - 8} max={room} wide show action={<div className="acts">
              <button className="gmail" onClick={() => openGmail(toSend(st.real.answers[l]))}><GmailLogo />Open in Gmail</button>
              <button className="copy" onClick={() => onCopy(l)}>{copied === l ? 'Copied' : 'Copy'}</button>
            </div>}>{tight(toSend(st.real.answers[l]))}</Bubble>
          ); })()}
          <Bubble lane={who ?? 'L'} y={deepHead - 10} wide show={is(s, 'land', 'rland') && !!st.lastWords}>{st.lastWords}</Bubble>
          <Bubble lane="L" y={lastDrop ? deepHead - 10 : deepHead + 60} wide show={s === 'bossland'}>{FIRST_TIME[lastDrop?.dropped.char ?? 'chair']}</Bubble>
          <Bubble lane={who ?? 'L'} y={headY - 10} wide tone="yellow" show={after} key={'g' + st.gen}><span className="late">{st.greeting}</span></Bubble>
        </div>
      </div>
    </div>
  );
}

function Papers({ lane }: { lane: Lane }) {
  if (calm()) return null;
  return <>{[0, 1, 2, 3].map((i) => <i key={i} className="paper" style={{ left: G.lane[lane] - 34 + i * 19, top: G.feet - 120 - i * 14, animationDelay: `${180 + i * 90}ms`, ['--fall' as string]: `${G.fall + 96 + i * 12}px`, ['--spin' as string]: `${(i % 2 ? -1 : 1) * (220 + i * 90)}deg` }} />)}</>;
}

export function mailOf(st: State): { from: string; text: string } | null {
  if (is(st.step, 'mail', 'left', 'right', 'pick', 'why', 'clone')) return st.emails[Math.min(st.day, 2)];
  if (is(st.step, 'think', 'rleft', 'rpick', 'rwhy')) return { from: st.real.from, text: st.real.message };
  return null;
}

function MailBoard({ st }: { st: State }) {
  const m = mailOf(st);
  return (
    <div className="mail-board" style={{ opacity: m ? (st.step === 'clone' ? 0.35 : 1) : 0 }}>
      <svg viewBox="0 0 330 260" width="330" height="260" aria-hidden="true"><path d="M142 60 V250 M296 60 V250 M142 160 L296 208 M296 160 L142 208" stroke="#1b2a38" strokeWidth="5" fill="none" /></svg>
      <div><small>{m?.from}</small><b style={{ fontSize: (m?.text.length ?? 0) > 120 ? 18 : (m?.text.length ?? 0) > 60 ? 23 : 27 }}>{m?.text}</b></div>
    </div>
  );
}

function ChampionBoard({ st, on, hide }: { st: State; on: boolean; hide: boolean }) {
  const c = st.real.state?.champion ?? { name: 'The champion', char: 'morrow' as const, dropsSurvived: null };
  return (
    <div className="champ" style={{ opacity: hide ? 0 : on ? 1 : 0.35 }}>
      <svg viewBox="0 0 250 120" width="250" height="120" aria-hidden="true"><path d="M60 0 V120 M190 0 V120" stroke="#1b2a38" strokeWidth="5" /></svg>
      <div><span className="portrait"><Svg art={artOf(c.char)} /></span>
        <p>Waiting on the real floor<b>{c.name}</b>{c.dropsSurvived === null ? 'Undefeated so far' : c.dropsSurvived === 0 ? 'First day as champion' : c.dropsSurvived === 1 ? '1 drop survived' : `${c.dropsSurvived} drops survived`}</p></div>
    </div>
  );
}
export { REASON };
