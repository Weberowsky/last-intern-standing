// Opens content/review.html as a file, clicks through it and takes screenshots into the folder given as an argument.
import assert from 'node:assert/strict';
import { writeFileSync } from 'node:fs';
import { chromium } from 'playwright-core';

const out = process.argv[2];
const browser = await chromium.launch({ channel: 'chrome', headless: true });
for (const width of [390, 1280]) {
  const context = await browser.newContext({ viewport: { width, height: width === 390 ? 844 : 800 }, deviceScaleFactor: width === 390 ? 2 : 1 });
  const page = await context.newPage();
  const errors: string[] = [];
  page.on('pageerror', (e) => errors.push(e.message));
  await page.goto(new URL('../review.html', import.meta.url).href);
  assert.equal(await page.locator('.card').count(), 306);
  await page.screenshot({ path: `${out}/review-${width}-top.png` });
  const card = page.locator('.card');
  await card.nth(3).locator('.k').click();
  await card.nth(6).locator('.f').click();
  await card.nth(6).locator('textarea').fill('A better reply.');
  await card.nth(7).locator('.b').click();
  await page.locator('h2').nth(1).scrollIntoViewIfNeeded();
  await page.screenshot({ path: `${out}/review-${width}-marked.png` });
  await page.reload();
  assert.match(await page.locator('#count').innerText(), /^3 z 306/);
  assert.equal(await page.locator('.card').nth(6).locator('textarea').inputValue(), 'A better reply.');
  await page.getByRole('button', { name: 'Tylko nieocenione' }).click();
  assert.equal(await page.locator('.card').count(), 303);
  await page.getByRole('button', { name: 'Tylko nieocenione' }).click();
  await page.getByRole('button', { name: 'Śr 2' }).click();
  assert.equal(await page.locator('.card').count(), 129);
  await page.locator('h2').nth(1).evaluate((e) => e.scrollIntoView());
  await page.screenshot({ path: `${out}/review-${width}-wed.png` });
  await page.getByRole('button', { name: 'Narrator' }).click();
  await page.locator('.card').nth(1).locator('.b').click();
  await page.screenshot({ path: `${out}/review-${width}-narrator.png` });
  await page.getByRole('button', { name: 'Eksportuj zmiany' }).click();
  const json = JSON.parse(await page.locator('#json').inputValue());
  assert.equal(json.kept, 1);
  assert.equal(json.changes.length, 3);
  await page.screenshot({ path: `${out}/review-${width}-export.png` });
  writeFileSync(`${out}/review-${width}.json`, JSON.stringify(json));
  assert.ok(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth), 'the page scrolls sideways');
  assert.deepEqual(errors, []);
  await context.close();
}
await browser.close();
console.log('review.html works at 390 and 1280 px');
