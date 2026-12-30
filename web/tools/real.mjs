// Photographs the real floor. node web/tools/real.mjs <outdir> <phone|small|desk> [url]
import { chromium } from 'playwright-core';
const [out, n = 'phone', url = 'http://localhost:8797/?judge=judge'] = process.argv.slice(2);
const [width, height] = { phone: [390, 844], small: [375, 625], desk: [1280, 800] }[n];
const b = await chromium.launch({ channel: 'chrome', headless: true }), p = await (await b.newContext({ viewport: { width, height } })).newPage();
p.setDefaultTimeout(8000); p.on('pageerror', (e) => console.log('ERROR', e.message));
let i = 0; const shot = (name) => p.screenshot({ path: `${out}/r${n}-${String(i++).padStart(2, '0')}-${name}.png` });
const step = (s, t = 12000) => p.waitForSelector(`[data-step=${s}]`, { timeout: t });
try {
  await p.goto(url); await p.getByText('eal floor', { exact: false }).first().click(); await step('night'); await p.waitForTimeout(1600); await shot('night');
  for (let k = 0; k < 14; k++) { await p.locator('.panel .big').first().click(); await p.waitForTimeout(700); if (await p.locator('[data-step=ask]').count()) break; await shot('wait'); await p.waitForTimeout(3500); }
  await step('ask'); await p.waitForTimeout(500); await shot('ask');
  await p.locator('textarea').fill('Hi! Could you review my 90 page novel by tomorrow? It is about a lamp.'); await shot('typed');
  await p.locator('.panel .big').click(); await p.waitForTimeout(700); await shot('think');
  await step('rpick'); await p.waitForTimeout(3300); await shot('rpick');
  await p.locator('.two button').nth(1).click(); await p.waitForTimeout(600); await shot('rwhy');
  await p.locator('.list button').nth(2).click(); await p.waitForTimeout(1700); await shot('rfall');
  await step('rland'); await p.waitForTimeout(1200); await shot('rland');
  await step('reveal', 20000); await p.waitForTimeout(1300); await shot('reveal');
  await step('proof'); await p.waitForTimeout(1500); await shot('proof');
  await p.locator('.panel .big').click(); await p.waitForTimeout(1400); await shot('badge');
  await p.getByText('Look around').click(); await p.waitForTimeout(1800); await shot('tour'); 
  await p.evaluate(() => document.getElementById('servers').scrollIntoView()); await p.waitForTimeout(1500); await shot('tour2');
  await p.evaluate(() => document.getElementById('basement').scrollIntoView()); await p.waitForTimeout(1500); await shot('tour3');
} catch (e) { console.log('FAILED', e.message.split('\n')[0]); await shot('failed'); }
await b.close();
