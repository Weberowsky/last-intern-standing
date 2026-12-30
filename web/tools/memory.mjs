// Memory of the page during one week, phone at 3x. node web/tools/memory.mjs [url]
import { execFileSync } from 'node:child_process';
import { chromium } from 'playwright-core';
const url = process.argv[2] ?? 'http://localhost:8797/';
const b = await chromium.launch({ channel: 'chrome', headless: true });
const p = await (await b.newContext({ viewport: { width: 390, height: 844 }, deviceScaleFactor: 3 })).newPage(); p.setDefaultTimeout(9000);
p.on('crash', () => console.log('CRASHED')); p.on('pageerror', (e) => console.log('ERROR', e.message));
const cdp = await p.context().newCDPSession(p); await cdp.send('Performance.enable'); await cdp.send('LayerTree.enable');
let layers = []; cdp.on('LayerTree.layerTreeDidChange', (e) => { if (e.layers) layers = e.layers; });
const step = (s) => p.waitForSelector(`[data-step=${s}]`, { timeout: 20000 });
const sys = await b.newBrowserCDPSession();
const rss = async () => { const { processInfo } = await sys.send('SystemInfo.getProcessInfo'); const ids = processInfo.filter((x) => x.type === 'renderer' || x.type === 'GPU').map((x) => x.id); return execFileSync('powershell', ['-NoProfile', '-Command', `Get-Process -Id ${ids.join(',')} | % { [int]($_.PrivateMemorySize64/1MB) }`]).toString().trim().split(/\s+/).join('+'); };
const note = async (n) => { await p.waitForTimeout(250); const m = Object.fromEntries((await cdp.send('Performance.getMetrics')).metrics.map((x) => [x.name, x.value]));
  const drawn = layers.filter((l) => l.drawsContent); console.log(n.padEnd(8), `process ${await rss()} MB, heap ${(m.JSHeapUsedSize / 1e6).toFixed(1)} MB, nodes ${m.Nodes}, layers ${drawn.length}, area ${(drawn.reduce((a, l) => a + l.width * l.height, 0) / 1e6).toFixed(2)} Mpx css`); };
await p.goto(url); await p.locator('.panel .big').click(); await note('fall'); await p.getByRole('button', { name: 'Skip intro' }).click({ timeout: 20000 }).catch(() => {}); await step('mail');
for (let d = 0; d < 3; d++) { await step('pick'); await note('pick' + d); await p.locator('.two button').first().click(); await step('why'); await p.locator('.list button').nth(d % 3).click(); await step('land'); await p.waitForTimeout(500); await note('land' + d); await p.locator('.panel .big').click(); if (d < 2) { await step('clone'); await p.waitForTimeout(300); await p.locator('.panel .big').click(); } }
await step('night'); await note('night'); await p.waitForTimeout(3000); await note('night+3');
console.log(layers.filter((l) => l.drawsContent).map((l) => `${l.width}x${l.height}`).join(' ')); await b.close();
