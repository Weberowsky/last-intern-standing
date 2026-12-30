import type { Answers, Building, DropProgress, FloorState, Intern, Lane, RealDrop, Reason, Ticket } from '@lis/core';
import recording from './recording.json' with { type: 'json' };

/** A real drop saved to a file, for the copy that has no server. Null until one has been recorded. */
export const RECORDING = recording as RealDrop | null;

const code = new URLSearchParams(location.search).get('judge') ?? undefined;

async function call<T>(path: string, body?: unknown, ms = 20_000): Promise<T | null> {
  if (__STATIC__) return null;
  try {
    const r = await fetch(`/api${path}`, {
      method: body ? 'POST' : 'GET', signal: AbortSignal.timeout(ms),
      ...(body ? { headers: { 'content-type': 'application/json' }, body: JSON.stringify(body) } : {}),
    });
    return r.ok && r.headers.get('content-type')?.includes('json') ? ((await r.json()) as T) : null;
  } catch { return null; }
}

export const state = () => call<FloorState>('/floor' + (code ? `?code=${encodeURIComponent(code)}` : ''), undefined, 6000);
export const enter = (i: Intern) => call<Ticket>('/floor/enter', { persona: { char: i.char, gen: i.gen, settled: i.settled }, code });
export const ask = (ticket: string, q: { message: string } | { preset: string }) => call<Answers>('/floor/ask', { ticket, ...q }, 40_000);
export const drop = (ticket: string, lane: Lane, reason: Reason) => call<{ id: number }>('/floor/drop', { ticket, lane, reason });
export const progress = (id: number) => call<DropProgress>(`/floor/drops/${id}`, undefined, 8000);
export const building = () => call<Building>('/building', undefined, 8000);
