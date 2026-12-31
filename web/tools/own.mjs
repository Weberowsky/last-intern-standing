// A reason in the player's own words, with and without an answer. node web/tools/own.mjs <outdir> [url]
import { chromium } from 'playwright-core';
const [out, url = 'http://localhost:8797/'] = process.argv.slice(2);
const b = await chromium.launch({ channel: 'chrome', headless: true });
const runs = { phone: [390, 844, null], small: [375, 625, 'broken'], desk: [1280, 800, null], slow: [390, 844, 'slow'] };
await Promise.all(Object.entries(runs).map(async ([n, [width, height, mode]]) => {
  const p = await (await b.newContext({ viewport: { width, height } })).newPage(); p.setDefaultTimeout(25_000);
  const log = (...a) => console.log(n.padEnd(6), ...a), shot = (s) => p.screenshot({ path: `${out}/own-${n}-${s}.png` });
  p.on('pageerror', (e) => log('ERROR', e.message));
  if (mode) await p.route('**/api/practice/own', async (r) => { if (mode === 'broken') return r.fulfill({ status: 502, contentType: 'application/json', body: '{"error":"no-words"}' }); await new Promise((ok) => setTimeout(ok, 7000)); await r.continue(); });
  // Real taps on what is on the screen: Playwright's own click scrolls a locked page when the panel is still moving.
  const tap = async (l) => { await l.waitFor(); let a, b2; do { a = await l.boundingBox(); await p.waitForTimeout(120); b2 = await l.boundingBox(); } while (a.y !== b2.y); if (a.y + a.height > height || a.y < 0) log('OUT OF REACH', await l.innerText()); await p.mouse.click(a.x + a.width / 2, a.y + a.height / 2); };
  const step = (s) => p.waitForSelector(`[data-step=${s}]`), st = (f) => p.evaluate(`(${f})(lis.state)`);
  const skip = async () => { await step('mail'); for (const s of ['left', 'right', 'pick']) { await p.mouse.click(width / 2, height * (n === 'desk' ? 0.12 : 0.2)); await step(s); } };
  await p.goto(url); await tap(p.getByText('Pull the lever')); await tap(p.getByText('Skip intro'));
  for (const [day, why] of [[0, 'it sounds like my dad'], [1, 't']]) {
    await skip(); if (day) { log('day', day + 1, 'replies:', JSON.stringify(await st((s) => [s.replies.L.text, s.replies.R.text, s.replies.L.own, s.replies.R.own]))); await shot(`replies${day}`); }
    await tap(p.locator('.two button').first()); await step('why'); await p.waitForTimeout(1400); if (!day) await shot('why');
    await tap(p.getByText('Say it your way')); await p.waitForTimeout(400);
    if (!day) await shot('form');
    const y = await p.evaluate(() => scrollY); if (y) log('THE PAGE SCROLLED', y);
    const fits = await p.locator('form.own .link').boundingBox(); if (fits.y + fits.height > height) log('FORM CUT OFF', fits.y + fits.height, height);
    await p.keyboard.type(why); await p.keyboard.press('Enter'); await step('land'); await p.waitForTimeout(500);
    const y2 = await p.evaluate(() => scrollY); if (y2) log('THE PAGE STAYED SCROLLED', y2);
    if (!day) { log('landed, thinking:', await st((s) => s.thinking)); await shot('land'); }
    await p.waitForFunction(() => !lis.state.thinking); log('last words:', await st((s) => s.lastWords)); await p.waitForTimeout(2600); log('narrator:', await st((s) => s.say));
    await tap(p.getByText('Go back up')); await step('clone'); await p.waitForTimeout(2300); log('greeting:', await st((s) => s.greeting)); await shot(`clone${day}`);
    await tap(p.getByRole('button', { name: /Start/ }));
  }
  await skip(); log('Wednesday:', JSON.stringify(await st((s) => [s.replies.L.text, s.replies.R.text]))); await tap(p.locator('.two button').last()); await step('why');
  log('offered on Wednesday:', await p.getByText('Say it your way').count(), '| reasons:', await p.locator('.list button').count());
}));
await b.close();
