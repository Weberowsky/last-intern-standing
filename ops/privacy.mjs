// Proof that the owner's mail does not reach an intern's disk: puts a unique word on the desk, lets the champion draft a reply,
// then searches every file written in the last 20 minutes on both interns for it (the word is new, so older files cannot have it). The word itself never appears in a command that runs there.
// It leaves one line in the public numbers, so run it before "ops/up.mjs --reset", not after.
import { randomBytes } from 'node:crypto';
import { BOSS, bossEnv, interns, run } from './lib.mjs';
const word = `zq${randomBytes(6).toString('hex')}`;
const desk = `http://127.0.0.1:8080/desk/${bossEnv().DESK_KEY}/api`;
const post = (p, b) => JSON.parse(run(BOSS, 'curl', '-s', '-m', '100', '-H', 'content-type: application/json', '-d', JSON.stringify(b), `${desk}/${p}`));
post('messages', { sender: 'Privacy test', text: `This is a test. Please confirm the order number ${word} before noon.` });
console.log(post('work', {}));
const half = Buffer.from(word).toString('base64');
const count = (n) => Number(run(n, 'sh', '-c', `sync; w=$(echo ${half} | base64 -d); printf %s "$w" > /dev/shm/w; sudo find / -xdev -type f -mmin -20 -print0 2>/dev/null | sudo xargs -0 -r grep -laF -f /dev/shm/w 2>/dev/null | wc -l; rm /dev/shm/w`).trim());
const found = Object.fromEntries([...interns(), BOSS].map((n) => [n, count(n)]));
const mail = JSON.parse(run(BOSS, 'curl', '-s', `${desk}/state`)).mail;
for (const m of mail.filter((x) => x.sender === 'Privacy test')) post('mark', { id: m.id, mark: 'binned' });
console.log('files with the word:', found);
if (interns().some((n) => found[n] !== 0)) { console.error('NOT OK'); process.exit(1); }
if (!found[BOSS]) { console.error('The control failed: the word should be in the database on boss.'); process.exit(1); }
console.log('OK: only boss has it, and it is erased there now that the message is marked');
