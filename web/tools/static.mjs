// The copy without a server: skip to the real floor must still lead somewhere good.
import { chromium } from 'playwright-core';
const [out, url] = process.argv.slice(2);
const b = await chromium.launch({ channel: 'chrome', headless: true }), p = await b.newPage({ viewport: { width: 1280, height: 800 } }); p.setDefaultTimeout(8000);
p.on('response', (r) => r.status() >= 400 && console.log(r.status(), r.url())); p.on('pageerror', (e) => console.log('ERROR', e.message));
await p.goto(url); await p.getByRole('button', { name: /real floor/i }).click(); await p.waitForTimeout(1200); await p.locator('.panel .big').click(); await p.waitForTimeout(900);
await p.screenshot({ path: `${out}/static-wait.png` });
await p.evaluate(() => document.getElementById('servers').scrollIntoView()); await p.waitForTimeout(900); await p.screenshot({ path: `${out}/static-tour.png` });
await p.goto(url + 'b/redpen-kip/'); await p.waitForTimeout(900); console.log('share page leads to', p.url());
await b.close();
