// What a real visitor sees after typing nonsense: narrator, both replies, and the 404 page. node web/tools/odd.mjs <outdir> [url]
import { chromium } from 'playwright-core';
const [out, url = 'http://localhost:8797/'] = process.argv.slice(2);
const b = await chromium.launch({ channel: 'chrome', headless: true });
const p = await b.newPage({ viewport: { width: 390, height: 844 } }); p.setDefaultTimeout(9000);
p.on('pageerror', (e) => console.log('ERROR', e.message));
const panel = () => p.locator('.panel').innerText();
// Practice floor: poking, changing one's mind.
await p.goto(url); await p.getByText('Pull the lever').click(); await p.getByText('Skip intro').click(); await p.waitForSelector('[data-step=pick]');
await p.mouse.click(105, 470); await p.waitForTimeout(200); console.log('poke:', (await panel()).split('\n').filter(Boolean)[1]);
await p.screenshot({ path: `${out}/o-poke.png` });
await p.locator('.two button').first().click(); await p.getByText('Wait, go back').click(); await p.waitForTimeout(150); console.log('mind:', (await panel()).split('\n').filter(Boolean)[1]);
// Real floor of the demo server, message "t".
await p.getByRole('button', { name: /real floor/i }).click(); await p.waitForSelector('[data-step=night]'); await p.locator('.panel .big').dblclick();
await p.waitForSelector('[data-step=ask]'); await p.locator('textarea').fill('t'); await p.locator('.panel .big').click(); await p.waitForTimeout(1200); console.log('t:', (await panel()).split('\n').filter(Boolean)[1]);
await p.waitForSelector('[data-step=rpick]', { timeout: 15000 }); await p.waitForTimeout(500); await p.screenshot({ path: `${out}/o-t.png` });
console.log(await p.locator('.bubble').evaluateAll((l) => l.filter((x) => getComputedStyle(x).visibility === 'visible').map((x) => x.firstChild.textContent)));
await p.locator('.two button').first().click(); await p.locator('.list button').first().dblclick(); await p.waitForSelector('[data-step=proof]', { timeout: 25000 }); await p.waitForTimeout(500); console.log('proof:', (await panel()).replace(/\n+/g, ' | '));
await p.goto(url + 'nope'); await p.screenshot({ path: `${out}/o-404.png` });
await b.close();
