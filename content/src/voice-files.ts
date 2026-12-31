import type { Reply } from '@lis/core';

// File names of spoken lines, shared by the recorder and the page.
export const voiceSlug = (t: string) => t.toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '').slice(0, 60);
/** Replies are filed by who answers what in which state: two of them may start with the same words. */
export const replyFile = (r: Pick<Reply, 'char' | 'email' | 'settled' | 'fresh'>) => `replies/${r.char}-${r.email}-${r.settled.join('+') || 'calm'}${r.fresh ? `-${r.fresh}` : ''}.mp3`;
/** The message itself, read by whoever sent it. */
export const mailFile = (id: string) => `mail/${id}.mp3`;
export const voiceFile = (char: string, text: string) => `voices/${char}-${voiceSlug(text)}.mp3`;
