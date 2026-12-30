import { Hono } from 'hono';
import { cannedLastWords } from './canned.ts';
import type { Memory } from './memory.ts';
import { cleanPersona, isPersona, isReason } from './persona.ts';
import type { Provider } from './provider.ts';

export const MAX_MESSAGE = 2000;

/** Only the Sprite labelled `boss` can reach this, through a service grant. */
export function internApp(memory: Memory, provider: Provider): Hono {
  const app = new Hono();
  app.onError((_e, c) => c.json({ error: 'internal' }, 500));
  app.notFound((c) => c.json({ error: 'not-found' }, 404));

  app.get('/health', (c) => c.json({ ok: true, provider: provider.name, persona: memory.persona(), diaryLines: memory.diary().split('\n').filter(Boolean).length }));

  app.post('/assign', async (c) => {
    const body = await c.req.json().catch(() => null) as { persona?: unknown } | null;
    if (!isPersona(body?.persona)) return c.json({ error: 'bad-persona' }, 400);
    return c.json({ ok: true, ...memory.assign(body.persona) });
  });

  // Used for players and for the owner's morning mail. The text goes to the model and nowhere else.
  app.post('/reply', async (c) => {
    const body = await c.req.json().catch(() => null) as { message?: unknown } | null;
    const persona = memory.persona();
    if (!persona) return c.json({ error: 'no-persona' }, 409);
    if (typeof body?.message !== 'string' || !body.message.trim() || body.message.length > MAX_MESSAGE) return c.json({ error: 'bad-message' }, 400);
    try { return c.json({ text: await provider.reply(persona, body.message) }); }
    catch (e) { return c.json({ error: code(e) }, 502); }
  });

  app.post('/last-words', async (c) => {
    const body = await c.req.json().catch(() => null) as { reason?: unknown } | null;
    const persona = memory.persona();
    if (!persona) return c.json({ error: 'no-persona' }, 409);
    if (!isReason(body?.reason)) return c.json({ error: 'bad-reason' }, 400);
    const text = await provider.lastWords(persona, body.reason).catch(() => cannedLastWords(persona, body.reason as never));
    return c.json({ text });
  });

  app.get('/memory', (c) => c.json({ persona: memory.persona(), diary: memory.diary() }));
  app.post('/memory', async (c) => {
    const body = await c.req.json().catch(() => null) as { persona?: unknown; diary?: unknown } | null;
    if (!isPersona(body?.persona) || typeof body.diary !== 'string' || !memory.moveIn(body.persona, body.diary)) return c.json({ error: 'bad-memory' }, 400);
    return c.json({ ok: true });
  });

  app.post('/survived', async (c) => {
    const body = await c.req.json().catch(() => null) as { drop?: unknown; other?: unknown; reason?: unknown } | null;
    if (!Number.isInteger(body?.drop) || !isPersona(body?.other) || !isReason(body?.reason)) return c.json({ error: 'bad-drop' }, 400);
    memory.survived(body!.drop as number, cleanPersona(body.other), body.reason);
    return c.json({ ok: true });
  });
  return app;
}

/** Our own short codes only. Anything else could quote the message back. */
const code = (e: unknown) => (e instanceof Error && /^(model-(\d{3}|empty)|connector-[a-z-]+)$/.test(e.message) ? e.message : 'model-failed');
