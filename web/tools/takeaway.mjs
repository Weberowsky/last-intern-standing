// What a visitor takes home: the reply they kept, in Gmail, and their style. node web/tools/takeaway.mjs <outdir> [only] [url]
import { chromium } from 'playwright-core';
const [out, only = '', url = 'http://localhost:8797/?judge=judge'] = process.argv.slice(2);
const b = await chromium.launch({ channel: 'chrome', headless: true, args: ['--mute-audio'] });
for (const [n, width, height] of [['iphone', 390, 664], ['se', 375, 553], ['desk', 1280, 800]].filter(([n]) => !only || n === only)) {
  const ctx = await b.newContext({ viewport: { width, height }, permissions: ['clipboard-read', 'clipboard-write'] }), p = await ctx.newPage(); p.setDefaultTimeout(25_000); p.on('pageerror', (e) => console.log('ERROR', e.message));
  await ctx.route('https://mail.google.com/**', (r) => r.fulfill({ body: 'gmail' }));
  const step = (s) => p.waitForFunction((s) => lis.getState().step === s, s), ev = (f, a) => p.evaluate(f, a);
  await p.goto(url); await p.waitForFunction(() => window.lis); await ev(() => lis.skipIntro());
  for (let d = 0; d < 2; d++) { await step('mail'); await ev(() => lis.pull('L')); await step('why'); await ev(() => lis.giveReason(lis.reasonsNow()[0])); await step('land'); await ev(() => lis.up()); await step('clone'); if (d === 0) await ev(() => lis.nextDay()); }
  await ev(() => lis.skipToReal()); await p.waitForTimeout(500); await p.locator('.panel .big').first().click(); await step('ask');
  await p.waitForTimeout(700); await p.screenshot({ path: `${out}/t-${n}-ask.png` });
  await p.locator('.presets button', { hasText: 'piano' }).click(); await step('rpick'); const { L } = await ev(() => lis.getState().real.answers); await p.locator('.two button').last().click(); await step('rwhy'); await p.locator('.list button').nth(1).click();
  await p.waitForSelector('.gmail'); await p.waitForTimeout(1600); await p.screenshot({ path: `${out}/t-${n}-proof.png` });
  const [g] = await Promise.all([ctx.waitForEvent('page'), p.locator('.gmail').click()]); console.log(n, 'kept:', JSON.stringify(L), '\n  gmail:', decodeURIComponent(g.url()).slice(0, 220)); await g.close();
  await p.bringToFront(); await ev(() => lis.toBadge()); await p.waitForSelector('.sound'); await p.waitForTimeout(1200); await p.locator('.sound button').click(); await p.waitForTimeout(300); console.log('  style:', JSON.stringify(await ev(() => navigator.clipboard.readText())).slice(0, 260));
  await p.screenshot({ path: `${out}/t-${n}-badge.png` }); console.log('  page height', await ev(() => document.querySelector('.badge').scrollHeight), 'of', height); await ctx.close();
}
await b.close();
