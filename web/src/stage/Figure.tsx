import type { Char, Intern, Reason } from '@lis/core';
import { memo } from 'react';
import kip from '../art/kip.svg?raw';
import kipPanic from '../art/kip-panic.svg?raw';
import morrow from '../art/morrow.svg?raw';
import dot from '../art/dot.svg?raw';
import boxed from '../art/boxed.svg?raw';
import box from '../art/box.svg?raw';
import chair from '../art/chair.svg?raw';
import caretaker from '../art/caretaker.svg?raw';
import { roman } from '@lis/core';

const ART = { kip, 'kip-panic': kipPanic, morrow, dot, boxed, box, chair, caretaker };
export type Art = keyof typeof ART;
export const svgOf = (a: Art) => ART[a];

/** Out of the light: the same drawing as one flat navy shape. */
const shade = (s: string) => s.replace(/(fill|stroke)="#[0-9a-fA-F]{3,6}"/g, '$1="#14212e"').replace(/<text.*?<\/text>/g, '');
const SHADE = Object.fromEntries(Object.entries(ART).map(([k, v]) => [k, shade(v)])) as Record<Art, string>;

/** A copy carries its correction: Morrow on her mug, Kip on his papers, Dot on her clipboard. */
const MUG: Record<Reason, string> = { sorry: 'SO?', yes: 'NO²', long: 'N', emailspeak: 'nah', cold: '♥♥♥', unexplained: 'NO¹' };
const PAPER: Record<Reason, string> = { sorry: 'SAY IT', yes: 'NOPE', long: 'K.', emailspeak: 'yo', cold: '♥', unexplained: '1959' };
const BOARD: Record<Reason, string> = { sorry: 'SORRY?', yes: 'NO.', long: 'OK', emailspeak: 'lol', cold: '♥ U', unexplained: '¹²³' };
/** The pupils, so that they can look at things. */
const EYES = Object.fromEntries(Object.entries(ART).map(([k, v]) => [k, k === 'box' ? v.replace(/<rect (x="(?:-25|9)" y="-158")/g, '<rect class="eye" $1') : v.replace(/<circle (cx="-?8(?:\.\d)?" cy="-1[56][\d.]*" r="[1-3](?:\.\d)?")/g, '<circle class="eye" $1')])) as Record<Art, string>;
export function drawingOf(art: Art, mark?: Reason | null): string {
  const s = EYES[art]; if (!mark) return s;
  if (art === 'morrow') return s.replace(/font-size="7\.5"([^>]*)>NO</, (_, r) => `font-size="${MUG[mark].length > 3 ? 5 : 7}"${r}>${MUG[mark]}<`);
  if (art === 'dot') return s.replace(/<path d="M-32 -101 h17[^>]*>/, `<text x="-23.5" y="-90" font-family="B612, Verdana, sans-serif" font-size="${BOARD[mark].length > 4 ? 5.6 : 10}" font-weight="700" fill="#1b2a38" text-anchor="middle">${BOARD[mark]}</text>`);
  if (art === 'kip' || art === 'kip-panic') return s.replace(/<path d="M-28 -103 h18[^>]*>/, `<text x="-18.5" y="-94" font-family="B612, Verdana, sans-serif" font-size="${PAPER[mark].length > 4 ? 6.4 : PAPER[mark].length > 2 ? 8.5 : 13}" font-weight="700" fill="#1b2a38" text-anchor="middle">${PAPER[mark]}</text>`);
  return s;
}
export const markOf = (i: Intern): Reason | null => i.fresh ?? (i.gen > 1 ? i.settled.at(-1) ?? null : null);

export const Svg = memo(function Svg({ art, dark, mark }: { art: Art; dark?: boolean; mark?: Reason | null }) {
  return <span className="svg" aria-hidden="true" dangerouslySetInnerHTML={{ __html: dark ? SHADE[art] : drawingOf(art, mark) }} />;
});

/** A person with their feet at 0,0. `lit` false lays a navy copy of the drawing on top. */
export const Person = memo(function Person({ art, gen = 1, lit = true, letter, mark }: { art: Art; gen?: number; mark?: Reason | null; lit?: boolean; letter?: string }) {
  return (
    <div className="person">
      <Svg art={art} mark={mark} />
      {gen > 1 && <b className="gen">{roman(gen)}</b>}
      {letter && <b className="letter">{letter}</b>}
      <div className="shade" style={{ opacity: lit ? 0 : 0.72 }}><Svg art={art} dark /></div>
    </div>
  );
});
export const artOf = (c: Char, panic = false): Art => (c === 'kip' && panic ? 'kip-panic' : c);
