// The whole week with the keyboard only, with reduced motion.
import { chromium } from 'playwright-core';
const [out, url = 'http://localhost:8797/'] = process.argv.slice(2);
const b = await chromium.launch({ channel: 'chrome', headless: true }), p = await (await b.newContext({ viewport: { width: 1280, height: 800 }, reducedMotion: 'reduce' })).newPage(); p.setDefaultTimeout(9000);
p.on('pageerror', (e) => console.log('ERROR', e.message));
const step = (s) => p.waitForSelector(`[data-step=${s}]`); const focus = () => p.evaluate(() => document.activeElement?.textContent);
await p.goto(url); await p.waitForTimeout(300); await p.keyboard.press('Tab'); await p.keyboard.press('Tab'); await p.keyboard.press('Tab'); console.log('focus:', await focus()); await p.keyboard.press('Enter');
await step('mail');
for (let d = 0; d < 3; d++) {
  await step('pick'); await p.keyboard.press(d % 2 ? 'ArrowRight' : 'ArrowLeft'); await step('why'); await p.keyboard.press(String(d + 1)); await step('land'); await p.waitForTimeout(500);
  if (!d) await p.screenshot({ path: `${out}/keys-land.png` }); console.log('focus:', await focus()); await p.keyboard.press('Enter');
  if (d < 2) { await step('clone'); await p.waitForTimeout(300); console.log('focus:', await focus()); await p.keyboard.press('Enter'); }
}
await step('night'); console.log('week finished with the keyboard'); await b.close();
