// How long every step of a game takes when the player answers after THINK ms. Needs MODE=fake. node web/tools/pace.mjs [url] [think] [taps|early|judge]. early: pulls as soon as both replies are there
import { chromium } from 'playwright-core';
const [url = 'http://localhost:8797/', think = '1500', taps] = process.argv.slice(2), T = Number(think);
const b = await chromium.launch({ channel: 'chrome', headless: true, args: ['--mute-audio', '--autoplay-policy=no-user-gesture-required'] });
const p = await b.newPage({ viewport: { width: 1280, height: 800 } }); p.on('pageerror', (e) => console.log('ERROR', e.message));
await p.goto(url); await p.waitForFunction(() => window.lis);
const at = Date.now(), log = []; let last = '', acted = '', from = at;
while (Date.now() - at < 230_000) {
  const s = await p.evaluate(() => ({ s: lis.state.step, d: lis.state.day, t: lis.state.thinking, b: lis.state.both })), key = `${s.d} ${s.s}`;
  if (key !== last) { if (last) log.push([last, Date.now() - from]); last = key; from = Date.now(); }
  if (key !== acted && Date.now() - from > (taps === 'taps' && ['mail', 'left', 'right'].includes(s.s) ? 900 : T)) {
    const act = { test: 'lis.dropChair()', pick: "lis.pull('R')", why: 'lis.giveReason(lis.reasonsNow()[0])', land: 'lis.up()', clone: 'lis.nextDay()', night: 'lis.enterFloor()', wait: 'lis.enterFloor()', ask: "lis.ask('Can you help me move on Sunday?')", rpick: "lis.pullReal('L')", rwhy: "lis.giveRealReason('long')", ...(taps === 'taps' && { mail: 'lis.hurry()', left: 'lis.hurry()', right: 'lis.hurry()' }) }[s.s];
    if (act && !(taps === 'judge' && s.s === 'clone')) { acted = key; await p.evaluate(act); }
  }
  if (['early', 'judge'].includes(taps) && s.b && ['left', 'right'].includes(s.s) && acted !== `${s.d} pull`) { acted = `${s.d} pull`; await p.waitForTimeout(T); await p.evaluate("lis.pull('R')"); }
  if (taps === 'judge' && s.s === 'clone' && acted !== 'thu') { acted = 'thu'; await p.waitForTimeout(T); await p.evaluate('lis.skipToReal()'); }
  if (s.s === 'proof' && Date.now() - from > 3000) { log.push([last, Date.now() - from]); break; }
  await p.waitForTimeout(40);
}
await b.close();
const day = {}; for (const [k, ms] of log) { const d = k[0]; (day[d] ??= []).push(`${k.slice(2)} ${(ms / 1000).toFixed(1)}`); day[d].sum = (day[d].sum ?? 0) + ms; }
for (const [d, x] of Object.entries(day)) console.log(['Mon', 'Tue', 'Wed', 'Thu'][d], `${(x.sum / 1000).toFixed(0)} s:`, x.join(', '));
console.log('whole', (log.reduce((n, x) => n + x[1], 0) / 1000).toFixed(0), 's');
