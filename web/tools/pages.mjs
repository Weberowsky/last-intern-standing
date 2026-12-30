// Builds the copy for GitHub Pages: no server, the real floor becomes a recording.
// node web/tools/pages.mjs [outDir] ; SITE_URL=https://user.github.io for link previews
process.env.BASE = '/last-intern-standing/'; process.env.STATIC = '1';
const { build } = await import('vite');
await build({ root: 'web', build: { outDir: process.argv[2] ?? 'dist-pages', emptyOutDir: true }, logLevel: 'warn' });
