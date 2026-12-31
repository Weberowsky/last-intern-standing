import type { Char, Lane } from '@lis/core';
import { memo, type CSSProperties } from 'react';
import m from '../../public/art/deep/manifest.json';
import { calm } from '../game/director.ts';
import { G } from './geometry.ts';

// The drawn-with-depth building: one image per floor, and everything that moves as its own small image.

const url = (f: string) => `${import.meta.env.BASE_URL}art/deep/${f}`;
const box = (r: { x: number; y: number; w: number; h: number }): CSSProperties => ({ left: r.x, top: r.y, width: r.w, height: r.h });
export const DEEP = m;
/** Top of the roof outline. Above it there is only the town's sky. */
export const ROOF = 186;
export const hole = (id: 'L' | 'R' | 'both' | 'deepL' | 'deepR') => m.light.masks[id].path.split('Z').slice(1).join('Z');

export const Floors = memo(function Floors({ solid }: { solid: boolean }) {
  return <>{m.floors.map((f) => <img key={f.id} src={url(solid && f.solid ? f.solid : f.file)} alt="" style={{ ...box(f), clipPath: f.id === '5' ? `inset(${ROOF}px 0 0 0)` : undefined }} />)}</>;
});

export const Town = memo(function Town() {
  return <>{m.town.layers.map((l) => <img key={l.file} src={url(l.file)} alt="" style={box(l)} />)}</>;
});

/** When does somebody who falls for `ms` with the shared easing pass this height? */
function passes(y: number, ms: number, delay: number): number {
  const goal = Math.min(1, Math.max(0, (y - G.feet + 60) / G.fall)), b = (t: number, p: number, q: number) => 3 * (1 - t) ** 2 * t * p + 3 * (1 - t) * t * t * q + t ** 3;
  let lo = 0, hi = 1; for (let i = 0; i < 24; i++) { const t = (lo + hi) / 2; if (b(t, 0.02, 0.86) < goal) lo = t; else hi = t; }
  return delay + ms * b(lo, 0.45, 0.8);
}

/** Office life. People look up when something goes past, and keep looking for a moment. */
export const People = memo(function People({ fall, delay }: { fall: number | null; delay: number }) {
  return <>{m.people.map((p) => (
    <span key={p.id} className="worker" style={box(p)}>
      <img src={url(p.file)} alt="" className={fall ? 'calm' : ''} style={fall ? { animationDelay: `${passes(p.y + p.h / 2, fall, delay) - 160}ms` } : undefined} />
      <img src={url(p.look)} alt="" className={fall ? 'look now' : 'look'} style={fall ? { animationDelay: `${passes(p.y + p.h / 2, fall, delay) - 160}ms` } : undefined} />
    </span>
  ))}</>;
});

export const Trapdoor = memo(function Trapdoor({ lane, open }: { lane: Lane; open: boolean }) {
  const t = m.trapdoor[lane];
  return (
    <span className="trapdoor" data-open={open} data-calm={calm()} style={box(t)}>
      <img src={url(t.closed)} alt="" className="closed" /><img src={url(t.half)} alt="" className="half" /><img src={url(t.open)} alt="" className="open" />
    </span>
  );
});

export const Shadow = memo(function Shadow({ who, lane, show }: { who: Char | 'chair'; lane: Lane; show: boolean }) {
  const s = (m.shadows[who === 'dot' ? 'morrow' : who] as Partial<Record<Lane, { file: string; x: number; y: number; w: number; h: number }>>)[lane];
  return s ? <img src={url(s.file)} alt="" className="shadow" style={{ ...box(s), opacity: show ? 1 : 0 }} /> : null;
});

export const SHELF = ['Kip', 'Morrow', 'Moe', 'Dot', 'Kip IV', 'Moe II', 'Kip VII', 'Dot III'];

export const Basement = memo(function Basement({ names, newest, hit }: { names: string[]; newest: string | null; hit: Lane | null }) {
  const real = [...names];
  return (
    <>
      {(['L', 'R'] as Lane[]).map((l) => <img key={l} src={url(m.basement[`mattress-${l}`].file)} alt="" className={hit === l ? 'mattress hit' : 'mattress'} style={box(m.basement[`mattress-${l}`])} />)}
      {m.basement.labels.map((l, i) => i === m.basement.newBoxLabel ? null : <span key={i} className="box-label" style={box(l)}>{real.length ? real.shift() : SHELF[i]}</span>)}
      {newest && <span className="new-box"><img src={url(m.basement.box.file)} alt="" style={box(m.basement.box)} /><span className="box-label" style={box(m.basement.labels[m.basement.newBoxLabel])}>{newest}</span></span>}
    </>
  );
});
