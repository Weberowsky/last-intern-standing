// Does anything ever cover the words in a bubble? Plays several weeks fast on small phones. node web/tools/overlap.mjs <outdir> [weeks] [phone] [url]
import { chromium } from 'playwright-core';
const [out, weeks = '2', only = '', url = 'http://localhost:8797/'] = process.argv.slice(2);
const b = await chromium.launch({ channel: 'chrome', headless: true, args: ['--mute-audio'] });
for (const [n, width, height] of [['iphone-chrome', 390, 664], ['small', 360, 640], ['se', 375, 553], ['tall', 390, 844]].filter(([n]) => !only || n === only)) {
  const p = await b.newPage({ viewport: { width, height } }); p.on('pageerror', (e) => console.log('ERROR', e.message)); p.setDefaultTimeout(9000);
  await p.addInitScript(() => localStorage.setItem('lis-seen', '1')); await p.goto(url); await p.waitForFunction(() => window.lis); await p.waitForTimeout(500);
  const first = await p.evaluate(() => lis.getState().step); if (n === 'iphone-chrome') await p.screenshot({ path: `${out}/o-${n}-start.png` });
  let bad = 0, looked = 0, small = 99, worst = 999;
  const look = async (k) => {
    await p.waitForTimeout(k === 'right' ? 350 : 1500);   // the camera needs 1.35 s
    const r = await p.evaluate(() => {
      const s = lis.getState(), box = (e) => e.getBoundingClientRect(), on = (e) => getComputedStyle(e).visibility !== 'hidden' && +getComputedStyle(e).opacity > 0.1;
      const tops = [...document.querySelectorAll('.mail, nav button, .tag')].filter((e) => on(e) && on(e.parentElement)).map(box), dy = (a, c) => Math.min(a.bottom, c.bottom) - Math.max(a.top, c.top), dx = (a, c) => Math.min(a.right, c.right) - Math.max(a.left, c.left);
      return [...document.querySelectorAll('.bubble')].filter((e) => on(e) && !(['why', 'rwhy'].includes(s.step) && e.classList.contains('dim'))).map((e) => { const a = box(e), k = a.width / e.offsetWidth; return { t: e.textContent.slice(0, 30), top: Math.round(a.top), font: +(parseFloat(getComputedStyle(e).fontSize) * k).toFixed(1), hit: tops.some((c) => dy(a, c) > 1 && dx(a, c) > 1) }; });
    });
    for (const x of r) { looked++; small = Math.min(small, x.font); worst = Math.min(worst, x.top); if (x.hit || x.top < 0) { bad++; if (bad < 4) { console.log('COVERED', n, k, JSON.stringify(x)); await p.screenshot({ path: `${out}/o-${n}-bad${bad}.png` }); } } }
  };
  const until = (s) => p.waitForFunction((s) => lis.getState().step === s, s);
  await p.evaluate(() => lis.skipIntro());
  for (let w = 0; w < +weeks; w++) { for (let d = 0; d < 3; d++) {
    await until('mail'); await p.evaluate(() => lis.hurry()); await look('left'); await p.evaluate(() => lis.hurry()); await look('right'); if (w === 0 && d < 2) await p.screenshot({ path: `${out}/o-${n}-${d}.png` });
    await p.evaluate((l) => lis.pull(l), (w + d) % 2 ? 'L' : 'R'); if (w === 0) await look('why'); await p.evaluate((i) => { const r = lis.reasonsNow(); lis.giveReason(r[i % r.length]); }, w + d);
    if (d < 2) { await until('land'); await p.evaluate(() => lis.up()); await until('clone'); await p.evaluate(() => lis.nextDay()); } } await p.evaluate(() => lis.again()); }
  console.log(n, `starts at ${first} | bubbles ${looked}, covered ${bad} | smallest letters ${small} px | highest bubble at ${worst} px`); await p.close();
}
await b.close();
