import { BOSS_NAME, internName, REASON, type BossType, type Intern } from '@lis/core';
import { artOf, drawingOf, markOf } from '../stage/Figure.tsx';

/** fell: the boss dropped this one themselves, on the real floor. */
export interface BadgeData { boss: BossType; intern: Intern; review: string; fell?: boolean }
const INK = '#1b2a38', PAPER = '#eef3f2', ORANGE = '#ff5a1f', YELLOW = '#ffc930', MINT = '#bfe3d3', FONT = 'B612, Verdana, sans-serif';

/** Hint under the title: what this boss does. */
export const BOSS_LINE: Record<BossType, string> = {
  bouncer: 'Nobody gets in by apologising.', redpen: 'Every word is on probation.', therapist: 'Wants to know how the reply feels.',
  sentimentalist: 'Always keeps the old one.', upgrader: 'Always keeps the new one.', movingtarget: 'Three drops. Three different problems.',
  former: 'Went through the floor. Came back up.',
};

const img = (svg: string, w: number, h: number) => new Promise<HTMLImageElement>((ok, no) => {
  const i = new Image(); i.onload = () => ok(i); i.onerror = no;
  i.src = 'data:image/svg+xml;charset=utf-8,' + encodeURIComponent(svg.replace('<svg ', `<svg width="${w}" height="${h}" `));
});

function wrap(c: CanvasRenderingContext2D, text: string, w: number): string[] {
  const out: string[] = []; let line = '';
  for (const word of text.split(/\s+/)) { const t = line ? `${line} ${word}` : word; if (c.measureText(t).width > w && line) { out.push(line); line = word; } else line = t; }
  return line ? [...out, line] : out;
}
function fit(c: CanvasRenderingContext2D, text: string, w: number, h: number, size: number, bold = false, lh = 1.28) {
  for (let s = size; ; s -= 2) { c.font = `${bold ? 700 : 400} ${s}px ${FONT}`; const l = wrap(c, text, w); if ((l.length * s * lh <= h && l.every((x) => c.measureText(x).width <= w)) || s < 18) return { l, s, lh: s * lh }; }
}
const stroke = (c: CanvasRenderingContext2D, w: number) => { c.lineWidth = w; c.strokeStyle = INK; c.lineJoin = 'round'; };
function box(c: CanvasRenderingContext2D, x: number, y: number, w: number, h: number, r: number, fill: string, lw = 7) {
  c.beginPath(); c.roundRect(x, y, w, h, r); c.fillStyle = fill; c.fill(); if (lw) { stroke(c, lw); c.stroke(); }
}
function trapdoor(c: CanvasRenderingContext2D, x: number, y: number, w: number) {
  c.save(); c.beginPath(); c.rect(x, y, w, 30); c.clip(); c.fillStyle = ORANGE; c.fillRect(x, y, w, 30); c.fillStyle = INK;
  for (let i = -30; i < w + 30; i += 46) { c.beginPath(); c.moveTo(x + i, y + 30); c.lineTo(x + i + 22, y); c.lineTo(x + i + 42, y); c.lineTo(x + i + 20, y + 30); c.fill(); }
  c.restore(); stroke(c, 7); c.strokeRect(x, y, w, 30);
}

export async function drawBadge(canvas: HTMLCanvasElement, b: BadgeData, shape: 'tall' | 'wide') {
  await Promise.all([document.fonts.load(`700 40px B612`), document.fonts.load(`400 40px B612`)]).catch(() => {});
  const tall = shape === 'tall', W = tall ? 1080 : 1200, H = tall ? 1350 : 630;
  canvas.width = W; canvas.height = H;
  const c = canvas.getContext('2d')!; c.textBaseline = 'alphabetic';
  const fig = await img(drawingOf(artOf(b.intern.char), markOf(b.intern)), 992, 1760);
  const name = internName(b.intern), rules = b.intern.settled.map((r) => REASON[r].settled);
  c.fillStyle = INK; c.fillRect(0, 0, W, H);
  // the lanyard slot and the card
  const P = tall ? 44 : 32; box(c, P, P, W - 2 * P, H - 2 * P, 30, PAPER, 0);
  if (tall) {
    box(c, W / 2 - 80, 70, 160, 26, 13, INK, 0);
    c.fillStyle = INK; c.font = `700 32px ${FONT}`; c.textAlign = 'center'; c.fillText('What kind of boss are you?', W / 2, 160);
    const t = fit(c, BOSS_NAME[b.boss], 900, 130, 104, true, 1); c.fillText(t.l.join(' '), W / 2, 270);
    c.font = `400 34px ${FONT}`; c.fillText(BOSS_LINE[b.boss], W / 2, 330);
    // portrait
    box(c, 92, 378, 400, 560, 18, MINT);
    c.save(); c.beginPath(); c.roundRect(96, 382, 392, 552, 15); c.clip(); c.drawImage(fig, 292 - 300, 400, 600, 1064); c.restore();
    trapdoor(c, 92, 938, 400);
    c.textAlign = 'left'; c.fillStyle = INK;
    c.font = `400 28px ${FONT}`; c.fillText(b.fell ? 'Dropped by its own boss' : 'Last intern standing', 540, 412);
    c.font = `700 66px ${FONT}`; c.fillText(name, 540, 484);
    let y = 552;
    rules.forEach((r) => { box(c, 540, y - 34, 40, 40, 20, INK, 0); c.fillStyle = '#fff'; c.font = `700 24px ${FONT}`; c.textAlign = 'center'; c.fillText('✓', 560, y - 6); c.textAlign = 'left'; c.fillStyle = INK; const f = fit(c, r[0].toUpperCase() + r.slice(1), 400, 44, 31, true); c.fillText(f.l[0], 596, y - 4); y += 66; });
    // the review
    const f = fit(c, `“${b.review}”`, 400, 230, 34); const by = Math.max(950 - (f.l.length * f.lh + 78), y);
    c.font = `400 26px ${FONT}`; c.fillText(b.fell ? 'A review from the basement:' : `${name} reviews you:`, 540, by + 18);
    c.font = `700 ${f.s}px ${FONT}`; const g = fit(c, `“${b.review}”`, 400, 240, 34, true);
    g.l.forEach((l, i) => c.fillText(l, 540, by + 66 + i * g.lh));
    box(c, 92, 1030, W - 184, 210, 18, YELLOW);
    c.fillStyle = INK; c.textAlign = 'center'; c.font = `700 64px ${FONT}`; c.fillText('Last Intern Standing', W / 2, 1124);
    c.font = `400 36px ${FONT}`; c.fillText('Two AI interns. One trapdoor.', W / 2, 1188);
    return;
  }
  box(c, 76, 76, 330, 420, 16, MINT); c.save(); c.beginPath(); c.roundRect(80, 80, 322, 412, 13); c.clip(); c.drawImage(fig, 241 - 235, 92, 470, 834); c.restore(); trapdoor(c, 76, 496, 330);
  c.fillStyle = INK; c.textAlign = 'left'; c.font = `400 28px ${FONT}`; c.fillText('What kind of boss are you?', 452, 116);
  const t = fit(c, BOSS_NAME[b.boss], 670, 100, 82, true, 1); c.fillText(t.l.join(' '), 452, 206);
  const g = fit(c, `“${b.review}”`, 660, 168, 40, true); g.l.forEach((l, i) => c.fillText(l, 452, 284 + i * g.lh));
  c.font = `400 27px ${FONT}`; c.fillText(b.fell ? `${name}, dropped by its own boss` : `${name}, last intern standing`, 452, 284 + g.l.length * g.lh + 12);
  box(c, 452, 486, 672, 68, 12, YELLOW, 6); c.fillStyle = INK; c.font = `700 30px ${FONT}`; c.textAlign = 'center'; c.fillText('Two AI interns. One trapdoor. Your turn.', 788, 531);
}

export function rehireText(i: Intern): string {
  const who = {
    kip: 'You are cheerful, eager and warm. You like people and you want to help.',
    morrow: 'You are tired, dry and economical. You are never rude, but you waste nothing.',
    dot: 'You are an unshakeable office veteran. You are always polite, and you treat every request as a process.',
  }[i.char];
  const rules: Record<string, string> = {
    sorry: 'Never apologise.', yes: 'Set one clear limit when someone asks for something.', long: 'Two sentences at most.',
    emailspeak: 'Use plain words. No business phrases.', cold: 'Include one human sentence.', unexplained: 'Give exactly one reason.',
  };
  return `You are ${internName(i)}, an intern who drafts replies to messages I do not want to answer.\n${who}\n\nRules:\n${i.settled.map((r) => `- ${rules[r]}`).join('\n')}\n- Pick up one concrete detail from the message.\n- Answer in the language of the message. Give me only the reply, ready to send.\n\nThe message:\n`;
}
