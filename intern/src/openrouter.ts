import type { Persona, Reason } from '../../core/src/index.ts';
import type { Provider } from './provider.ts';
import { lastWordsPrompt, MAX_REPLY, replyPrompt, tidy, wrapMessage } from './persona.ts';

const GATEWAY = 'http://sprite.internal/v1/gateway';

interface Options {
  model: string;
  /** Tests pass their own fetch. */
  fetch?: typeof fetch;
  timeoutMs?: number;
}

/**
 * Calls the model through the Sprites connector. There is no key here: the gateway knows which
 * Sprite is calling and adds the credential on the way out.
 */
export function openrouter({ model, fetch: f = fetch, timeoutMs = 20_000 }: Options): Provider {
  let base: string | null = null;

  async function baseUrl(): Promise<string> {
    if (base) return base;
    const res = await f(`${GATEWAY}/list?provider=openrouter`, { signal: AbortSignal.timeout(5000) });
    if (!res.ok) throw new Error('connector-list-failed');
    const list = await res.json() as { connections?: { provider?: string; gateway_base_url?: string }[] };
    const url = list.connections?.find((c) => c.gateway_base_url)?.gateway_base_url;
    if (!url) throw new Error('connector-missing');
    return (base = url.replace(/\/+$/, ''));
  }

  async function chat(system: string, user: string, max: number): Promise<string> {
    const root = await baseUrl();
    // The connector's base may or may not already end with the API version.
    const url = /\/v1$/.test(root) ? `${root}/chat/completions` : `${root}/api/v1/chat/completions`;
    const res = await f(url, {
      method: 'POST',
      headers: { 'content-type': 'application/json' },
      signal: AbortSignal.timeout(timeoutMs),
      body: JSON.stringify({
        model,
        max_tokens: 1000,
        reasoning: { effort: 'low', exclude: true },
        messages: [{ role: 'system', content: system }, { role: 'user', content: user }],
      }),
    });
    if (!res.ok) { if (res.status === 404) base = null; throw new Error(`model-${res.status}`); }
    const out = await res.json() as { choices?: { message?: { content?: string | null } }[] };
    const text = tidy(out.choices?.[0]?.message?.content ?? '', max);
    if (!text) throw new Error('model-empty');
    return text;
  }

  return {
    name: 'openrouter',
    reply: (p: Persona, message: string) => chat(replyPrompt(p), wrapMessage(message), MAX_REPLY),
    lastWords: (p: Persona, reason: Reason) => chat(lastWordsPrompt(p, reason), 'The trapdoor is open. Your last words:', 80),
  };
}
