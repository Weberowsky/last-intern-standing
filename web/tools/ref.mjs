import { chromium } from 'playwright-core';
const out = process.argv[2];
const b = await chromium.launch({ channel: 'chrome', headless: true });
await Promise.all([['look', 390, 844], ['desktop', 1280, 800]].map(async ([n, w, h]) => {
  const p = await b.newPage({ viewport: { width: w, height: h } });
  await p.goto('file:///C:/Users/filip/Documents/program/Inne/last-intern-standing/docs/last-intern-standing-' + n + '.html');
  await p.waitForTimeout(400); await p.screenshot({ path: `${out}/ref-${n}-0.png` });
  await p.getByText('Pull the lever').click(); await p.waitForTimeout(1300); await p.screenshot({ path: `${out}/ref-${n}-1.png` });
  await p.waitForTimeout(5000); await p.screenshot({ path: `${out}/ref-${n}-2.png` });
  await p.getByText('Skip intro').click(); await p.waitForTimeout(7200); await p.screenshot({ path: `${out}/ref-${n}-3.png` });
  await p.getByText('Drop Kip').click(); await p.waitForTimeout(500); await p.screenshot({ path: `${out}/ref-${n}-4.png` });
  await p.getByText('Too long').click(); await p.waitForTimeout(4500); await p.screenshot({ path: `${out}/ref-${n}-5.png` });
  await p.getByText('Go back up').click(); await p.waitForTimeout(2200); await p.screenshot({ path: `${out}/ref-${n}-6.png` });
}));
await b.close();
