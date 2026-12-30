/** The owner's private page. Plain HTML so that it can never break the game's build. */
export const deskPage = `<!doctype html><html lang="en"><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><meta name="robots" content="noindex"><title>Morning desk</title>
<style>
body{font:16px/1.45 B612,Verdana,sans-serif;color:#1b2a38;background:#eef3f2;margin:0 auto;padding:24px 16px 64px;max-width:720px}
h1{font-size:24px;margin:0 0 4px}p{margin:0 0 16px}
section{background:#fff;border:2px solid #1b2a38;padding:16px;margin:0 0 16px}
label{display:block;font-weight:700;margin:0 0 4px}input,textarea{box-sizing:border-box;width:100%;font:inherit;color:inherit;padding:10px;border:2px solid #1b2a38;background:#fff;margin:0 0 12px}
textarea{min-height:96px;resize:vertical}button{font:inherit;font-weight:700;color:#1b2a38;background:#ff5a1f;border:2px solid #1b2a38;padding:10px 14px;min-height:44px;margin:0 8px 8px 0;cursor:pointer}
button.q{background:#fff}button:disabled{opacity:.5;cursor:default}:focus-visible{outline:3px solid #0b7f56;outline-offset:2px}
.from{font-weight:700}.text{white-space:pre-wrap;margin:4px 0 12px}.draft{white-space:pre-wrap;background:#ffc930;border:2px solid #1b2a38;padding:12px;margin:0 0 12px}
</style>
<h1>Morning desk</h1><p id="line" role="status"></p>
<section><form id="add"><label for="from">Who is it from?</label><input id="from" maxlength="80" placeholder="A client, my aunt" autocomplete="off">
<label for="text">Message</label><textarea id="text" maxlength="2000" required></textarea><button>Leave it on the desk</button></form></section>
<p><button id="work" class="q" type="button">Draft now, don't wait for 8:00</button></p><div id="list"></div>
<script>
const base=location.pathname.replace(/\\/+$/,'')+'/api/',$=id=>document.getElementById(id);
const call=async(p,b)=>{const r=await fetch(base+p,b===undefined?{}:{method:'POST',headers:{'content-type':'application/json'},body:JSON.stringify(b)});if(!r.ok)throw new Error((await r.json().catch(()=>({}))).error||'failed');return r.json()};
const el=(t,c,x)=>{const e=document.createElement(t);if(c)e.className=c;if(x)e.textContent=x;return e};
const say=t=>{$('line').textContent=t};
const DONE={sent:'Sent as it was.',rewrote:'You rewrote it.',binned:'Binned. We don\\'t talk about it.'};
async function load(){const s=await call('state');say(s.line||'Nothing drafted yet. Paste 3 to 5 messages for the morning.');const l=$('list');l.replaceChildren();
for(const m of s.mail){const b=el('section');b.append(el('div','from',m.sender||'Someone'));if(m.text)b.append(el('div','text',m.text));
if(m.draft)b.append(el('div','draft',m.draft));else if(!m.mark)b.append(el('div','','Waiting for '+s.champion+'.'));
if(m.mark)b.append(el('div','',DONE[m.mark]));else if(m.draft){const c=el('button','','Copy');c.onclick=async()=>{await navigator.clipboard.writeText(m.draft);c.textContent='Copied'};b.append(c);
for(const[k,t]of[['sent','Sent as is'],['rewrote','I rewrote it'],['binned','Bin it']]){const x=el('button','q',t);x.onclick=async()=>{await call('mark',{id:m.id,mark:k});load()};b.append(x)}}
l.append(b)}}
$('add').onsubmit=async e=>{e.preventDefault();try{await call('messages',{sender:$('from').value,text:$('text').value});e.target.reset();await load();$('from').focus()}catch{say('That did not save. Try again.')}};
$('work').onclick=async()=>{$('work').disabled=true;say('Drafting. This takes a few seconds per message.');try{await call('work',{});await load()}catch{say('The champion is busy with a drop. Try again in a minute.')}$('work').disabled=false};
load().catch(()=>say('The desk did not load. Refresh the page.'));
</script></html>`;
