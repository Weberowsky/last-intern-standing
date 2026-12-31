// Three people at one trapdoor: one inside, two in line. Watches the line, the live drop, a prepared message and a missed turn.
// Needs a server with MODE=fake. node web/tools/line.mjs <outdir> [url] [phone|small|desk]
import { chromium } from 'playwright-core';
const [out, url = 'http://localhost:8797/', n = 'phone'] = process.argv.slice(2);
const [width, height] = { phone: [390, 844], small: [375, 625], desk: [1280, 800] }[n];
const b = await chromium.launch({ channel: 'chrome', headless: true });
const t0 = Date.now(), log = (...a) => console.log(((Date.now() - t0) / 1000).toFixed(1).padStart(5), ...a);
const person = async (name) => {
  const p = await (await b.newContext({ viewport: { width, height } })).newPage(); p.setDefaultTimeout(40_000);
  p.on('pageerror', (e) => log(name, 'ERROR', e.message));
  await p.goto(url); await p.getByRole('button', { name: /real floor/i }).click(); await p.waitForSelector('[data-step=night]'); await p.waitForTimeout(500);
  await p.locator('.panel .big').first().click();
  return Object.assign(p, { shot: (s) => p.screenshot({ path: `${out}/line-${n}-${s}.png` }), text: async () => JSON.stringify(await p.locator('.panel').innerText()).slice(0, 230), step: (s) => p.waitForSelector(`[data-step=${s}]`) });
};
const a = await person('A'); await a.step('ask'); log('A is inside');
const c = await person('B'); await c.step('wait'); await c.getByText('You are next').waitFor(); log('B', await c.text()); await c.shot('1-next');
const d = await person('C'); await d.step('wait'); await d.getByText('1 person in front').waitFor(); log('C', await d.text());
await c.locator('textarea').fill('My neighbour wants to borrow my car again.'); await c.shot('2-draft');
await c.getByRole('button', { name: 'Have it ready' }).click(); await c.shot('3-ready');
await a.locator('.presets button').first().click(); await a.step('rpick'); await a.waitForTimeout(2600); log('B sees', await c.text());
await a.locator('.two button').first().click(); await a.locator('.list button').first().click(); log('A pulled');
await c.step('replay'); log('B', await c.text()); await c.step('rland'); await c.waitForTimeout(500); await c.shot('4-live-words');
await c.step('proof'); log('B', await c.text()); await c.shot('5-live-proof');
await c.step('rpick'); log('B went in by itself, message:', await c.locator('.mail, .notice').first().innerText().catch(() => '?')); await c.shot('6-in');
await c.locator('.two button').first().click(); await c.locator('.list button').first().click(); log('B pulled');
await d.getByText('It is your turn').waitFor(); log('C', await d.text(), '| tab:', await d.title()); await d.shot('7-turn');
await d.getByText('You missed your turn').waitFor(); log('C', await d.text()); await d.shot('8-missed');
await d.getByRole('button', { name: /back in line|Go in/ }).click(); await d.waitForTimeout(3500); log('C again', await d.text());
await b.close();
