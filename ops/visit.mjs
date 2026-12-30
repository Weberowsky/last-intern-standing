// Runs inside boss, against its own API, exactly as a browser would: enter, ask, drop, wait for READY.
//   node visit.mjs COUNT [--stop-at=PHASE]   JUDGE_CODE comes from the environment
const [count = '1', ...rest] = process.argv.slice(2);
const stopAt = rest.find((a) => a.startsWith('--stop-at='))?.slice(10);
const base = 'http://127.0.0.1:8080/api/floor';
const code = process.env.JUDGE_CODE;
const call = async (path, body) => {
  const r = await fetch(base + path, body ? { method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify({ ...body, code }) } : {});
  const j = await r.json(); if (!r.ok) throw new Error(`${path} ${r.status} ${j.error}`); return j;
};
const floor = () => call(`?code=${encodeURIComponent(code)}`);
const runs = [];
for (let i = 0; i < Number(count); i++) {
  const t0 = Date.now(); const at = {}; const mark = (k) => { at[k] ??= Date.now() - t0; };
  const { champion } = await floor();
  const char = champion.char === 'kip' ? 'morrow' : 'kip';
  const { ticket } = await call('/enter', { persona: { char, gen: i + 2, settled: [] } }); mark('entered');
  const a = await call('/ask', { ticket, preset: `real${(i % 5) + 1}` }); mark('answered');
  // Kip shouts. Good enough to steer who wins in every other round; the result below is what boss says.
  const loud = (t) => (t.match(/!/g) ?? []).length;
  const kip = loud(a.left) >= loud(a.right) ? 'L' : 'R';
  const own = char === 'kip' ? kip : kip === 'L' ? 'R' : 'L';
  const lane = i % 2 ? own : own === 'L' ? 'R' : 'L';
  const { id } = await call('/drop', { ticket, lane, reason: ['sorry', 'yes', 'long', 'cold', 'unexplained'][i % 5] });
  const t1 = Date.now();
  for (;;) {
    const p = await call(`/drops/${id}`).catch(() => null);
    if (stopAt && p?.phase === stopAt) { console.log(JSON.stringify({ id, stoppedAt: stopAt })); process.exit(0); }
    if (p?.gone) at.gone ??= Date.now() - t1;
    if (p?.phase === 'READY') { runs.push({ id, winner: p.droppedOwn ? 'champion' : 'challenger', dropToReadyMs: Date.now() - t1, answersMs: at.answered - at.entered, dropTo404Ms: at.gone, replies: a, ...p.drop }); break; }
    if (Date.now() - t1 > 180_000) throw new Error('not ready after 3 minutes');
    await new Promise((r) => setTimeout(r, 100));
  }
}
console.log(JSON.stringify({ runs, floor: await floor(), building: await (await fetch('http://127.0.0.1:8080/api/building')).json() }));
