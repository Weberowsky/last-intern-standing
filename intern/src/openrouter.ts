import { oddOf } from '../../core/src/index.ts';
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
/** One question to the model, as plain text. */
export function connect({ model, fetch: f = fetch, timeoutMs = 20_000 }: Options): (system: string, user: string) => Promise<string> {
  let known: string | null = null;

  /** Fly may offer OpenRouter as its own provider or as a "Custom API" with our name; both count, the paths differ. */
  async function urls(): Promise<string[]> {
    if (known) return [known];
    const res = await f(`${GATEWAY}/list`, { signal: AbortSignal.timeout(5000) });
    if (!res.ok) throw new Error('connector-list-failed');
    const list = await res.json() as { connections?: { gateway_base_url?: string }[] };
    const root = list.connections?.find((c) => c.gateway_base_url && /openrouter/i.test(JSON.stringify(c)))?.gateway_base_url?.replace(/\/+$/, '');
    if (!root) throw new Error('connector-missing');
    return [`${root}/chat/completions`, `${root}/api/v1/chat/completions`, `${root}/v1/chat/completions`];
  }

  return async (system, user) => {
    const ask = (url: string) => f(url, {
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
    let res!: Response;
    for (const url of await urls()) {
      res = await ask(url);
      if (res.ok) known = url;
      if (res.status !== 404) break;
    }
    if (!res.ok) { if (res.status === 404 || res.status === 403) known = null; throw new Error(`model-${res.status}`); }
    const out = await res.json() as { choices?: { message?: { content?: string | null } }[] };
    const text = (out.choices?.[0]?.message?.content ?? '').trim();
    if (!text) throw new Error('model-empty');
    return text;
  };
}

export function openrouter(o: Options): Provider {
  const say = connect(o), chat = async (system: string, user: string, max: number) => tidy(await say(system, user), max);

  return {
    name: 'openrouter',
    reply: (p: Persona, message: string) => chat(replyPrompt(p, oddOf(message)), wrapMessage(message), MAX_REPLY),
    lastWords: (p: Persona, reason: Reason) => chat(lastWordsPrompt(p, reason), 'The trapdoor is open. Your last words:', 80),
  };
}
