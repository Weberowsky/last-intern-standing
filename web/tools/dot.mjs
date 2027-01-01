// A second game in which Dot wins: her replies, her fall, her badge and her way through the real floor. Needs MODE=fake.
// node web/tools/dot.mjs <outdir> [url] [phone|small|desk]
import { chromium } from 'playwright-core';
const [out, url = 'http://localhost:8797/', n = 'phone'] = process.argv.slice(2);
const [width, height] = { phone: [390, 844], small: [375, 625], desk: [1280, 800] }[n];
const b = await chromium.launch({ channel: 'chrome', headless: true });
const game = async (name, keepDot) => {
  const p = await (await b.newContext({ viewport: { width, height } })).newPage(); p.setDefaultTimeout(15_000);
  p.on('pageerror', (e) => console.log('ERROR', e.message));
  await p.addInitScript(() => localStorage.setItem('lis-seen', '1'));
  await p.goto(url); await p.getByText('Skip the intro').click(); const shot = (s) => p.screenshot({ path: `${out}/d-${n}-${name}-${s}.png` });
  const pair = () => p.evaluate(() => { const s = window.lis.state.pair; return [s.L.char, s.R.char]; });
  for (let day = 0; day < 3; day++) {
    await p.waitForSelector('[data-step=pick]'); await p.waitForTimeout(day ? 300 : 3800);
    const [l, r] = await pair(), at = l === 'dot' ? 0 : r === 'dot' ? 1 : 0;
    if (day === 0) console.log(name, l, r, '|', await p.evaluate(() => window.lis.state.say));
    await shot(`day${day}`);
    await p.locator('.two button').nth(day ? 0 : keepDot ? 1 - at : at).click(); await p.locator('.list button').nth(day % 2).click();
    await p.waitForSelector('[data-step=land]'); await p.waitForTimeout(2600); if (day === 0) await shot('land'); await p.locator('.panel .big').click();
    if (day < 2) { await p.waitForSelector('[data-step=clone]'); await p.waitForTimeout(2200); await shot(`clone${day}`); await p.locator('.panel .big').click(); }
  }
  await p.waitForSelector('[data-step=night]');
  if (keepDot) {
    await p.waitForTimeout(500); await p.locator('.panel .big').first().click(); await p.waitForSelector('[data-step=ask]');
    await p.locator('.presets button').nth(1).click(); await p.waitForSelector('[data-step=rpick]'); await p.waitForTimeout(900); await shot('real');
    const own = await p.evaluate(() => window.lis.state.real.answers); console.log('real floor:', JSON.stringify(own));
    await p.locator('.two button').nth(/Dot|agenda|spoken|scope/.test(own.L) ? 1 : 0).click(); await p.locator('.list button').first().click();
    await p.waitForSelector('[data-step=proof]', { timeout: 30_000 }); await p.waitForTimeout(1200); await shot('proof');
  }
  await p.evaluate(() => window.lis.toBadge()); await p.waitForTimeout(1500); await shot('badge');
  console.log(name, 'done:', (await p.locator('body').innerText()).match(/(Dot|Kip|Morrow)[ IVX]* reviews? you|See [^\n]+|How you want to sound/g)?.join(' | '));
};
await Promise.all([['keep', true], ['drop', false]].map(([name, k]) => game(name, k).catch((e) => console.log(name, 'FAILED', e.message.split('\n')[0]))));
await b.close();
