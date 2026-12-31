// Runs inside boss. Reads jobs.json next to it: [{ file, model, text, speed, expressivity }], asks Deepgram for each and writes 24 kHz WAV files.
import { existsSync, mkdirSync, readFileSync, writeFileSync } from 'node:fs';
import { dirname, join } from 'node:path';
const here = import.meta.dirname, base = process.env.SPEAK_BASE, todo = JSON.parse(readFileSync(join(here, 'jobs.json'), 'utf8')).filter((j) => !existsSync(join(here, 'wav', j.file)));
console.log(`${todo.length} to record, ${todo.reduce((n, j) => n + j.text.length, 0)} characters`);
let failed = 0;
await Promise.all([1, 2, 3, 4, 5, 6].map(async () => { for (let j = todo.shift(); j; j = todo.shift()) {
  const r = await fetch(`${base}/${j.model.startsWith('flux-') ? 'v2' : 'v1'}/speak?model=${j.model}&encoding=linear16&container=wav&sample_rate=24000${j.speed ? `&speed=${j.speed}` : ''}${j.expressivity ? `&expressivity=${j.expressivity}` : ''}`, { method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify({ text: j.text }) });
  if (r.status === 429 && (j.tries = (j.tries ?? 0) + 1) < 8) { await new Promise((ok) => setTimeout(ok, 3000)); todo.push(j); continue; }
  if (!r.ok) { console.error(r.status, j.file, (await r.text()).slice(0, 200)); failed++; continue; }
  const to = join(here, 'wav', j.file); mkdirSync(dirname(to), { recursive: true }); writeFileSync(to, Buffer.from(await r.arrayBuffer()));
} }));
console.log(failed ? `${failed} failed` : 'done'); process.exit(failed ? 1 : 0);
