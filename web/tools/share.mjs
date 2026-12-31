// Draws the 14 badge previews, the 4 previews for /i/:id and the home preview into web/public/share. Needs a running site.
import { mkdirSync, readFileSync, writeFileSync } from 'node:fs';
import { chromium } from 'playwright-core';
import { REVIEWS } from '../../content/src/index.ts';
const url = process.argv[2] ?? 'http://localhost:8797/';
const b = await chromium.launch({ channel: 'chrome', headless: true }), p = await b.newPage({ viewport: { width: 1200, height: 630 } });
mkdirSync('web/public/share', { recursive: true });
await p.goto(url); await p.waitForTimeout(500);
for (const boss of ['bouncer', 'redpen', 'therapist', 'sentimentalist', 'upgrader', 'movingtarget', 'former']) for (const char of ['kip', 'morrow']) {
  const review = REVIEWS.find((r) => r.boss === boss && r.char === char).text;
  const data = await p.evaluate(async ([boss, char, review]) => { const c = document.createElement('canvas'); await window.lis.drawBadge(c, { boss, review, intern: { char, gen: 3, settled: ['sorry'], fresh: null } }, 'wide'); return c.toDataURL('image/png'); }, [boss, char, review]);
  writeFileSync(`web/public/share/${boss}-${char}.png`, Buffer.from(data.split(',')[1], 'base64'));
}
// For links to one intern. The name and the numbers are in the text next to the picture, so these fit every Kip and every Morrow.
for (const char of ['kip', 'morrow']) for (const [state, line, small] of [['standing', 'Still standing.', 'You could change that.'], ['fell', 'Has left the building.', 'The mattress is fine.']]) {
  const q = await b.newPage({ viewport: { width: 1200, height: 630 } }), down = state === 'fell';
  const font = readFileSync('node_modules/@fontsource/b612/files/b612-latin-700-normal.woff2').toString('base64');
  await q.setContent(`<style>@font-face{font-family:B;src:url(data:font/woff2;base64,${font})}*{box-sizing:border-box}body{margin:0;width:1200px;height:630px;padding:34px;background:#1b2a38;font:700 38px B;color:#1b2a38}main{height:100%;display:grid;grid-template-columns:400px 1fr;background:#eef3f2;border-radius:26px;overflow:hidden}
    .w{position:relative;overflow:hidden;background:${down ? '#5d6b78' : '#bfe3d3'};border-right:7px solid #1b2a38}.w svg{position:absolute;left:50%;bottom:44px;width:282px;height:500px;transform:translateX(-50%) ${down ? 'rotate(-8deg)' : ''}}.w:after{content:"";position:absolute;left:0;right:0;bottom:0;height:44px;border-top:7px solid #1b2a38;background:${down ? 'repeating-linear-gradient(90deg,#fff 0 22px,#cfd8dc 22px 30px)' : 'repeating-linear-gradient(115deg,#ff5a1f 0 30px,#1b2a38 30px 54px)'}}
    div.t{padding:64px 50px;display:flex;flex-direction:column;gap:20px}h1{margin:0;font-size:86px;line-height:1.02;letter-spacing:-2px}b{margin-top:auto;padding:18px 24px;background:#ffc930;border:6px solid #1b2a38;border-radius:12px;font-size:31px;text-align:center}</style>
    <main><div class="w">${readFileSync(`web/src/art/${down && char === 'kip' ? 'kip-panic' : char}.svg`, 'utf8')}</div><div class="t"><h1>${line}</h1><span>${small}</span><b>Two AI interns. One trapdoor.</b></div></main>`);
  await q.waitForTimeout(150); await q.screenshot({ path: `web/public/share/${state}-${char}.png` }); await q.close();
}
await p.getByText('Pull the lever').click(); await p.waitForSelector('[data-step=wide]'); await p.waitForTimeout(2300);
await p.addStyleTag({ content: '.skip,.caption{display:none!important}' }); await p.screenshot({ path: 'web/public/share/home.png' });
await b.close();
