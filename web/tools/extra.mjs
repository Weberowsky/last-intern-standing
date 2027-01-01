// The secret ending, the looks, and what is left of an intern afterwards. Needs a server with MODE=fake.
// node web/tools/extra.mjs <outdir> [url] [phone|small|desk]
import { chromium } from 'playwright-core';
const [out, url = 'http://localhost:8797/', n = 'phone'] = process.argv.slice(2);
const [width, height] = { phone: [390, 844], small: [375, 625], desk: [1280, 800] }[n];
const b = await chromium.launch({ channel: 'chrome', headless: true });
const open = async (seen, clock) => {
  const ctx = await b.newContext({ viewport: { width, height } }), p = await ctx.newPage(); p.setDefaultTimeout(12_000);
  p.on('pageerror', (e) => console.log('ERROR', e.message));
  await p.addInitScript((s) => { if (s) localStorage.setItem('lis-seen', '1'); }, seen);
  if (clock) await p.clock.install();
  await p.goto(url); await p.waitForTimeout(300);
  if (seen) await p.getByText('Skip the intro').click();
  return p;
};
const shot = (p, s) => p.screenshot({ path: `${out}/x-${n}-${s}.png` });
const say = async (p) => JSON.stringify(await p.locator('.panel').innerText()).slice(0, 220);
const step = (p, s) => p.waitForSelector(`[data-step=${s}]`);
const run = async (p, to) => { for (let i = 0; i < 140 && !(await p.locator(`[data-step=${to}]`).count()); i++) { await p.clock.runFor(500); await p.waitForTimeout(12); } await step(p, to); };

async function idle() {
  const p = await open(true, true);
  await run(p, 'pick'); await p.waitForTimeout(1500); await run(p, 'bossfall'); await p.clock.resume(); await p.waitForTimeout(1900); await shot(p, 'fall');   // drawings move in real time
  await step(p, 'bossland'); await p.waitForTimeout(2600); await shot(p, 'land-chair'); console.log('idle:', await say(p));
  await p.locator('.panel .big').click(); await step(p, 'pick'); await p.waitForTimeout(1500); await shot(p, 'back'); console.log('back:', await say(p));
}
async function defied() {
  const p = await open(true, true);
  for (let day = 0; day < 3; day++) {
    await run(p, 'pick'); await p.clock.runFor(4500);
    const { L, R, want } = await p.evaluate(() => { const s = window.lis.state; return { L: s.pair.L, R: s.pair.R, want: s.say }; });
    if (day === 0) { console.log('second game:', L.char, R.char, '|', want); if (![L.char, R.char].includes('dot')) console.log('FAILED no Dot'); }
    const line = lines.find((l) => l.text === want); if (!line) console.log('no prediction', want);
    const hit = (i, o) => line.predicts === i.char || (line.predicts === 'older' && i.gen < o.gen) || (line.predicts === 'newer' && i.gen > o.gen);
    const lane = hit(L, R) ? 1 : 0;
    await p.waitForTimeout(700);
    if (day === 0) { await p.locator('.two button').nth(lane).hover(); await p.waitForTimeout(500); await shot(p, 'look'); }
    await p.locator('.two button').nth(lane).evaluate((e) => e.click()); await p.clock.runFor(400);
    if (day === 1) { await p.waitForTimeout(500); await shot(p, 'why'); }
    await p.locator('.list button').first().evaluate((e) => e.click()); await run(p, 'land'); if (day === 2) await p.clock.resume(); await p.locator('.panel .big').evaluate((e) => e.click());
    if (day < 2) { await run(p, 'clone'); await p.clock.runFor(2500); await p.locator('.panel .big').evaluate((e) => e.click()); }
  }
  await step(p, 'bossland'); await p.waitForTimeout(5200); await shot(p, "land-intern"); console.log('defied:', await say(p));
  await p.locator('.panel .big').click(); await step(p, 'night'); await p.waitForTimeout(600); console.log('night:', await say(p));
  await p.evaluate(() => window.lis.toBadge()); await p.waitForTimeout(1200); await shot(p, 'badge-former');
}
async function life() {
  const p = await open(false, false);
  const first = await p.evaluate(() => window.lis.state.pair.L.char + window.lis.state.pair.R.char); if (first !== 'kipmorrow') console.log('FAILED first game is', first);
  await p.getByRole('button', { name: /real floor/i }).click(); await step(p, 'night'); await p.waitForTimeout(400); await p.locator('.panel .big').first().click(); await step(p, 'ask');
  await p.locator('.presets button').first().click(); await step(p, 'rpick'); await p.locator('.two button').first().click(); await p.locator('.list .other').click({ timeout: 1500 }).catch(() => {}); await p.locator('.list button', { hasText: 'Too long' }).click();
  await p.waitForSelector('[data-step=proof]', { timeout: 30_000 }); await p.waitForTimeout(1500); await p.evaluate(() => window.lis.toBadge()); await p.waitForSelector('.follow'); await p.waitForTimeout(700); await shot(p, 'badge');
  const href = await p.locator('.follow').getAttribute('href'); console.log('follow:', await p.locator('.follow').innerText(), href);
  await p.goto(new URL(href, url).href); await p.waitForTimeout(300); await shot(p, 'intern'); console.log('page:', (await p.locator('article').innerText()).replace(/\n+/g, ' | '));
  await p.goto(new URL('/diary', url).href); await p.waitForTimeout(300); await shot(p, 'diary'); console.log('diary:', (await p.locator('ol').innerText()).replace(/\n+/g, ' | '));
  await p.goto(url); await p.waitForTimeout(1500); console.log('returning:', await say(p));
  await p.locator('#servers').scrollIntoViewIfNeeded(); await p.waitForTimeout(900); await p.locator('#servers').screenshot({ path: `${out}/x-${n}-servers.png` });
}
const { NARRATOR: lines } = await import('../../content/src/index.ts');
await Promise.all([idle, defied, life].map((f) => f().catch((e) => console.log(f.name, 'FAILED', e.message.slice(0, 400)))));
await b.close();
