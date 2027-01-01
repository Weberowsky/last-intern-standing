// The judges' way, ending with their own intern dropped or kept: is the ending true? node web/tools/ending.mjs <outdir> <own|champion> [width] [height] [url]
import { chromium } from 'playwright-core';
const [out, fate = 'own', w = '390', h = '844', url = 'http://localhost:8797/?judge=judge'] = process.argv.slice(2);
const b = await chromium.launch({ channel: 'chrome', headless: true, args: ['--mute-audio', '--autoplay-policy=no-user-gesture-required'] });
const p = await b.newPage({ viewport: { width: +w, height: +h } }); p.setDefaultTimeout(20_000); p.on('pageerror', (e) => console.log('ERROR', e.message));
let n = 0; const shot = (k) => p.screenshot({ path: `${out}/e-${fate}-${w}-${n++}-${k}.png` });
const step = (s, d) => p.waitForFunction(([s, d]) => lis.getState().step === s && (d === undefined || lis.getState().day === d), [s, d]);
const ev = (f) => p.evaluate(f), text = () => p.locator('.panel').innerText();
const fits = async (k) => { const r = await p.evaluate(() => { const x = document.querySelector('.panel').getBoundingClientRect(); return [Math.round(x.top), Math.round(x.bottom), innerHeight, document.documentElement.scrollWidth - innerWidth]; }); if (r[1] > r[2] + 1 || r[0] < 60 || r[3] > 0) console.log('FIT?', k, r.join(' ')); };
await p.goto(url); await p.waitForFunction(() => window.lis); await p.waitForTimeout(500); await shot('start'); await fits('start');
await ev(() => lis.dropChair()); await step('mail', 0);
for (let d = 0; d < 2; d++) {
  await ev(() => lis.pull('R')); await ev(() => lis.giveReason(lis.reasonsNow()[0])); await step('land', d); await ev(() => lis.up()); await step('clone', d); await p.waitForTimeout(900);
  console.log(`copy ${d + 1}:`, (await text()).replace(/\s*\n+\s*/g, ' / ')); await shot(`copy${d + 1}`); await fits('clone');
  await p.locator('.panel .big').click(); if (!d) await step('mail', 1);
}
await step('night'); await p.waitForTimeout(700); console.log('night:', (await text()).replace(/\s*\n+\s*/g, ' / ')); await shot('night'); await fits('night');
for (let i = 0; i < 20 && await ev(() => ['night', 'wait'].includes(lis.getState().step)); i++) { await ev(() => lis.enterFloor()); await p.waitForTimeout(1000); }
await step('ask'); await p.waitForTimeout(600); await shot('ask'); await fits('ask');
await ev(() => lis.ask('Can you help me move on Sunday? It is mostly the piano.')); await step('rpick'); await p.waitForTimeout(600); console.log('pick:', (await text()).replace(/\s*\n+\s*/g, ' / ')); await shot('pick'); await fits('pick');
// The demo interns of the two characters write so differently that the test can tell them apart.
const a = await ev(() => lis.getState().real.answers), mine = await ev(() => lis.getState().mine), champ = await ev(() => lis.getState().real.state.champion);
const dropped = mine.char === champ.char ? null : Object.entries(a).find(([, t]) => /sorry|!/i.test(t) === (mine.char === 'kip'))?.[0];
const lane = dropped ? (fate === 'own' ? dropped : dropped === 'L' ? 'R' : 'L') : 'L';
await p.evaluate((l) => lis.pullReal(l), lane); await step('rwhy'); await p.waitForTimeout(300); await shot('why'); await p.locator('.panel .list button').first().click();
await step('reveal'); await p.waitForTimeout(500); console.log('reveal:', (await text()).replace(/\s*\n+\s*/g, ' / '));
await step('proof'); await p.waitForFunction(() => /awake/.test(document.querySelector('.panel').innerText)); await p.waitForTimeout(300); console.log('proof:', (await text()).replace(/\s*\n+\s*/g, ' / ')); await shot('proof'); await fits('proof');
const res = await ev(() => { const s = lis.getState(); return { own: s.real.progress.droppedOwn, sprite: s.real.progress.drop.sprite, name: s.real.progress.drop.name }; });
await ev(() => lis.toBadge()); await p.waitForTimeout(1200); await shot('badge'); console.log('badge:', await p.locator('.badge canvas').getAttribute('aria-label'));
await ev(() => document.querySelector('#servers').scrollIntoView()); await p.waitForTimeout(1200);
const servers = await p.locator('.servers').innerText(), shelf = await p.locator('.shelf').innerText();
console.log('dropped', JSON.stringify(res), '| still in the server room:', servers.includes(res.sprite), '| on the shelf:', shelf.includes(res.sprite));
await ev(() => document.querySelector('#kitchen').scrollIntoView()); await p.waitForTimeout(800); await shot('kitchen'); await b.close();
