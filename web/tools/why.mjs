// Reasons, the scroll lock and tapping ahead. node web/tools/why.mjs <outdir> [url]
import { chromium } from 'playwright-core';
const [out, url = 'http://localhost:8797/'] = process.argv.slice(2);
const b = await chromium.launch({ channel: 'chrome', headless: true });
const sizes = { phone: [390, 844], small: [375, 625], desk: [1280, 800] };
await Promise.all(Object.entries(sizes).map(async ([n, [width, height]]) => {
  const p = await (await b.newContext({ viewport: { width, height } })).newPage(); p.setDefaultTimeout(20_000);
  const log = (...a) => console.log(n.padEnd(6), ...a); p.on('pageerror', (e) => log('ERROR', e.message));
  const step = (s) => p.waitForSelector(`[data-step=${s}]`), scroll = async () => { await p.mouse.move(width / 2, height / 3); await p.mouse.wheel(0, 900); await p.waitForTimeout(350); const y = await p.evaluate(() => scrollY); await p.evaluate(() => scrollTo({ top: 0, behavior: 'instant' })); await p.waitForTimeout(80); return y; };
  await p.goto(url); await p.waitForTimeout(500); const before = await scroll();
  await p.getByText('Pull the lever').click(); await p.getByText('Skip intro').click(); await step('mail'); const during = await scroll();
  log('scroll before the game', before, 'during', during);
  const t = Date.now(); for (const s of ['left', 'right', 'pick']) { await p.mouse.click(width / 2, height * (n === 'desk' ? 0.12 : 0.235)); await step(s); } log('tapped through in', Date.now() - t, 'ms');
  await p.locator('.two button').first().click(); await step('why'); await p.waitForTimeout(1500);
  log((await p.locator('.list').innerText()).replace(/\n/g, ' | ')); await p.screenshot({ path: `${out}/why-${n}.png` });
  await p.evaluate(() => lis.skipToReal()); await p.getByRole('button', { name: /Wait, go back/ }).click().catch(() => {});
  // The reasons on the real floor, with answers nobody prepared.
  await p.evaluate(() => { lis.debugJump({ step: 'rwhy', who: 'L', real: { ...lis.state.real, answers: { L: 'Of course! Sorry, I am so sorry! I will bring the van, a rope and my cousin, and we can start at six if you like.', R: 'Too heavy.' } } }); });
  await p.waitForTimeout(1200); log((await p.locator('.list').innerText()).replace(/\n/g, ' | ')); await p.screenshot({ path: `${out}/rwhy-${n}.png` });
  await p.getByText('Something else').click(); log('all:', await p.locator('.list button').count());
}));
await b.close();
