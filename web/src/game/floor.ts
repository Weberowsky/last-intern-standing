import type { Answers, Building, Career, DropProgress, FloorState, Intern, Lane, OwnRequest, OwnWords, Place, RealDrop, Reason, Ticket } from '@lis/core';
import recording from './recording.json' with { type: 'json' };

/** A real drop saved to a file, for the copy that has no server. Null until one has been recorded. */
export const RECORDING = recording as RealDrop | null;

const code = new URLSearchParams(location.search).get('judge') ?? undefined;
/** Came through the judges' link. The server decides what the code is worth; this only picks the shorter way through the game. */
export const judge = !!code;

/** The short code of the last answer that was not a yes. '' when nothing answered at all. */
export let lastError = '';

async function call<T>(path: string, body?: unknown, ms = 20_000): Promise<T | null> {
  if (__STATIC__) return null;
  try {
    const r = await fetch(`/api${path}`, {
      method: body ? 'POST' : 'GET', signal: AbortSignal.timeout(ms),
      ...(body ? { headers: { 'content-type': 'application/json' }, body: JSON.stringify(body) } : {}),
    });
    const json = r.headers.get('content-type')?.includes('json') ? await r.json() : null;
    if (!r.ok) lastError = String(json?.error ?? '');
    return r.ok ? (json as T | null) : null;
  } catch { lastError = ''; return null; }
}

/** Our place in line. Asking for the state with it is what keeps it. */
let place: string | null = null;
export const inLine = () => place !== null;
export const leaveLine = () => { place = null; };
export async function join() { place = (await call<Place>('/floor/line', { code }, 6000))?.place ?? null; return place !== null; }

export const state = () => {
  const q = new URLSearchParams({ ...(code && { code }), ...(place && { place }) });
  return call<FloorState>(`/floor${q.size ? `?${q}` : ''}`, undefined, 6000);
};
export const enter = (i: Intern) => call<Ticket>('/floor/enter', { persona: { char: i.char, gen: i.gen, settled: i.settled }, code, place: place ?? undefined });
export const ask = (ticket: string, q: { message: string } | { preset: string }) => call<Answers>('/floor/ask', { ticket, ...q }, 40_000);
export const drop = (ticket: string, lane: Lane, reason: Reason) => call<{ id: number }>('/floor/drop', { ticket, lane, reason });
/** A reason in the player's own words, for the practice floors. Null when nothing came back; the game goes on without it. */
export const own = (q: OwnRequest) => call<OwnWords>('/practice/own', q, 14_000);
export const progress = (id: number) => call<DropProgress>(`/floor/drops/${id}`, undefined, 8000);
/** The last words, said aloud. Ask right after the drop: the answer comes when somebody has said them. Null: read the caption. */
export async function voice(id: number): Promise<ArrayBuffer | null> {
  if (__STATIC__) return null;
  try { const r = await fetch(`/api/floor/drops/${id}/voice`, { signal: AbortSignal.timeout(20_000) }); return r.status === 200 ? await r.arrayBuffer() : null; } catch { return null; }
}
export const career = (id: number) => call<Career>(`/interns/${id}`, undefined, 3000);
export const building = () => call<Building>('/building', undefined, 8000);
