// Photographs the change of light around the speech bubbles, frame by frame. node web/tools/light.mjs <outdir> [phone|desk] [url]
import { chromium } from 'playwright-core';
const [out, n = 'phone', url = 'http://localhost:8797/'] = process.argv.slice(2);
const [width, height] = { phone: [390, 844], desk: [1280, 800] }[n];
const b = await chromium.launch({ channel: 'chrome', headless: true });
const p = await (await b.newContext({ viewport: { width, height } })).newPage(); p.setDefaultTimeout(20_000);
p.on('pageerror', (e) => console.log('ERROR', e.message));
const clip = n === 'phone' ? { x: 0, y: 150, width: 390, height: 400 } : { x: 415, y: 60, width: 450, height: 540 };
// The animations are paused at an exact moment, because a screenshot takes longer than a frame.
const frames = async (name) => {
  for (const ms of [40, 150, 280, 480]) {
    await p.evaluate((t) => document.getAnimations().forEach((a) => { if (a instanceof CSSTransition) { a.pause(); a.currentTime = t; } }), ms);
    await p.screenshot({ path: `${out}/light-${n}-${name}-${ms}.png`, clip });
  }
  await p.evaluate(() => document.getAnimations().forEach((a) => a instanceof CSSTransition && a.play()));
};
const step = (s) => p.waitForSelector(`[data-step=${s}]`);
await p.goto(url); await p.waitForTimeout(500); await p.getByText('Pull the lever').click(); await p.getByText('Skip intro').click();
await step('left'); await frames('1-left'); await step('right'); await frames('2-right'); await step('pick'); await frames('3-pick');
await p.waitForTimeout(700); await p.locator('.two button').nth(1).click(); await step('why'); await frames('4-why');
await b.close();
