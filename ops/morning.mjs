// The champion's alarm clock: every day at 8:00 in Warsaw boss wakes up and has the waiting messages drafted.
//   node ops/morning.mjs setup   create it, paused     node ops/morning.mjs on    start the schedule
//   node ops/morning.mjs test    run it once now       node ops/morning.mjs off   pause it
// It lives on boss, not on an intern: copies inherit automations, and then every copy would come to work.
import { api, BOSS, fly, sleep } from './lib.mjs';
const what = process.argv[2] ?? 'show';
const path = `/v1/sprites/${BOSS}/automations/morning`;
if (what === 'setup') {
  fly(['sprites', 'automations', 'create', BOSS, 'morning', '--cron', '0 8 * * *', '--timezone', 'Europe/Warsaw', '--paused', '--exec', '--after', 'sleep_if_woken', '--timeout', '5m',
    '--', '/usr/bin/curl', '-sS', '-m', '280', '-X', 'POST', 'http://127.0.0.1:8081/morning']);
} else if (what === 'on') fly(['sprites', 'automations', 'resume', BOSS, 'morning']);
else if (what === 'off') fly(['sprites', 'automations', 'pause', BOSS, 'morning']);
else if (what === 'test') { fly(['sprites', 'automations', 'run', BOSS, 'morning']); await sleep(15_000); }
const a = api('GET', path, undefined, { ok: true }); const d = a.data ?? a;
console.log(d.name ? { enabled: d.enabled, when: d.when, next: d.next_run_at, last: d.last_run ?? d.last_triggered_at } : 'no alarm yet: node ops/morning.mjs setup');
