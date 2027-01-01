// Last words that were written on the spot: the voice comes in time, comes too late, or never. node web/tools/lastwords.mjs <voice.mp3> [url]
import { readFileSync } from 'node:fs';
import { chromium } from 'playwright-core';
const [mp3, url = 'http://localhost:8797/?judge=judge'] = process.argv.slice(2), body = readFileSync(mp3);
const b = await chromium.launch({ channel: 'chrome', headless: true, args: ['--mute-audio', '--autoplay-policy=no-user-gesture-required'] });
for (const [name, ms] of [['in time', 3600], ['too late', 9000], ['never', 0]]) {
  const p = await b.newPage({ viewport: { width: 390, height: 844 } }); p.on('pageerror', (e) => console.log('ERROR', e.message));
  await p.addInitScript(() => { window.played = []; const s = AudioBufferSourceNode.prototype.start; AudioBufferSourceNode.prototype.start = function (...a) { if (this.buffer && !this.loop) window.played.push([Math.round(this.buffer.duration * 100) / 100, Math.round(performance.now())]); return s.apply(this, a); }; });
  await p.route('**/api/floor/drops/*', async (r) => { const res = await r.fetch(), j = await res.json(); if (j.drop?.lastWords) j.drop.lastWords = 'Nobody wrote this one in advance.'; await r.fulfill({ response: res, json: j }); });
  await p.route('**/api/floor/drops/*/voice', async (r) => { if (!ms) return r.fulfill({ status: 204 }); await new Promise((ok) => setTimeout(ok, ms)); await r.fulfill({ status: 200, contentType: 'audio/mpeg', body }).catch(() => {}); });
  await p.goto(url); await p.waitForFunction(() => window.lis);
  await p.getByRole('button', { name: 'Straight to the real computers' }).click();
  for (let k = 0; k < 12 && !(await p.locator('[data-step=ask]').count()); k++) { await p.evaluate(() => lis.enterFloor()); await p.waitForTimeout(1500); }
  await p.evaluate(() => lis.ask('Can you help me move on Sunday?')); await p.waitForSelector('[data-step=rpick]');
  // The page itself notes when the steps change: a selector would notice too late.
  await p.evaluate(() => { window.steps = {}; lis.subscribe(() => { window.steps[lis.getState().step] ??= performance.now(); }); lis.pullReal('L'); lis.giveRealReason('long'); });
  await p.waitForSelector('[data-step=reveal]'); const { rland: at, reveal: end } = await p.evaluate(() => window.steps);
  const fresh = (await p.evaluate(() => window.played)).filter(([, t]) => t >= at && t < end);
  console.log(`${name}: on the mattress ${((end - at) / 1000).toFixed(1)} s, started there: ${fresh.map(([d, t]) => `${d} s long at +${((t - at) / 1000).toFixed(1)}`).join(', ') || 'nothing'}`);
  await p.close();
}
await b.close();
