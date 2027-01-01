// All measures are CSS px inside the 390-px-wide building, before the camera scales it.
export const B = { w: 390, h: 2406, ground: 1826, roof: 196, floors: [0, 702, 986, 1266, 1546, 1826, 2196, 2406] } as const;
export const CITY = { w: 1280, h: 1700, ground: 816 } as const;

const flat = { feet: 637, lane: { L: 98, R: 292 }, scale: 1, fall: 1527, chairFeet: 637 };
const deep = { feet: 622, lane: { L: 104, R: 286 }, scale: 0.941, fall: 1533, chairFeet: 622 };
export const ART = __ART__;
export const G = ART === 'deep' ? deep : flat;

export interface View { w: number; h: number; panel: number }
export type Shot = 'room' | 'deep' | 'wide';
export interface Layout {
  desk: boolean; k: number; bx: number;
  cam: Record<Shot, string>; city: Record<Shot, string>; cityScale: number;
  /** Where the top of the building is in the room shot, in pixels. */
  roomY: number;
  mailTop: number; titleTop: number | null; panelW: number; panelX: number; compact: boolean;
}

const t = (x: number, y: number, s: number) => `translate3d(${x.toFixed(2)}px, ${y.toFixed(2)}px, 0) scale(${s.toFixed(4)})`;

/** The camera. Room: trapdoors just above the panel. Deep: the mattress there instead. Wide: the whole building. */
export function layout({ w, h, panel }: View): Layout {
  const desk = w >= 900 && h >= 520;
  const compact = !desk && h < 760;
  const roomBottom = 658;
  if (desk) {
    const k = Math.min(1.7, Math.max(0.72, (h / 800) * 1.15));
    const bw = B.w * k, bx = (w - bw) / 2;
    const cs = Math.max(w / CITY.w, (h / 800) * 0.94);
    const cx = (w - CITY.w * cs) / 2;
    const roomY = Math.min(h - panel - roomBottom * k, 0);
    const deepY = h - Math.max(panel, 150) - 2200 * k;
    const wk = (h * 0.9) / 2210, wideY = h * 0.885 - B.ground * wk;
    const groundAt = (y: number, kk: number) => y + B.ground * kk;
    return {
      desk, k, bx, compact, cityScale: cs, roomY, mailTop: 0,
      // The title sits between the sky and the neighbours' roofs.
      titleTop: Math.max(76, Math.min(h * 0.197, groundAt(wideY, wk) - 385 * cs - Math.min(w * 0.0656, h * 0.12) - 74)), panelW: bw, panelX: bx,
      cam: { room: t(bx, roomY, k), deep: t(bx, deepY, k), wide: t((w - B.w * wk) / 2, wideY, wk) },
      city: { room: t(cx, 0, cs), deep: t(cx, groundAt(deepY, k) - CITY.ground * cs, cs), wide: t(cx, groundAt(wideY, wk) - CITY.ground * cs, cs) },
    };
  }
  const mailTop = compact ? 8 : 48;
  const free = h - panel - (mailTop + 96);
  const k = Math.min((w / B.w) * 1, Math.max(0.68, free / (roomBottom - 262)), 1.35);
  const bx = (w - B.w * k) / 2;
  const roomY = h - panel - roomBottom * k;
  const deepY = h - Math.max(panel, 150) - 2200 * k;
  const wk = Math.min((h * 0.69) / 2210, 0.42), wideY = h * 0.93 - 2406 * wk;
  const cs = Math.max(0.5, w / 780);
  const cx = (w - CITY.w * cs) / 2;
  return {
    desk, k, bx, compact, cityScale: cs, roomY, mailTop, titleTop: null, panelW: w, panelX: 0,
    cam: { room: t(bx, roomY, k), deep: t(bx, deepY, k), wide: t((w - B.w * wk) / 2, wideY, wk) },
    city: {
      room: t(cx, Math.min(-60, h * 0.5 - 620 * cs), cs),
      deep: t(cx, deepY + B.ground * k - CITY.ground * cs, cs),
      wide: t(cx, wideY + B.ground * wk - CITY.ground * cs, cs),
    },
  };
}
