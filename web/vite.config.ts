import { copyFileSync, mkdirSync, writeFileSync } from 'node:fs';
import { defineConfig, type Plugin } from 'vite';
import react from '@vitejs/plugin-react';
import { BOSS_NAME, NAME, type BossType, type Char } from '../core/src/index.ts';

// BASE=/last-intern-standing/ for the GitHub Pages copy, STATIC=1 turns the real floor into a recording.
// SITE_URL is the public address, needed because link previews want absolute image URLs.
const base = process.env.BASE ?? '/';
const site = (process.env.SITE_URL ?? 'https://boss-bfj3g.sprites.app').replace(/\/$/, '');

const og = (title: string, text: string, image: string) => `<meta property="og:type" content="website">
<meta property="og:title" content="${title}">
<meta property="og:description" content="${text}">
<meta property="og:image" content="${site}${base}share/${image}.png">
<meta property="og:image:width" content="1200"><meta property="og:image:height" content="630">
<meta name="twitter:card" content="summary_large_image">`;

/** GitHub Pages and boss both serve this for addresses that do not exist. */
const notFound = `<!doctype html><html lang="en"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width, initial-scale=1"><title>404, gone | Last Intern Standing</title>
<link rel="icon" href="${base}icon.svg" type="image/svg+xml">
<style>body{margin:0;min-height:100svh;display:grid;place-content:center;justify-items:center;gap:14px;padding:24px;text-align:center;background:#eef3f2;color:#1b2a38;font:17px/1.4 B612,Verdana,sans-serif}
h1{margin:0;font-size:clamp(34px,9vw,64px);line-height:1.05}p{margin:0;max-width:34em}
svg{width:min(320px,80vw)}a{margin-top:10px;padding:15px 24px;border:2.4px solid #1b2a38;border-radius:12px;background:#ff5a1f;color:#1b2a38;font-weight:700;text-decoration:none;box-shadow:0 4px 0 #1b2a38}
a:focus-visible{outline:3px solid #0b7f56;outline-offset:3px}</style></head><body>
<svg viewBox="0 0 320 120" aria-hidden="true" fill="none" stroke="#1b2a38" stroke-width="3"><path d="M4 24H108M212 24H316"/><path d="M110 24V74M210 24V74" stroke="#ff5a1f" stroke-width="10"/><path d="M138 92h44l-5 20h-34z" fill="#ffc930"/><path d="M148 50v26M160 40v36M172 50v26" stroke-dasharray="7 7"/></svg>
<h1>404, gone.</h1><p>We checked twice. This page was dropped. Reason given: explains nothing.</p><p>It landed on the mattress and is perfectly fine.</p><a href="${base}">Take the lift to the office</a></body></html>\n`;

/** One small page per badge, so a shared link shows that badge and then opens the game. */
function sharePages(): Plugin {
  return {
    name: 'share-pages',
    transformIndexHtml: (html) => html.replace('<!--og-->', og('Last Intern Standing', 'Two AI interns. One trapdoor. Drop the worse one.', 'home')),
    writeBundle(o) {
      writeFileSync(`${o.dir}/404.html`, notFound);
      // For the pages boss writes itself, /i/:id and /diary.
      mkdirSync(`${o.dir}/art/who`, { recursive: true });
      for (const c of Object.keys(NAME)) copyFileSync(new URL(`./src/art/${c}.svg`, import.meta.url), `${o.dir}/art/who/${c}.svg`);
      for (const boss of Object.keys(BOSS_NAME) as BossType[]) for (const char of Object.keys(NAME) as Char[]) {
        const dir = `${o.dir}/b/${boss}-${char}`; mkdirSync(dir, { recursive: true });
        writeFileSync(`${dir}/index.html`, `<!doctype html><html lang="en"><head><meta charset="utf-8"><title>${BOSS_NAME[boss]} | Last Intern Standing</title>
${og(`I am ${BOSS_NAME[boss]}. What kind of boss are you?`, 'Two AI interns. One trapdoor. Drop the worse one.', `${boss}-${char}`)}
<meta http-equiv="refresh" content="0; url=${base}"></head><body><a href="${base}">Last Intern Standing</a></body></html>\n`);
      }
    },
  };
}

export default defineConfig({
  base,
  plugins: [react(), sharePages()],
  define: {
    __STATIC__: JSON.stringify(process.env.STATIC === '1'),
    __ART__: JSON.stringify(process.env.ART ?? 'deep'),
  },
  server: { port: 5173, strictPort: true, proxy: { '/api': 'http://localhost:8797' } },
});
