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
  const start = AudioBufferSourceNode.prototype.start; AudioBufferSourceNode.prototype.start = function (...a) {
    if (this.buffer.duration !== 1) { const at = this.context.currentTime; console.log(`♪ start ${this.buffer.duration.toFixed(2)} s, ${this.context.state}`); this.addEventListener('ended', () => console.log(`♪ end after ${(this.context.currentTime - at).toFixed(2)} s`)); }
    return start.apply(this, a);
  };
  speechSynthesis.speak = () => console.log('♪ ROBOT VOICE');
});
await p.goto(url); await p.waitForTimeout(1200);
await p.locator('.panel button, button.big').first().click(); log('clicked:', await p.evaluate(() => document.querySelector('[data-step]')?.getAttribute('data-step')));
await p.waitForSelector('[data-step=pick]', { timeout: 40_000 }).catch(() => log('no pick step')); await p.waitForTimeout(3500);
await p.locator('.two button').first().click(); log('dropped'); await p.waitForTimeout(3500);
await p.locator('.list button').first().click(); log('reason'); await p.waitForTimeout(12_000);
await b.close();
