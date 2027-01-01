// After every drop the complaint turns into a rule. Is the card there, true, and clear of everything else? node web/tools/rules.mjs <outdir> [iphone|se|desk] [url]
import { chromium } from 'playwright-core';
const [out, size = 'iphone', url = 'http://localhost:8797/?judge=judge'] = process.argv.slice(2);
const [width, height] = { iphone: [390, 664], se: [375, 553], desk: [1280, 800] }[size];
const b = await chromium.launch({ channel: 'chrome', headless: true, args: ['--mute-audio', '--autoplay-policy=no-user-gesture-required'] });
const p = await b.newPage({ viewport: { width, height } }); p.setDefaultTimeout(20_000); p.on('pageerror', (e) => console.log('ERROR', e.message));
const ev = (f, a) => p.evaluate(f, a), step = (s) => p.waitForFunction((s) => lis.getState().step === s, s);
const look = async (k) => {
  await p.waitForSelector('.rules'); await p.waitForTimeout(2600); await p.screenshot({ path: `${out}/rules-${size}-${k}.png` });
  console.log(size, k, JSON.stringify(await ev(() => {
    const r = document.querySelector('.rules').getBoundingClientRect(), hit = (e) => { const q = e.getBoundingClientRect(), o = getComputedStyle(e).opacity; return o > 0.1 && q.width && q.left < r.right && q.right > r.left && q.top < r.bottom && q.bottom > r.top; };
    return { text: document.querySelector('.rules').innerText.replace(/\s*\n+\s*/g, ' / '), box: [r.left, r.top, r.right, r.bottom].map(Math.round), inside: r.left >= 0 && r.right <= innerWidth, covers: [...document.querySelectorAll('.bubble, .panel, .days, .tag, .logo, nav')].filter(hit).map((e) => e.className || e.tagName) };
  })));
};
await p.goto(url); await p.waitForFunction(() => window.lis); await p.waitForTimeout(500); await ev(() => lis.dropChair()); await step('mail');
for (let d = 0; d < 2; d++) {
  await ev(() => lis.pull('R')); await ev((i) => lis.giveReason(lis.reasonsNow()[i]), d); await step('land'); await look(`day${d + 1}`); await ev(() => lis.up()); await step('clone'); await p.waitForTimeout(1500);
  if (await p.locator('.rules').count()) console.log('ERROR the card stayed');
  await p.waitForTimeout(900); await p.locator('.panel .big').click(); if (!d) await step('mail');
}
await step('night'); for (let i = 0; i < 20 && await ev(() => ['night', 'wait'].includes(lis.getState().step)); i++) { await ev(() => lis.enterFloor()); await p.waitForTimeout(1000); }
await step('ask'); await ev(() => lis.ask('Can you help me move on Sunday? It is mostly the piano.')); await step('rpick'); await ev(() => lis.pullReal('L')); await step('rwhy'); await p.waitForTimeout(300); await p.locator('.panel .list button').first().click(); await step('rland'); await look('real');
await b.close();
