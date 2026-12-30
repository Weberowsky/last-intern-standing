// File names of spoken lines, shared by the recorder and the page.
export const voiceSlug = (t: string) => t.toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '').slice(0, 60);
export const voiceFile = (char: string, text: string) => `voices/${char}-${voiceSlug(text)}.mp3`;
