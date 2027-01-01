import type { Char } from '../../core/src/index.ts';

const GATEWAY = 'http://sprite.internal/v1/gateway';
/** The same voices as in content/voice.ts, where the recorded lines come from. */
const VOICE: Record<Char, { model: string; expressivity?: number }> = {
  kip: { model: 'flux-jordan-en', expressivity: 1 }, morrow: { model: 'flux-sienna-en', expressivity: -1 }, dot: { model: 'flux-florence-en' },
};
export type Speak = (char: Char, text: string) => Promise<Uint8Array<ArrayBuffer>>;

/** Says a line that was written a moment ago. Through the Sprites connector, so there is no key here either. */
export function deepgram({ fetch: f = fetch, timeoutMs = 7000 }: { fetch?: typeof fetch; timeoutMs?: number } = {}): Speak {
  let root: string | null = null;
  return async (char, text) => {
    if (!root) {
      const res = await f(`${GATEWAY}/list`, { signal: AbortSignal.timeout(4000) });
      if (!res.ok) throw new Error('connector-list-failed');
      const list = await res.json() as { connections?: { gateway_base_url?: string }[] };
      root = list.connections?.find((c) => c.gateway_base_url && /deepgram/i.test(JSON.stringify(c)))?.gateway_base_url?.replace(/\/+$/, '') ?? null;
      if (!root) throw new Error('connector-missing');
    }
    const { model, expressivity } = VOICE[char];
    const q = new URLSearchParams({ model, encoding: 'mp3', ...(expressivity !== undefined && { expressivity: String(expressivity) }) });
    const res = await f(`${root}/v2/speak?${q}`, { method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify({ text }), signal: AbortSignal.timeout(timeoutMs) });
    if (!res.ok) { root = null; throw new Error(`voice-${res.status}`); }
    return new Uint8Array(await res.arrayBuffer());
  };
}

/** The last words of recent drops, said aloud. Kept in memory: after a restart they are captions again. */
export class Voices {
  readonly #speak: Speak | null; readonly #all = new Map<number, Promise<Uint8Array<ArrayBuffer> | null>>();
  constructor(speak: Speak | null) { this.#speak = speak; }
  get on(): boolean { return this.#speak !== null; }
  /** Nobody waits for this: the drop goes on while the voice is being made. */
  say(drop: number, char: Char, text: string): void {
    if (!this.#speak || this.#all.has(drop)) return;
    this.#all.set(drop, this.#speak(char, text).catch(() => null));
    if (this.#all.size > 40) this.#all.delete(this.#all.keys().next().value!);
  }
  get(drop: number): Promise<Uint8Array<ArrayBuffer> | null> | null { return this.#all.get(drop) ?? null; }
}
