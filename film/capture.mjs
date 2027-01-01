// Films the real page frame by frame. The page's clock only moves when the camera asks for the next frame, so nothing stutters.
//   node film/capture.mjs practice|clone|real|phone|keep      -> film/frames/ui-NAME/NNNN.jpg (3840x2160) + log.json
import { mkdirSync, readFileSync, rmSync, writeFileSync } from 'node:fs';
import { chromium } from 'playwright-core';
const name = process.argv[2], base = process.argv.slice(3).find((x) => x.startsWith('http')) ?? 'http://localhost:8797/', FPS = 60, dir = `film/frames/ui-${name}`, dry = process.argv.includes('dry');
const [W, H] = name === 'phone' ? [390, 844] : [1280, 720];
rmSync(dir, { recursive: true, force: true }); mkdirSync(dir, { recursive: true });
const real = ['real', 'keep', 'style'].includes(name) ? JSON.parse(readFileSync('film/out/real.json', 'utf8')) : null;
const b = await chromium.launch({ channel: 'chrome', headless: true }), p = await (await b.newContext({ viewport: { width: W, height: H }, deviceScaleFactor: dry ? 1 : 3 })).newPage();
p.on('pageerror', (e) => console.log('ERROR', e.message));
await p.addInitScript(() => {
  let now = 0, id = 1; const q = new Map(), raf = new Map(), t0 = Date.now(), RAF = requestAnimationFrame.bind(window), MC = MessageChannel;
  performance.now = () => now; Date.now = () => t0 + now;
  window.setTimeout = (f, ms = 0, ...a) => { q.set(id, { at: now + Math.max(0, ms), f: () => f(...a) }); return id++; }; window.clearTimeout = (i) => q.delete(i);
  window.setInterval = (f, ms, ...a) => { const me = id++, again = () => { f(...a); q.has(me) && q.set(me, { at: now + ms, f: again }); }; q.set(me, { at: now + ms, f: again }); return me; }; window.clearInterval = (i) => q.delete(i);
  window.requestAnimationFrame = (f) => { raf.set(id, f); return id++; }; window.cancelAnimationFrame = (i) => raf.delete(i);
  const rest = () => new Promise((r) => { const c = new MC(); c.port1.onmessage = r; c.port2.postMessage(0); }), painted = () => new Promise((r) => RAF(() => RAF(r)));
  const seen = new WeakMap(); window.__log = [];
  window.__tick = async (dt) => {
    const end = now + dt;
    for (;;) { const due = [...q].filter(([, x]) => x.at <= end).sort((a, b) => a[1].at - b[1].at || a[0] - b[0])[0]; if (!due) break; now = Math.max(now, due[1].at); q.delete(due[0]); due[1].f(); await rest(); await rest(); }
    now = end; for (const [i, f] of [...raf]) { raf.delete(i); f(now); } await rest(); await rest(); document.body?.offsetHeight;
    for (const a of document.getAnimations()) {
      if (!seen.has(a)) { a.pause(); a.currentTime = 0; seen.set(a, 0); continue; }
      const t = seen.get(a) + dt; seen.set(a, t); const e = a.effect?.getComputedTiming().endTime ?? 0;
      if (t >= e && Number.isFinite(e)) { try { a.finish(); } catch { a.currentTime = e; } } else a.currentTime = t;
    }
    await painted(); return [now, document.querySelector('[data-step]')?.dataset.step ?? ''];
  };
  localStorage.setItem('lis-mute', '1');
});
let last = null;
if (real) {
  // The server's own answers, in their order. Waiting costs the film no frames: the clock is not running.
  const by = {}; for (const r of real.log) (by[r.path] ??= []).push(r);
  await p.route('**/api/**', async (route) => { const path = new URL(route.request().url()).pathname, l = by[path]; if (!l) return route.fulfill({ status: 404, body: '{}' }); const r = l.length > 1 ? l.shift() : l[0]; await route.fulfill({ status: r.status, contentType: 'application/json', body: r.body }); });
}

await p.goto(`${base}${real ? '?judge=film' : ''}`); await p.waitForTimeout(400);
let f = 0; const log = [], cdp = await p.context().newCDPSession(p);
const mark = async (what, sel) => { const r = sel ? await p.locator(sel).first().boundingBox() : null; log.push({ f, what, box: r && [r.x, r.y, r.width, r.height] }); console.log(f, what); };
let roll = async (n, until) => {
  for (let i = 0; i < n; i++) {
    const [, s] = await p.evaluate((d) => window.__tick(d), 1000 / FPS); if (s !== last) { log.push({ f, step: s }); console.log(f, 'step', s); last = s; }
    if (!dry) { const { data } = await cdp.send('Page.captureScreenshot', { format: 'jpeg', quality: 93, optimizeForSpeed: true, captureBeyondViewport: false, clip: { x: 0, y: 0, width: W, height: H, scale: Number(process.env.K ?? 3) } }); writeFileSync(`${dir}/${String(f).padStart(4, '0')}.jpg`, Buffer.from(data, 'base64')); }
    f++; if (until && s === until) return;
  }
};
const quiet = async (n) => { for (let i = 0; i < n; i++) { const [, s] = await p.evaluate((d) => window.__tick(d), 1000 / FPS); last = s; } };   // time passes, nothing is filmed
const tap = async (sel) => { const h = p.locator(sel).first(); await mark(`tap ${sel}`, sel); await h.evaluate((e) => e.click()); };
const lis = (f, a) => p.evaluate(f, a);
if (!real) {
  // A Monday, straight from the first email.
  await quiet(5); await lis(() => { const d = window.lis; d.debugJump({ step: 'wide' }); d.skipIntro(); }); await quiet(3);
  if (name === 'practice' || name === 'phone') {
    await lis(() => window.lis.debugJump({ say: '', step: 'mail' })); await quiet(80); await roll(60);
    await lis(() => window.lis.debugJump({ step: 'left' })); await roll(100); await lis(() => window.lis.debugJump({ step: 'right', both: true })); await roll(60); await lis(() => window.lis.debugJump({ step: 'pick' })); await roll(70); await mark('kip', '.two button:nth-of-type(1)');
    await tap('.two button >> nth=1'); await lis(() => window.lis.debugJump({ say: name === 'phone' ? '' : "And the boss dropped Kip. No. That's Morrow. The boss is holding the wrong lever." })); await roll(name === 'phone' ? 40 : 75);
    const i = await p.locator('.list button').evaluateAll((l) => l.findIndex((x) => /cold/i.test(x.textContent))); await tap(`.list button >> nth=${Math.max(i, 0)}`); await roll(name === 'phone' ? 290 : 150);
  } else {
    await lis(() => { const d = window.lis, s = d.state, keep = s.pair.L; d.debugJump({ say: '', step: 'clone', who: 'R', reason: 'cold', gen: 2, greeting: "Hi! I'm Kip II! I love you. Warm enough?", pair: { L: keep, R: { char: 'kip', gen: 2, settled: ['cold'], fresh: 'cold' } }, drops: [{ day: 0, dropped: s.pair.R, survivor: keep, reason: 'cold' }] }); }); await roll(190);
  }
} else {
  // keep: the same drop, filmed only from the moment after it. Monday and Tuesday are two practice answers.
  const shown = roll; if (name !== 'real') roll = async (n, until) => { for (let i = 0; i < n; i++) { await quiet(1); if (until && last === until) return; } };
  await quiet(10); await p.getByRole('button', { name: /real floor/i }).first().evaluate((e) => e.click()); await quiet(30); await p.waitForTimeout(300); await quiet(60);
  await lis((mine) => window.lis.debugJump({ mine, say: '' }), real.mine); await roll(40);
  await tap('.panel .big'); await p.waitForTimeout(400); await roll(30, 'ask'); await quiet(20); await lis(() => window.lis.debugJump({ say: '' })); await roll(20);
  const ta = p.locator('textarea'); await mark('type', 'textarea');
  for (let i = 1; i <= real.message.length; i++) { await ta.fill(real.message.slice(0, i)); if (i % 2 === 0 || i === real.message.length) await roll(real.message[i - 1] === ' ' ? 2 : 1); }
  await roll(16); await tap('.panel .big'); await p.waitForTimeout(500); await roll(400, 'rpick'); await roll(100); await lis(() => window.lis.debugJump({ say: "I don't know what happens next. That isn't a joke. The page is empty." })); await roll(110);
  await roll(1); await mark('L', '.two button:nth-of-type(1)'); await tap(`.two button >> nth=${real.lane === 'L' ? 0 : 1}`); await roll(40);
  await tap('.list button >> nth=0'); await p.waitForTimeout(400); await roll(900, 'proof'); await roll(name === 'real' ? 240 : 20);
  if (name === 'style') {      // what the two practice complaints and the real one turned into
    await lis(() => { const d = window.lis, i = { char: 'kip', gen: 2, settled: [], fresh: null }; d.debugJump({ say: '', drops: [{ day: 0, dropped: i, survivor: i, reason: 'sorry' }, { day: 1, dropped: i, survivor: i, reason: 'cold' }] }); });
    await lis(() => window.lis.toBadge()); await lis(() => window.lis.debugJump({ say: '' })); await quiet(90); roll = shown; await mark('card', '.sound'); await mark('style', '.sound button'); await roll(60);
  }
  if (name === 'keep') {
    await lis(() => { const d = window.lis, i = { char: 'kip', gen: 2, settled: [], fresh: null }; window.open = () => null; d.debugJump({ say: '', drops: [{ day: 0, dropped: i, survivor: i, reason: 'cold' }, { day: 1, dropped: i, survivor: i, reason: 'long' }] }); });
    roll = shown; await roll(130); await tap('.gmail'); await roll(50);
    await lis(() => window.lis.toBadge()); await lis(() => window.lis.debugJump({ say: '' })); await roll(70); await mark('style', '.sound button'); await roll(140);
  }
}
writeFileSync(`${dir}/log.json`, JSON.stringify(log)); await b.close(); console.log(f, 'frames');
