// On a phone with a slow line: does the narrator speak when his words appear, and do the bubbles stay still while they are read?
// node web/tools/glitch.mjs [iphone|se|desk] [url]   Needs MODE=fake.
import { chromium } from 'playwright-core';
const [size = 'iphone', url = 'http://localhost:8797/?judge=judge'] = process.argv.slice(2), [width, height] = { iphone: [390, 664], se: [375, 553], desk: [1280, 800] }[size];
const b = await chromium.launch({ channel: 'chrome', headless: true, args: ['--mute-audio', '--autoplay-policy=no-user-gesture-required'] });
const p = await b.newPage({ viewport: { width, height } }); p.setDefaultTimeout(30_000); p.on('pageerror', (e) => console.log('ERROR', e.message));
const cdp = await p.context().newCDPSession(p); await cdp.send('Network.enable'); await cdp.send('Network.emulateNetworkConditions', { offline: false, latency: 150, downloadThroughput: 200_000, uploadThroughput: 90_000 });
await p.addInitScript(() => {
  window.spoke = []; const s = AudioBufferSourceNode.prototype.start;
  AudioBufferSourceNode.prototype.start = function (...a) { if (!this.loop && this.buffer?.duration > 0.3) window.spoke.push([performance.now(), this.buffer.duration]); return s.apply(this, a); };
});
await p.goto(url); await p.waitForFunction(() => window.lis); await p.waitForTimeout(2500);
await p.evaluate(() => {
  window.said = []; window.jumps = []; let was = '', seen = {};
  lis.subscribe(() => { const s = lis.getState(); if (s.say !== was) { was = s.say; if (was) window.said.push([performance.now(), s.step, was]); } });
  const look = () => {
    document.querySelectorAll('.bubble').forEach((e, i) => {
      const o = getComputedStyle(e), on = o.visibility === 'visible' && +o.opacity > 0.5, now = { text: e.innerText.slice(0, 26), font: parseFloat(o.fontSize), w: e.offsetWidth, h: e.offsetHeight }, old = seen[i];
      if (on && old?.on && (old.font !== now.font || old.w !== now.w || Math.abs(old.h - now.h) > 1)) window.jumps.push([lis.getState().step, Math.round(performance.now() - old.since), old.text, now.text, `${old.font}>${now.font}px`, `${old.h}>${now.h}`]);
      seen[i] = { ...now, on, since: on ? (old?.on ? old.since : performance.now()) : 0 };
    }); requestAnimationFrame(look);
  }; look();
});
const ev = (f, a) => p.evaluate(f, a), step = (s) => p.waitForFunction((s) => lis.getState().step === s, s), t = (ms) => p.waitForTimeout(ms);
await ev(() => lis.dropChair()); await step('mail');
for (let d = 0; d < 2; d++) {
  await step('pick'); await t(3500); await ev(() => lis.pull('R')); await t(2500); await ev(() => lis.giveReason(lis.reasonsNow()[0])); await step('land'); await t(5500); await ev(() => lis.up()); await step('clone'); await t(5000); await p.locator('.panel .big').click(); if (!d) await step('mail');
}
await step('night'); await t(2500); for (let i = 0; i < 20 && await ev(() => ['night', 'wait'].includes(lis.getState().step)); i++) { await ev(() => lis.enterFloor()); await t(1000); }
await step('ask'); await t(3000); await ev(() => lis.ask('Can you help me move on Sunday? It is mostly the piano.')); await step('rpick'); await t(5000); await ev(() => lis.pullReal('L')); await step('rwhy'); await t(1500); await p.locator('.panel .list button').first().click(); await step('proof'); await t(4000); await ev(() => lis.toBadge()); await t(4000);
const r = await ev(() => ({ said: window.said, spoke: window.spoke, jumps: window.jumps }));
for (const [at, s, text] of r.said) { const q = r.spoke.find(([x]) => x >= at - 30); console.log(`${(at / 1000).toFixed(1).padStart(6)} ${s.padEnd(8)} voice +${q ? Math.round(q[0] - at) : '?'} ms  ${text.slice(0, 70)}`); }
console.log('bubbles that changed while shown:', r.jumps.length); r.jumps.slice(0, 14).forEach((j) => console.log('  ', j.join(' | ')));
await b.close();
