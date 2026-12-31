// Does the building really speak? Plays the start of a game and records which lines were decoded, started and cut off.
// node web/tools/voice.mjs [url]
import { chromium } from 'playwright-core';
const url = process.argv[2] ?? 'http://localhost:8797/';
const b = await chromium.launch({ channel: 'chrome', headless: true, args: ['--mute-audio'] });
const p = await (await b.newContext({ viewport: { width: 390, height: 844 } })).newPage(); p.setDefaultTimeout(30_000);
const t0 = Date.now(), log = (...a) => console.log(((Date.now() - t0) / 1000).toFixed(1).padStart(5), ...a);
p.on('pageerror', (e) => log('ERROR', e.message)); p.on('console', (m) => { if (m.text().startsWith('♪')) log(m.text()); });
p.on('response', (r) => { if (/audio\/.*mp3/.test(r.url())) log(r.status(), decodeURIComponent(r.url().split('/audio/')[1])); });
await p.addInitScript(() => {
  let click = -9; addEventListener('click', () => { click = performance.now(); }, true);
  const start = AudioBufferSourceNode.prototype.start, stop = AudioBufferSourceNode.prototype.stop, live = new Map();
  AudioBufferSourceNode.prototype.start = function (...a) {
    if (this.buffer.duration !== 1) { const from = performance.now(); live.set(this, 1); console.log(`♪ start ${this.buffer.duration.toFixed(2)} s, ${this.context.state}${live.size > 1 ? ', over the end of another' : ''}`);
      this.addEventListener('ended', () => { live.delete(this); console.log(`♪ end after ${((performance.now() - from) / 1000).toFixed(2)} s`); }); }
    return start.apply(this, a);
  };
  AudioBufferSourceNode.prototype.stop = function (...a) {
    if (this.buffer?.duration !== 1) console.log(performance.now() - click < 400 ? '♪ cut by the player' : '♪ CUT BY THE GAME');
    return stop.apply(this, a);
  };
  speechSynthesis.speak = () => console.log('♪ ROBOT VOICE');
});
const step = (s, ms = 30_000) => p.waitForSelector(`[data-step=${s}]`, { timeout: ms });
await p.goto(url); await p.waitForTimeout(1200);
await p.locator('.panel button, button.big').first().click();
for (let day = 0; day < 2; day++) {
  await step('pick', 40_000); await p.waitForTimeout(day ? 9000 : 3500);
  await p.locator('.two button').first().click(); log('dropped'); await p.waitForTimeout(day ? 6000 : 1500);
  await p.locator('.list button').first().click(); log('reason'); await step('land'); log('landed'); await p.waitForTimeout(day ? 11_000 : 9000);
  await p.locator('.panel .big').first().click(); log('up'); await step('clone'); await p.waitForTimeout(day ? 9000 : 1500);
  await p.locator('.panel .big').first().click(); log('next day');
}
await b.close();
