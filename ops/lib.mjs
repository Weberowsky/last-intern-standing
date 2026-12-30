// Shared by the scripts in this folder. Everything goes through flyctl and its saved login: no token is read or stored here.
import { execFileSync, spawnSync } from 'node:child_process';
import { existsSync, mkdirSync, readdirSync } from 'node:fs';
import { homedir } from 'node:os';
import { join } from 'node:path';
import { fileURLToPath } from 'node:url';

export const root = fileURLToPath(new URL('..', import.meta.url));
export const out = join(root, 'ops', 'dist');
export const NODE = '/usr/local/share/mise/installs/node/26.10.0/bin/node';   // in the default Sprite image
export const BOSS = 'boss';
export const INTERN = /^intern-[a-z0-9][a-z0-9-]{0,40}$/;
export const sleep = (ms) => new Promise((r) => setTimeout(r, ms));

function findFly() {
  if (process.env.FLYCTL) return process.env.FLYCTL;
  const winget = join(homedir(), 'AppData', 'Local', 'Microsoft', 'WinGet', 'Packages');
  if (existsSync(winget)) for (const d of readdirSync(winget)) if (d.startsWith('Fly-io.flyctl')) return join(winget, d, 'flyctl.exe');
  return 'fly';
}
const FLY = findFly();

export function fly(args, { quiet = true, ok = false } = {}) {
  const r = spawnSync(FLY, args, { encoding: 'utf8', maxBuffer: 1 << 26, stdio: ['ignore', 'pipe', quiet ? 'pipe' : 'inherit'], env: { ...process.env, FLY_NO_PROMPT: '1' } });
  if (r.status !== 0 && !ok) throw new Error(`fly ${args.slice(0, 3).join(' ')} failed: ${(r.stderr || r.stdout || '').trim().slice(-400)}`);
  return r.stdout ?? '';
}
/** Sprites API. Streams answer with several JSON lines; the last one is the result. */
export function api(method, path, body, { ok = false } = {}) {
  const text = fly(['sprites', 'api', path, '-X', method, ...(body === undefined ? [] : ['-H', 'content-type: application/json', '-d', JSON.stringify(body)])], { ok });
  const last = text.trim().split('\n').at(-1) ?? '';
  let json; try { json = JSON.parse(last); } catch { return {}; }
  if (json.type === 'error' || (json.error && !ok)) throw new Error(`${method} ${path}: ${JSON.stringify(json).slice(0, 300)}`);
  return json;
}
export const sprites = () => api('GET', '/v1/sprites').sprites.map((s) => ({ name: s.name, status: s.status }));
export const interns = () => sprites().map((s) => s.name).filter((n) => INTERN.test(n));
export const sprite = (name) => api('GET', `/v1/sprites/${name}`, undefined, { ok: true });
export const run = (name, ...argv) => fly(['sprites', 'exec', '-s', name, '--no-port-forward', '--no-stdin', '--timeout', '9m', '--', ...argv]);
export const push = (name, from, to) => fly(['sprites', 'file', 'push', '-s', name, from, to]);
export const newName = () => `intern-${Math.random().toString(16).slice(2, 10).padEnd(8, '0')}`;

/** The only way these scripts delete anything. */
export function destroyIntern(name) {
  if (!INTERN.test(name)) throw new Error(`refusing to delete ${name}`);
  fly(['sprites', 'destroy', '-s', name, '--yes']);
}

/** One file per server, no node_modules on the Sprites. */
export async function bundle() {
  const { rolldown } = await import('rolldown');
  mkdirSync(out, { recursive: true });
  for (const [input, file] of [['intern/src/server.ts', 'intern.mjs'], ['boss/src/server.ts', 'boss.mjs']]) {
    const b = await rolldown({ input: join(root, input), platform: 'node', logLevel: 'warn' });
    await b.write({ file: join(out, file), format: 'esm', minify: false, codeSplitting: false });
    await b.close();
  }
}

/** A small Sprite. Warm instead of suspended when idle, so that its memory is never saved to its disk. */
export const SIZE = { max_cpus: 1, max_ram_gb: 1, max_disk_gb: 20, idle_timeout_ms: 30_000, auto_idle: 'warm' };

export function internService(env = {}) {
  return {
    description: 'Last Intern Standing: one intern. Only boss may call it.',
    endpoint: { port: 8090, protocol: 'http' }, restart: 'always',
    process: { argv: [NODE, '/home/sprite/intern/intern.mjs'], env: { PORT: '8090', INTERN_DIR: '/home/sprite/intern/disk', ...env } },
  };
}
export function deployIntern(name, env) {
  if (!INTERN.test(name)) throw new Error(`${name} is not an intern`);
  run(name, 'mkdir', '-p', '/home/sprite/intern/disk');
  push(name, join(out, 'intern.mjs'), '/home/sprite/intern/intern.mjs');
  api('PUT', `/v1/sprites/${name}/services/intern`, internService(env));
  fly(['sprites', 'services', 'restart', name, 'intern'], { ok: true });
}
export function createIntern() {
  const name = newName();
  const made = api('POST', '/v1/sprites', { name, labels: ['intern'], config: SIZE });
  if (made.name !== name) throw new Error(`Fly answered with the name ${made.name}, expected ${name}. Look at it before doing anything else.`);
  return name;
}
export const git = (...a) => execFileSync('git', a, { cwd: root, encoding: 'utf8' }).trim();
/** What boss runs with now, including its two access codes. Do not print it. */
export const bossEnv = () => api('GET', `/v1/sprites/${BOSS}/services/http`, undefined, { ok: true }).env ?? {};
