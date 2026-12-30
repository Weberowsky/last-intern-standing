// Draws the 12 badge previews and the home preview into web/public/share. Needs a running site.
import { mkdirSync, writeFileSync } from 'node:fs';
import { chromium } from 'playwright-core';
import { REVIEWS } from '../../content/src/index.ts';
const url = process.argv[2] ?? 'http://localhost:8797/';
const b = await chromium.launch({ channel: 'chrome', headless: true }), p = await b.newPage({ viewport: { width: 1200, height: 630 } });
mkdirSync('web/public/share', { recursive: true });
await p.goto(url); await p.waitForTimeout(500);
for (const boss of ['bouncer', 'redpen', 'therapist', 'sentimentalist', 'upgrader', 'movingtarget']) for (const char of ['kip', 'morrow']) {
  const review = REVIEWS.find((r) => r.boss === boss && r.char === char).text;
  const data = await p.evaluate(async ([boss, char, review]) => { const c = document.createElement('canvas'); await window.lis.drawBadge(c, { boss, review, intern: { char, gen: 3, settled: ['sorry'], fresh: null } }, 'wide'); return c.toDataURL('image/png'); }, [boss, char, review]);
  writeFileSync(`web/public/share/${boss}-${char}.png`, Buffer.from(data.split(',')[1], 'base64'));
}
await p.getByText('Pull the lever').click(); await p.waitForSelector('[data-step=wide]'); await p.waitForTimeout(2300);
await p.addStyleTag({ content: '.skip,.caption{display:none!important}' }); await p.screenshot({ path: 'web/public/share/home.png' });
await b.close();
