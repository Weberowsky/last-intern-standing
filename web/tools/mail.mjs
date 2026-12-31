// The message is read by its sender: after the narrator, before the interns, never over anybody. node web/tools/mail.mjs [url]
import { chromium } from 'playwright-core';
const url = process.argv[2] ?? 'http://localhost:8797/';
const b = await chromium.launch({ channel: 'chrome', headless: true, args: ['--mute-audio', '--autoplay-policy=no-user-gesture-required'] });
const run = async (name, f) => {
  const p = await (await b.newContext({ viewport: { width: 390, height: 844 } })).newPage(); p.setDefaultTimeout(20_000);
  const t0 = Date.now(), log = (...a) => console.log(name.padEnd(8), ((Date.now() - t0) / 1000).toFixed(1).padStart(5), ...a);
  p.on('pageerror', (e) => log('ERROR', e.message)); p.on('console', (m) => { if (m.text().startsWith('♪')) log(m.text()); });
  await p.addInitScript(() => {
    const files = new Map(), get = window.fetch; let last = '';
    window.fetch = async (u, ...a) => { const r = await get(u, ...a), s = String(u); if (/mp3/.test(s)) { const ab = r.arrayBuffer.bind(r); r.arrayBuffer = async () => { last = s.split('/audio/')[1]; const x = await ab(); files.set(x.byteLength, last); return x; }; } return r; };
    const dec = AudioContext.prototype.decodeAudioData; AudioContext.prototype.decodeAudioData = async function (x) { const f = files.get(x.byteLength), out = await dec.call(this, x); out.file = f; return out; };
    const start = AudioBufferSourceNode.prototype.start; let playing = 0;
    AudioBufferSourceNode.prototype.start = function (...a) { if (this.buffer.file) { console.log(`♪ ${this.buffer.file}${playing ? ' (after a cut)' : ''}`); playing++; this.addEventListener('ended', () => { playing--; }); } return start.apply(this, a); };
  });
  const step = (s) => p.waitForSelector(`[data-step=${s}]`), tap = async (l) => { await l.waitFor(); await p.waitForTimeout(700); const a = await l.boundingBox(); await p.mouse.click(a.x + a.width / 2, a.y + a.height / 2); };
  await p.goto(url); await tap(p.getByText('Pull the lever')); await tap(p.getByText('Skip intro')); await step('mail'); log('the message is up'); await f({ p, step, tap, log }); await p.context().close();
};
await Promise.all([
  run('listen', async ({ step, log }) => { await step('left'); log('left'); await step('right'); log('right'); await step('pick'); log('pick'); }),
  run('tap', async ({ p, step, log }) => { await p.waitForFunction(() => lis.state.say === '', null, { polling: 50 }); await p.waitForTimeout(500); await p.mouse.click(195, 200); await step('left'); log('left, after a tap in the middle of the message'); await p.waitForTimeout(1200); }),
  run('muted', async ({ p, step, tap, log }) => { await tap(p.getByRole('button', { name: /^Sound/ })); await step('left'); log('left'); }),
  run('real', async ({ p, step, tap, log }) => {
    await tap(p.getByRole('button', { name: 'Real floor' })); await tap(p.getByText('Enter the real floor')); await step('ask'); await tap(p.getByText('It’s about your vacation')); log('sent');
    await step('rleft'); log('answers'); await step('rpick'); await p.waitForTimeout(3500);
  }),
]);
await b.close();
