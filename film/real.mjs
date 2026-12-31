// Plays one genuine drop on the private site in a visible-speed browser and keeps every answer of the server with its time.
//   node film/real.mjs [url]      -> film/out/real.json (ignored by git: it holds the message and both replies)
import { writeFileSync } from 'node:fs';
import { chromium } from 'playwright-core';
import { bossEnv } from '../ops/lib.mjs';
const url = process.argv[2] ?? 'http://localhost:8891/', message = process.argv[3] ?? "Hi sweetie, it's Mom. I joined LinkedIn! Can you endorse me for parenting?";
const b = await chromium.launch({ channel: 'chrome', headless: true }), p = await (await b.newContext({ viewport: { width: 1280, height: 720 } })).newPage(), log = []; let t0 = Date.now();
p.on('response', async (r) => { const u = new URL(r.url()); if (!u.pathname.startsWith('/api/')) return; const body = await r.text().catch(() => ''); const q = r.request(), tm = q.timing(); log.push({ at: Date.now() - t0, ms: Math.round(tm.responseEnd), method: q.method(), path: u.pathname, status: r.status(), body }); });
const step = (s, t = 60000) => p.waitForSelector(`[data-step=${s}]`, { timeout: t });
await p.addInitScript(() => localStorage.setItem('lis-mute', '1'));
await p.goto(`${url}?judge=${bossEnv().JUDGE_CODE}`); t0 = Date.now();
await p.getByRole('button', { name: /real floor/i }).click(); await step('night'); await p.waitForTimeout(1500);
await p.evaluate(() => { const s = window.lis.state; window.lis.debugJump({ mine: { char: 'morrow', gen: 3, settled: ['cold', 'long'], fresh: null } }); return s.mine; });
await p.locator('.panel .big').first().click(); await step('ask');
await p.locator('textarea').fill(message); await p.waitForTimeout(400); await p.locator('.panel .big').click();
await step('rpick'); const a = await p.evaluate(() => window.lis.state.real.answers); console.log(JSON.stringify(a, null, 1));
await p.waitForTimeout(1500); const lane = process.argv[4] ?? 'R'; await p.locator('.two button').nth(lane === 'L' ? 0 : 1).click(); await p.waitForTimeout(600);
await p.locator('.list button').nth(Number(process.argv[5] ?? 0)).click(); await step('proof', 90000); await p.waitForTimeout(12000);
console.log(JSON.stringify(await p.evaluate(() => window.lis.state.real.progress), null, 1));
writeFileSync('film/out/real.json', JSON.stringify({ message, lane, mine: { char: 'morrow', gen: 3, settled: ['cold', 'long'], fresh: null }, log }, null, 1)); await b.close();
