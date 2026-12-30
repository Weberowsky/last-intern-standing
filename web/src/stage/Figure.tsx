import type { Char } from '@lis/core';
import { memo } from 'react';
import kip from '../art/kip.svg?raw';
import kipPanic from '../art/kip-panic.svg?raw';
import morrow from '../art/morrow.svg?raw';
import boxed from '../art/boxed.svg?raw';
import box from '../art/box.svg?raw';
import chair from '../art/chair.svg?raw';
import caretaker from '../art/caretaker.svg?raw';
import { roman } from '@lis/core';

const ART = { kip, 'kip-panic': kipPanic, morrow, boxed, box, chair, caretaker };
export type Art = keyof typeof ART;
export const svgOf = (a: Art) => ART[a];

/** Out of the light: the same drawing as one flat navy shape. */
const shade = (s: string) => s.replace(/(fill|stroke)="#[0-9a-fA-F]{3,6}"/g, '$1="#14212e"').replace(/<text.*?<\/text>/g, '');
const SHADE = Object.fromEntries(Object.entries(ART).map(([k, v]) => [k, shade(v)])) as Record<Art, string>;

export const Svg = memo(function Svg({ art, dark }: { art: Art; dark?: boolean }) {
  return <span className="svg" aria-hidden="true" dangerouslySetInnerHTML={{ __html: dark ? SHADE[art] : ART[art] }} />;
});

/** A person with their feet at 0,0. `lit` false lays a navy copy of the drawing on top. */
export const Person = memo(function Person({ art, gen = 1, lit = true, letter }: { art: Art; gen?: number; lit?: boolean; letter?: string }) {
  return (
    <div className="person">
      <Svg art={art} />
      {gen > 1 && <b className="gen">{roman(gen)}</b>}
      {letter && <b className="letter">{letter}</b>}
      <div className="shade" style={{ opacity: lit ? 0 : 0.72 }}><Svg art={art} dark /></div>
    </div>
  );
});
export const artOf = (c: Char, panic = false): Art => (c === 'kip' ? (panic ? 'kip-panic' : 'kip') : 'morrow');
