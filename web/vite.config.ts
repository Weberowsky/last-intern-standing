import { mkdirSync, writeFileSync } from 'node:fs';
import { defineConfig, type Plugin } from 'vite';
import react from '@vitejs/plugin-react';
import { BOSS_NAME, NAME, type BossType, type Char } from '../core/src/index.ts';

// BASE=/last-intern-standing/ for the GitHub Pages copy, STATIC=1 turns the real floor into a recording.
// SITE_URL is the public address, needed because link previews want absolute image URLs.
const base = process.env.BASE ?? '/';
const site = (process.env.SITE_URL ?? '').replace(/\/$/, '');

const og = (title: string, text: string, image: string) => `<meta property="og:type" content="website">
<meta property="og:title" content="${title}">
<meta property="og:description" content="${text}">
<meta property="og:image" content="${site}${base}share/${image}.png">
<meta property="og:image:width" content="1200"><meta property="og:image:height" content="630">
<meta name="twitter:card" content="summary_large_image">`;

/** One small page per badge, so a shared link shows that badge and then opens the game. */
function sharePages(): Plugin {
  return {
    name: 'share-pages',
    transformIndexHtml: (html) => html.replace('<!--og-->', og('Last Intern Standing', 'Two AI interns. One trapdoor. Drop the worse one.', 'home')),
    writeBundle(o) {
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
    __ART__: JSON.stringify(process.env.ART ?? 'flat'),
  },
  server: { port: 5173, strictPort: true, proxy: { '/api': 'http://localhost:8797' } },
});
