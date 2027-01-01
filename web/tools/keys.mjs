// The whole week with the keyboard only, with reduced motion; speeches are skipped. node web/tools/keys.mjs [url]
import { chromium } from 'playwright-core';
const b = await chromium.launch({ channel: 'chrome', headless: true, args: ['--mute-audio'] }), p = await (await b.newContext({ viewport: { width: 1280, height: 800 }, reducedMotion: 'reduce' })).newPage(); p.setDefaultTimeout(12000);
p.on('pageerror', (e) => console.log('ERROR', e.message));
await p.goto(process.argv[2] ?? 'http://localhost:8797/'); await p.waitForFunction(() => window.lis);
await p.evaluate(() => { window.log = []; let last; lis.subscribe(() => { const s = lis.getState(), k = s.day + s.step; if (k !== last) { last = k; window.log.push(`${Math.round(performance.now())} ${k}`); } }); });
const st = () => p.evaluate(() => [lis.getState().day, lis.getState().step, document.activeElement?.tagName, document.activeElement?.textContent?.slice(0, 30)].join(' | '));
const until = (s, d) => p.waitForFunction(([s, d]) => lis.getState().step === s && (d === undefined || lis.getState().day === d), [s, d]);
try {
  await p.waitForTimeout(300); for (let i = 0; i < 6 && !/Pull the lever/.test(await st()); i++) await p.keyboard.press('Tab');
  console.log('start:', await st()); await p.keyboard.press('Enter'); await until('mail', 0);
  for (let d = 0; d < 3; d++) {
    await p.evaluate(() => lis.hurry()); await p.waitForTimeout(150); await p.evaluate(() => lis.hurry()); await p.waitForTimeout(150); await p.evaluate(() => lis.hurry());
    await until('pick', d); await p.waitForTimeout(200); await p.keyboard.press(d % 2 ? 'ArrowRight' : 'ArrowLeft'); await until('why', d); console.log('why:', await st());
    await p.keyboard.press(d ? '2' : '1'); await p.waitForTimeout(250); 
    await until('land', d); await p.waitForTimeout(500); console.log('land:', await st()); await p.keyboard.press('Enter');
    if (d < 2) { await until('clone', d); await p.waitForTimeout(300); console.log('clone:', await st()); await p.keyboard.press('Enter'); await until('mail', d + 1); }
  }
  await until('night'); console.log('week finished with the keyboard');
} catch (e) { console.log('STUCK', e.message.split('\n')[0], await st(), (await p.evaluate(() => window.log)).join(', ')); process.exitCode = 1; }
 await b.close();
