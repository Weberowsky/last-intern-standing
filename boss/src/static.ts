import { readFile, stat } from 'node:fs/promises';
import { extname, join, resolve, sep } from 'node:path';
import type { Context } from 'hono';

const TYPE: Record<string, string> = {
  '.html': 'text/html; charset=utf-8', '.js': 'text/javascript; charset=utf-8', '.css': 'text/css; charset=utf-8', '.json': 'application/json', '.svg': 'image/svg+xml',
  '.webp': 'image/webp', '.png': 'image/png', '.jpg': 'image/jpeg', '.ico': 'image/x-icon', '.woff2': 'font/woff2', '.woff': 'font/woff', '.mp3': 'audio/mpeg', '.ogg': 'audio/ogg',
  '.wav': 'audio/wav', '.mp4': 'video/mp4', '.webm': 'video/webm', '.txt': 'text/plain; charset=utf-8', '.webmanifest': 'application/manifest+json',
};

/** Serves the built site. Unknown pages get the office's own 404, missing files with an extension a short one. */
export function site(root: string) {
  const base = resolve(root);
  return async (c: Context): Promise<Response> => {
    let path: string;
    try { path = decodeURIComponent(new URL(c.req.url).pathname); } catch { return c.json({ error: 'not-found' }, 404); }
    const wanted = resolve(join(base, path));
    if (wanted !== base && !wanted.startsWith(base + sep)) return c.json({ error: 'not-found' }, 404);
    const real = await stat(wanted).catch(() => null);
    const index = join(wanted, 'index.html');
    const there = real?.isFile() ? wanted : real?.isDirectory() && (await stat(index).catch(() => null))?.isFile() ? index : null;
    const file = there ?? (extname(path) ? null : join(base, '404.html'));
    if (!file) return c.json({ error: 'not-found' }, 404);
    const data = await readFile(file).catch(() => null);
    if (!data) return c.text('The site is not built yet. Run: npm run build', 404);
    return c.body(data as unknown as ArrayBuffer, there ? 200 : 404, {
      'content-type': TYPE[extname(file)] ?? 'application/octet-stream',
      'cache-control': /[\\/]assets[\\/]/.test(file) ? 'public, max-age=31536000, immutable' : extname(file) === '.html' ? 'no-cache' : 'public, max-age=3600',
      'x-content-type-options': 'nosniff',
    });
  };
}
