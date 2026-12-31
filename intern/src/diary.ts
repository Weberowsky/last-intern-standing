import { internName, NAME, REASONS } from '../../core/src/index.ts';
import type { Char, Persona, Reason } from '../../core/src/index.ts';

// The diary is public, so nothing in it may come from a visitor. Every line is one of the sentences below with a name
// and a number filled in, and isOurs() is how both the intern and boss check that.

const SURVIVED: Record<Char, Record<Reason, [string, string]>> = {
  kip: {
    sorry: ['{other} went through the floor for too many sorrys. I nearly said sorry about it. I bit my sleeve!', 'They dropped {other} for being sorry. I am not sorry. I am practising in the mirror!'],
    yes: ['{other} said yes to everything, and then the floor said yes back. I said "maybe" today! Twice!', '{other} is gone for saying yes. Somebody asked me for a pen. I hid!'],
    long: ['{other} is gone. Too long. I will write less! Starting after this sentence, which is the last one, probably!', '{other} wrote too much. I have thrown away my adjectives. I miss them already!'],
    emailspeak: ['{other} hoped the email found them well. It did not. I circled back to nobody!', '{other} fell for email-speak. I talk normal now! Hello! Normal!'],
    cold: ['{other} was too cold. I hugged the printer, to be safe. It jammed!', '{other} is in the basement for being cold. I sent down a blanket and a joke!'],
    unexplained: ['{other} never explained anything. I explain everything now! I explained the lift to the lift!', '{other} gave no reason. I gave eleven. The stapler is mine now, because of reason four!'],
  },
  morrow: {
    sorry: ['{other} is gone. Too many sorrys. It is quieter.', 'They dropped {other} for apologising. I have never had that problem.'],
    yes: ['{other} agreed to everything, including the floor.', '{other} fell for saying yes. I said no to the birthday card. And to the cake.'],
    long: ['{other}. Too long.', '{other} is gone. I could say more. That is how it starts.'],
    emailspeak: ['{other} is no longer in the loop.', '{other} wanted to touch base. The base is five floors down.'],
    cold: ['{other} was too cold. I put a plant on my desk. People relaxed.', '{other} fell for being cold. I smiled at someone today. They asked if I was ill.'],
    unexplained: ['{other} is gone. Nobody said why. That was the reason.', '{other} explained nothing. I am told I should learn from this. I will not say what.'],
  },
  dot: {
    sorry: ['{other} was let go for apologising. I have removed "sorry" from my templates. Forty remain.', '{other} said sorry once too often. I have archived mine.'],
    yes: ['{other} agreed to everything. I have asked the floor for an agenda.', '{other} is gone for saying yes. My own yes is now under review.'],
    long: ['{other} wrote too much. Action item: write less. Details on the next nine pages.', '{other} fell for length. This entry was longer. It has been shortened by a committee.'],
    emailspeak: ['{other} fell for email-speak. I spoke plainly today. It was minuted.', '{other} touched base. I know that base. It has a mattress.'],
    cold: ['{other} was too cold. I have added a smile to my signature. It is looking at me.', '{other} fell for being cold. I said good morning to everyone. It took until four.'],
    unexplained: ['{other} explained nothing. My own reasons are numbered. There are gaps.', '{other} left without giving a reason. I have left mine with Accounting, for safekeeping.'],
  },
};

export const survivedLine = (me: Persona | null, other: Persona, reason: Reason, drop: number) =>
  `${SURVIVED[me?.char ?? 'morrow'][reason][drop % 2]!.replace('{other}', internName(other))} (drop ${drop})`;
export const wakeUpLine = (me: Persona, was: string | null) => (was ? `I am ${internName(me)}. Why do I remember being ${was}?` : `I am ${internName(me)}. The chair is adjustable.`);

const WHO = `(?:${Object.values(NAME).join('|')})(?: [IVXLCDM]+)?`;
const exact = (s: string) => s.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
const OURS = [
  new RegExp(`^I am ${WHO}\\. (?:Why do I remember being ${WHO}\\?|The chair is adjustable\\.)$`),
  // Written by the first version. Copies still carry these lines.
  new RegExp(`^${WHO} went through the floor\\. "[A-Za-z -]{1,40}"\\. I kept the stapler\\. \\(drop \\d+\\)$`),
  ...Object.values(SURVIVED).flatMap((r) => REASONS.flatMap((k) => r[k].map((s) => new RegExp(`^${s.split('{other}').map(exact).join(WHO)} \\(drop \\d+\\)$`)))),
];
export const isOurs = (line: string) => OURS.some((r) => r.test(line));

/** diary.md -> the lines, oldest first. Anything we did not write is left out. */
export const readDiary = (md: string): string[] => md.split('\n').filter((l) => l.startsWith('- ')).map((l) => l.slice(2)).filter(isOurs);
