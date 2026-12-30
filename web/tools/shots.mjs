// Plays the game and photographs every moment. node web/tools/shots.mjs <outdir> [phone|desk|small|all] [url]
import { chromium } from 'playwright-core';
const [out, which = 'all', url = 'http://localhost:5173/'] = process.argv.slice(2);
const sizes = { phone: [390, 844], small: [375, 625], desk: [1280, 800], big: [1920, 960] };
const b = await chromium.launch({ channel: 'chrome', headless: true });
// The intro and the week are two separate visits, side by side, so the whole check stays under a minute.
const run = async (n, part) => {
  const [width, height] = sizes[n], ctx = await b.newContext({ viewport: { width, height } }), p = await ctx.newPage(); p.setDefaultTimeout(5000);
  p.on('console', (m) => m.type() === 'error' && console.log(n, 'console:', m.text())); p.on('pageerror', (e) => console.log(n, 'ERROR', e.message));
  let i = part ? 4 : 0; const shot = async (name) => p.screenshot({ path: `${out}/${n}-${String(i++).padStart(2, '0')}-${name}.png` });
  const step = (s, t = 15000) => p.waitForSelector(`[data-step=${s}]`, { timeout: t });
  await p.goto(url); await p.waitForTimeout(500); if (!part) await shot('test');
  if (part) await p.getByText('Pull the lever').click();
  else {
  await p.getByText('Pull the lever').click(); await p.waitForTimeout(1300); await shot('chairfall');
  await step('testland'); await p.waitForTimeout(700); await shot('chairland');
  await step('wide'); await p.waitForTimeout(2600); await shot('wide'); await ctx.close(); return;
  }
  await p.getByText('Skip intro').click({ timeout: 15000 }); await step('mail'); await p.waitForTimeout(1500); await shot('mail');
  for (let day = 0; day < 3; day++) {
    await step('left'); await p.waitForTimeout(500); if (!day) await shot('left');
    await step('pick'); await p.waitForTimeout(600); await shot('pick' + day);
    await p.locator('.two button').nth(day === 1 ? 1 : 0).click(); await p.waitForTimeout(500); await shot('why' + day);
    await p.locator('.list button').first().click(); await p.waitForTimeout(1900); if (day < 2) await shot('fall' + day);
    await step('land'); await p.waitForTimeout(1500); await shot('land' + day);
    await p.locator('.panel .big').click();
    if (day < 2) { await p.waitForTimeout(1900); await shot('clone' + day); await p.locator('.panel .big').click(); }
  }
  await step('night'); await p.waitForTimeout(1500); await shot('night');
  await p.locator('.panel .link').last().click(); await p.waitForTimeout(1500); await shot('badge');
  await ctx.close();
};
await Promise.all((which === 'all' ? Object.keys(sizes) : which.split(',')).flatMap((n) => [0, 1].map((part) => run(n, part).catch((e) => console.log(n, part, 'FAILED', e.message.split('\n')[0])))));
await b.close();
