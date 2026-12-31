// Draws every pose the film needs from the game's own SVG people: node film/cast.mjs  -> film/out/cast/*.png (8 px per unit)
import { mkdirSync, readFileSync } from 'node:fs';
import { chromium } from 'playwright-core';
const art = (n) => readFileSync(`web/src/art/${n}.svg`, 'utf8'), out = 'film/out/cast'; mkdirSync(out, { recursive: true });
const swap = (s, a, b) => { if (!s.includes(a)) throw new Error(`not in the drawing: ${a.slice(0, 40)}`); return s.replace(a, b); };
const poses = {};

// Kip: forearm and hand turn around the elbow, the mouth talks, the eyes blink.
const SMILE = /<path d="M-7 -147 Q0 -142 7 -147"[^>]*>/, EYES = /<circle cx="-8" cy="-158" r="2.4"[^>]*><circle cx="8" cy="-158" r="2.4"[^>]*>/;
const MOUTH = ['', '<path d="M-6 -148 Q0 -146 6 -148 Q4 -140 0 -140 Q-4 -140 -6 -148 Z" fill="#1b2a38"/>', '<path d="M-7 -149 Q0 -147 7 -149 Q6 -137.5 0 -137.5 Q-6 -137.5 -7 -149 Z" fill="#1b2a38"/><path d="M-4 -140.6 Q0 -143 4 -140.6 Q2 -138.4 0 -138.4 Q-2 -138.4 -4 -140.6 Z" fill="#c9554b"/>'];
const LID = '<path d="M-11 -158 q3 2.4 6 0 M5 -158 q3 2.4 6 0" fill="none" stroke="#1b2a38" stroke-width="2.2" stroke-linecap="round"/>';
function wave(s, a) {
  const hand = s.slice(s.indexOf('<path d="M28 -164'), s.indexOf('<path d="M-7 -131 V-141'));
  s = swap(s, hand, `<g transform="rotate(${a} 34 -134)"><path d="M34 -134 L35 -160" fill="none" stroke="#1b2a38" stroke-width="15" stroke-linecap="round"/><path d="M34 -134 L35 -158" fill="none" stroke="#fbfbf6" stroke-width="10" stroke-linecap="round"/>${hand}</g><path d="M19 -121 L34 -134" fill="none" stroke="#fbfbf6" stroke-width="10" stroke-linecap="round"/>`);
  return s.replace(/<path d="M19 -121 L34 -134 L35 -164"[^>]*>/, '<path d="M19 -121 L34 -134" fill="none" stroke="#1b2a38" stroke-width="15" stroke-linecap="round"/>').replace(/<path d="M19 -121 L34 -134 L35 -160"[^>]*>/, '');
}
const kip = art('kip'), panic = art('kip-panic');
[-22, -11, 0, 11, 22].forEach((a, w) => {
  for (const m of [0, 1, 2]) for (const e of [0, 1]) { let s = wave(kip, a); if (m) s = s.replace(SMILE, MOUTH[m]); if (e) s = s.replace(EYES, LID); poses[`kip-${w}-${m}-${e}`] = s; }
  for (const m of [0, 1]) poses[`panic-${w}-${m}`] = m ? wave(panic, a * 1.6).replace(/<ellipse cx="0" cy="-145"[^>]*>/, '<ellipse cx="0" cy="-144" rx="6" ry="6.4" fill="#1b2a38"/><path d="M-3.6 -140.6 Q0 -143 3.6 -140.6 Q2 -138.6 0 -138.6 Q-2 -138.6 -3.6 -140.6 Z" fill="#c9554b"/>') : wave(panic, a * 1.6);
});
const mor = art('morrow'), DASH = /<path d="M-5 -144.5 H6"[^>]*>/;
poses['morrow-0-0'] = mor; poses['morrow-1-0'] = mor.replace(DASH, '<ellipse cx=".5" cy="-144" rx="4.6" ry="2.2" fill="#1b2a38"/>'); poses['morrow-2-0'] = mor.replace(DASH, '<ellipse cx=".5" cy="-143.6" rx="4.4" ry="3.6" fill="#1b2a38"/>');
for (const m of [0, 1, 2]) poses[`morrow-${m}-1`] = poses[`morrow-${m}-0`].replace(/<circle cx="-?8" cy="-157.5"[^>]*>/g, '');
poses.box = art('box'); poses.boxed = art('boxed'); poses.dot = art('dot'); poses.chair = art('chair');
for (let i = 0; i < 4; i++) poses[`paper-${i}`] = `<svg xmlns="http://www.w3.org/2000/svg" viewBox="-20 -20 40 40"><g transform="scale(${[1, 0.72, 0.34, 0.86][i]} 1) skewX(${[0, 12, 0, -14][i]})"><path d="M-11 -14 H11 V14 H-11 Z" fill="#fff" stroke="#1b2a38" stroke-width="2.4"/><path d="M-6 -7 H6 M-6 -1 H6 M-6 5 H2" stroke="#1b2a38" stroke-width="1.8"/></g></svg>`;
const b = await chromium.launch({ channel: 'chrome', headless: true }), p = await b.newPage({ viewport: { width: 1100, height: 1800 }, deviceScaleFactor: 1 });
for (const [n, s] of Object.entries(poses)) {
  const [, , , w, h] = s.match(/viewBox="(\S+) (\S+) (\S+) (\S+)"/).map(Number), k = n.startsWith('paper') ? 12 : 8;
  await p.setContent(`<style>body{margin:0;background:transparent}svg{display:block;width:${w * k}px;height:${h * k}px;overflow:visible}</style>${s}`);
  await p.screenshot({ path: `${out}/${n}.png`, omitBackground: true, clip: { x: 0, y: 0, width: w * k, height: h * k } });
}
await b.close(); console.log(Object.keys(poses).length, 'drawings');
