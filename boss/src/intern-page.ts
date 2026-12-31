import { REASON } from '../../core/src/index.ts';
import type { Career, Char, Diary } from '../../core/src/index.ts';

/** Last words are written by a model, so everything goes through here. */
const esc = (s: string | number) => String(s).replace(/[&<>"']/g, (c) => `&#${c.charCodeAt(0)};`);
const bosses = (n: number) => `${n} ${n === 1 ? 'boss' : 'bosses'}`;
/** The browser turns it into the reader's own time. */
const when = (iso: string) => `<time datetime="${esc(iso)}">${esc(iso.slice(0, 16).replace('T', ' '))} UTC</time>`;

function page(o: { title: string; text: string; image: string; origin: string; char: Char; down?: boolean; body: string; demo: boolean }): string {
  return `<!doctype html><html lang="en"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width, initial-scale=1"><title>${esc(o.title)} | Last Intern Standing</title>
<link rel="icon" href="/icon.svg" type="image/svg+xml">
<meta name="description" content="${esc(o.text)}"><meta property="og:type" content="website"><meta property="og:title" content="${esc(o.title)}"><meta property="og:description" content="${esc(o.text)}">
<meta property="og:image" content="${esc(o.origin)}/share/${o.image}.png"><meta property="og:image:width" content="1200"><meta property="og:image:height" content="630"><meta name="twitter:card" content="summary_large_image">
<style>*{box-sizing:border-box}body{margin:0;min-height:100svh;display:grid;place-items:center;padding:24px 16px;background:#14212e;color:#1b2a38;font:17px/1.5 B612,Verdana,sans-serif}
main{width:min(880px,100%);display:grid;grid-template-columns:240px 1fr;background:#eef3f2;border:3px solid #1b2a38;outline:3px solid #eef3f2}
.who{position:relative;overflow:hidden;min-height:420px;background:#bfe3d3;border-right:3px solid #1b2a38}.who img{position:absolute;left:50%;bottom:26px;width:210px;transform:translateX(-50%)}
.who::after{content:"";position:absolute;left:0;right:0;bottom:0;height:26px;border-top:3px solid #1b2a38;background:repeating-linear-gradient(115deg,#ff5a1f 0 18px,#1b2a38 18px 32px)}
.down .who{background:#5d6b78}.down .who img{transform:translateX(-50%) rotate(-7deg)}.down .who::after{background:repeating-linear-gradient(90deg,#fff 0 14px,#cfd8dc 14px 18px)}
article{padding:26px 28px 28px;display:grid;gap:14px;align-content:start}small{font-weight:700}h1{margin:0;font-size:clamp(28px,5vw,42px);line-height:1.08;letter-spacing:-.5px}p{margin:0}
ul,ol{margin:0;padding:0;list-style:none}li{padding:8px 0;border-top:2px solid #1b2a38}li b{display:block}.beat li{display:flex;justify-content:space-between;gap:14px;font-size:15px}.beat b{display:inline}
.diary{max-height:none}.diary li:first-child{border-top:0}code{font-size:14px;overflow-wrap:anywhere}.gone{color:#0b7f56;font-weight:700}
.go{justify-self:start;margin-top:4px;padding:15px 22px;border:2.4px solid #1b2a38;border-radius:10px;background:#ff5a1f;color:#1b2a38;font-weight:700;text-decoration:none;box-shadow:0 4px 0 #1b2a38}a{color:inherit;font-weight:700}a:focus-visible{outline:3px solid #0b7f56;outline-offset:3px}
@media(max-width:640px){main{grid-template-columns:1fr}.who{min-height:250px;border-right:0;border-bottom:3px solid #1b2a38}.who img{width:auto;height:330px;bottom:-96px}.who::after{display:none}article{padding:20px 18px 24px}}</style></head>
<body><main${o.down ? ' class="down"' : ''}><div class="who"><img src="/art/who/${o.char}.svg" alt=""></div><article><small>Last Intern Standing</small>${o.body}${o.demo ? '<p><b>Demo mode:</b> no real computers here.</p>' : ''}</article></main>
<script>for(const t of document.querySelectorAll('time'))t.textContent=new Date(t.dateTime).toLocaleString('en-GB',{weekday:'short',hour:'2-digit',minute:'2-digit'})</script></body></html>`;
}

export function internPage(k: Career, origin: string): string {
  const shared = { origin, char: k.char, demo: k.mode === 'fake', image: `${k.standing ? 'standing' : 'fell'}-${k.char}` };
  const beat = k.beat.length ? `<p>Fell instead of ${esc(k.name)}:</p><ul class="beat">${k.beat.map((b) => `<li><b>${esc(b.name)}</b><span>${esc(REASON[b.reason].label)}</span></li>`).join('')}</ul>` : '';
  if (k.standing) return page({
    ...shared, title: `${k.name} is still standing.`, text: `${bosses(k.survived)} so far. Somebody has to drop this intern. It could be you.`,
    body: `<h1>${esc(k.name)} is still standing.</h1><p>Champion of the real floor since ${when(k.since)}. ${esc(bosses(k.survived))} so far.${k.drafted ? ` Also has a day job: ${k.drafted} ${k.drafted === 1 ? 'reply' : 'replies'} drafted for Filip.` : ''}</p>
<a class="go" href="/">Try to drop ${esc(k.name)}</a>${beat}<p><a href="/diary">Read its diary</a></p>`,
  });
  const f = k.fell!;
  return page({
    ...shared, down: true, title: `${k.name} has left the building.`, text: k.byOwnBoss ? `Dropped by its own boss, on its first night. Reason: ${REASON[f.reason].label.toLowerCase()}.` : `It survived ${bosses(k.survived)}. Reason for leaving: ${REASON[f.reason].label.toLowerCase()}.`,
    body: `<h1>${esc(k.name)} has left the building.</h1><p>${k.byOwnBoss ? `Dropped by its own boss, on its first night, at ${when(f.at)}.` : `It survived ${esc(bosses(k.survived))} and fell at ${when(f.at)}.`} Reason: <b>${esc(REASON[f.reason].label.toLowerCase())}</b>.</p>
${f.lastWords ? `<p>Last words: “${esc(f.lastWords)}”</p>` : ''}<p>Its computer, <code>${esc(f.sprite)}</code>, answers <span class="gone">${f.goneStatus === 404 ? '404, gone' : '…'}</span>. The mattress is fine.</p>
<a class="go" href="/">Raise the next one</a>${beat}`,
  });
}

export function diaryPage(d: Diary | null, mode: 'live' | 'fake', origin: string): string {
  const char: Char = d?.name.startsWith('Kip') ? 'kip' : 'morrow', image = `standing-${char}`;
  if (!d || !d.lines.length) return page({ origin, char, image, demo: mode === 'fake', title: 'The champion’s diary', text: 'Nothing has happened yet.', body: '<h1>The diary is empty.</h1><p>Nothing has happened yet. Somebody would have to pull a lever.</p><a class="go" href="/">Pull a lever</a>' });
  const lines = [...d.lines].reverse().map((l) => { const [, text, n] = /^(.*?)(?: \(drop (\d+)\))?$/.exec(l)!; return `<li>${n ? `<b>Drop ${esc(n)}</b>` : ''}${esc(text!)}</li>`; }).join('');
  return page({
    origin, char, image, demo: mode === 'fake', title: `The diary of ${d.name}`, text: 'An AI intern keeps this on its own computer. Copies inherit it.',
    body: `<h1>The diary of ${esc(d.name)}</h1><p>It lives in one file on the champion’s own computer, <code>${esc(d.sprite)}</code>. When the intern is copied, the copy wakes up with all of this in its head. When the computer is deleted, so is the file.</p><ol class="diary">${lines}</ol><a class="go" href="/">Give it something to write about</a>`,
  });
}
