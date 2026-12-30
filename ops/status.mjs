// Who is standing, how deep the copies are, what it has cost. Wakes nobody except boss.
import { api, BOSS, INTERN, run, sprites } from './lib.mjs';
for (const s of sprites()) {
  const x = api('GET', `/v1/sprites/${s.name}`); const l = x.spend_limit;
  console.log(`${s.name.padEnd(18)} ${s.status.padEnd(10)} depth ${x.fork_depth ?? 0}  limit ${l?.amount_cents ? `$${l.amount_cents / 100}` : 'NONE'}${INTERN.test(s.name) || s.name === BOSS ? '' : '  (not ours)'}`);
}
const start = `${new Date().toISOString().slice(0, 7)}-01T00:00:00Z`;
let u; for (const m of [start]) u = api('GET', `/v1/usage?start=${m}&end=${new Date().toISOString()}`, undefined, { ok: true });
const t = (u.usage ?? u.data?.usage ?? [])[0] ?? {};
const gib = 3600 * 1024 ** 3;
const usd = (t.cpu_time_sec ?? 0) / 3600 * 0.0385 + (t.reserved_memory_byte_sec ?? 0) / gib * 0.021875 + (t.hot_storage_byte_sec ?? 0) / gib * 0.000683 + (t.storage_byte_sec ?? 0) / gib * 0.000027 + ((t.storage_write_requests ?? 0) / 1000) * 0.005;
console.log(`this month, all Sprites: about $${usd.toFixed(3)} of $5 (recorded with a few minutes of delay)`);
if (process.argv.includes('--boss')) console.log(run(BOSS, 'sh', '-c', 'curl -s http://127.0.0.1:8080/api/floor'));
