// Does the panel with the reasons fit on the screen? node web/tools/fit.mjs <outdir> [url]
import { chromium } from 'playwright-core';
const [out, url = 'http://localhost:8797/'] = process.argv.slice(2);
const b = await chromium.launch({ channel: 'chrome', headless: true });
const sizes = { phone: [390, 844], safari: [390, 664], small: [375, 625], se: [375, 553], desk: [1280, 800], laptop: [1366, 650] };
await Promise.all(Object.entries(sizes).map(async ([n, [width, height]]) => {
  const p = await (await b.newContext({ viewport: { width, height } })).newPage(); p.setDefaultTimeout(15_000);
  await p.goto(url); await p.getByText('Pull the lever').click(); await p.getByText('Skip intro').click(); await p.waitForSelector('[data-step=mail]'); await p.waitForTimeout(600);   // the panel slides in; clicking it too early makes Playwright scroll the page
  await p.locator('.two button').first().click(); await p.waitForSelector('[data-step=why]');
  const low = () => p.evaluate(() => { const l = [...document.querySelectorAll('button')].filter((x) => /Wait, go back/.test(x.textContent))[0]; return [Math.round(l.getBoundingClientRect().bottom), scrollY]; });
  await p.waitForTimeout(700); await p.screenshot({ path: `${out}/fit-${n}.png` }); const a = await low();
  await p.evaluate(() => [...document.querySelectorAll('button')].find((x) => x.textContent === 'Say it your way').click()); await p.waitForTimeout(500);
  await p.screenshot({ path: `${out}/fit-${n}-form.png` }); const c = await low();
  console.log(n.padEnd(7), `height ${height}`, 'reasons end at', a.join(' scroll '), a[0] > height ? 'TOO LOW' : 'ok', '| form ends at', c.join(' scroll '), c[0] > height || c[1] ? 'BAD' : 'ok');
}));
await b.close();
