import type { Reason } from './types.ts';

export const REASONS: readonly Reason[] = ['sorry', 'yes', 'long', 'emailspeak', 'cold', 'unexplained'];

export const REASON: Record<Reason, { label: string; overdone: string; settled: string }> = {
  sorry: { label: 'Too many sorrys', overdone: 'demands an apology from the recipient', settled: 'never apologises' },
  yes: { label: 'Says yes to everything', overdone: 'also refuses things nobody asked for', settled: 'sets one clear limit' },
  long: { label: 'Too long', overdone: 'one word or an abbreviation', settled: 'two sentences at most' },
  emailspeak: { label: 'Email-speak', overdone: 'writes like a text sent at 2 am', settled: 'plain words' },
  cold: { label: 'Too cold', overdone: 'unsettling tenderness', settled: 'one human sentence' },
  unexplained: { label: 'Explains nothing', overdone: 'footnotes and history since 1959', settled: 'gives one reason' },
};
