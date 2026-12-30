// Measures the chair drop on a 4x slower CPU. node web/tools/perf.mjs [url]
import { chromium } from 'playwright-core';
const url = process.argv[2] ?? 'http://localhost:8797/';
const b = await chromium.launch({ channel: 'chrome', headless: false, args: ['--window-position=-2400,0'] });
const p = await (await b.newContext({ viewport: { width: 390, height: 844 }, deviceScaleFactor: 3, isMobile: true })).newPage();
const c = await p.context().newCDPSession(p); await p.goto(url); await p.waitForTimeout(800);
await c.send('Emulation.setCPUThrottlingRate', { rate: 4 });
const ev = []; c.on('Tracing.dataCollected', (e) => ev.push(...e.value));
await c.send('Tracing.start', { categories: 'devtools.timeline,disabled-by-default-devtools.timeline', transferMode: 'ReportEvents' });
const fr = p.evaluate(() => new Promise((r) => { const t = []; const f = (x) => { t.push(x); t.length < 140 ? requestAnimationFrame(f) : r(t); }; requestAnimationFrame(f); }));
await p.getByText('Pull the lever').click(); const t = await fr;
await Promise.all([new Promise((r) => c.once('Tracing.tracingComplete', r)), c.send('Tracing.end')]);
const raw = t.slice(1).map((x, i) => x - t[i]); console.log('slow frames:', raw.map((x, i) => [i, Math.round(x)]).filter((x) => x[1] > 25).join(' | ') || 'none');
const d = [...raw].sort((a, b) => a - b);
const sum = (n) => ev.filter((e) => e.name === n && e.dur).map((e) => e.dur / 1000);
for (const n of ['Paint', 'RasterTask', 'UpdateLayoutTree', 'Layout']) { const x = sum(n).sort((a, b) => b - a); console.log(n.padEnd(18), 'n', x.length, 'max', (x[0] ?? 0).toFixed(1), 'ms  total', x.reduce((a, b) => a + b, 0).toFixed(1)); }
console.log('frame ms: median', d[d.length >> 1].toFixed(1), 'p95', d[Math.floor(d.length * .95)].toFixed(1), 'max', d.at(-1).toFixed(1));
await b.close();
