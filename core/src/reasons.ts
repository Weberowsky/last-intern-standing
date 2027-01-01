import type { Reason } from './types.ts';

export const REASONS: readonly Reason[] = ['sorry', 'yes', 'long', 'emailspeak', 'cold', 'unexplained'];

export const REASON: Record<Reason, { label: string; overdone: string; settled: string; took: string }> = {
  sorry: { label: 'Too many sorrys', overdone: 'demands an apology from the recipient', settled: 'never apologises', took: 'now demands apologies from everyone' },
  yes: { label: 'Says yes to everything', overdone: 'also refuses things nobody asked for', settled: 'sets one clear limit', took: 'now refuses things nobody asked for' },
  long: { label: 'Too long', overdone: 'one word or an abbreviation', settled: 'two sentences at most', took: 'now stops after about one word' },
  emailspeak: { label: 'Email-speak', overdone: 'writes like a text sent at 2 am', settled: 'plain words', took: 'now writes like it is 2 am' },
  cold: { label: 'Too cold', overdone: 'unsettling tenderness', settled: 'one human sentence', took: 'is now far too fond of you' },
  unexplained: { label: 'Explains nothing', overdone: 'footnotes and history since 1959', settled: 'gives one reason', took: 'now explains everything since 1959' },
};

const count = (t: string, re: RegExp) => (t.match(re) ?? []).length;
/** Words of the message itself: no signature, no footnote marks. */
export const wordsIn = (t: string) => t.replace(/\n\n(Kind regards|Best|Regards|Warmly),\n.*$/s, '').replace(/[¹²³]/g, '').split(/\s+/).filter((w) => /[\p{L}\d$]/u.test(w)).length;
const SORRY = /\b(sorry|sry|apolog\w+)\b/gi;
export const JARGON = /kind regards|regards|warmly|best,|circling back|circling|per my previous|per the|as discussed|flagging|loop you in|align|offline|roadmap|out of scope|on hold|under review|for my records|my records|open item|please note|kindly|not approved|unable to|budget|per quarter|not eligible|under audit|confirm receipt|in writing|logged/i;
const YES = /^(yes|sure|of course|absolutely|omg yes|i'm in|count me in|happy to|paid|sent|here's|here you go|ok|okay|no problem|np)\b/i;
export const LONG = 17;

/**
 * What is wrong with this text, for replies nobody could check in advance (the real floor).
 * Only things that are plainly there. An empty answer means: show all six.
 */
export function flawsIn(text: string): Reason[] {
  const n = wordsIn(text), out: Reason[] = [];
  if (count(text, SORRY)) out.push('sorry');
  if (YES.test(text.trim())) out.push('yes');
  if (JARGON.test(text)) out.push('emailspeak');
  if (n >= 30) out.push('long');
  if (n <= 6) out.push('cold', 'unexplained'); else if (/^no\b/i.test(text.trim())) out.push('cold');
  return out;
}

/** The full list for such a reply, without the complaints that are plainly untrue. */
export const possible = (text: string): Reason[] => REASONS.filter((r) => !text.trim() || (r === 'sorry' ? count(text, SORRY) > 0 : r === 'long' ? wordsIn(text) >= 10 : true));

/** The same six complaints, from the other side: how this boss wants their own mail to sound. */
export const STYLE: Record<Reason, { short: string; rule: string }> = {
  sorry: { short: 'No apologies', rule: 'Never apologise. The word "sorry" does not appear.' },
  yes: { short: 'One clear limit', rule: 'Set one clear limit: say what I will not do, or until when I will.' },
  long: { short: 'Two sentences at most', rule: 'Two sentences at most.' },
  emailspeak: { short: 'Plain words', rule: 'Plain words only. No business phrases, no "circling back".' },
  cold: { short: 'One human sentence', rule: 'Include exactly one warm, human sentence.' },
  unexplained: { short: 'One good reason', rule: 'Give exactly one reason, a concrete one.' },
};
/** For any assistant. It asks for brackets because a made-up fact in a real mail is not funny. */
export const styleText = (reasons: Reason[]) => `You draft replies to messages for me. Write in the first person, as me.

How I want to sound:
${reasons.map((r) => `- ${STYLE[r].rule}`).join('\n')}

Always:
- Pick up one concrete detail from the message.
- Answer in the language of the message.
- Do not make up facts or promise anything I have not told you. If something is missing, put it in [brackets].
- Give me only the reply, ready to send.

The message:
`;
/** A reply without the intern's own signature: it goes out under somebody else's name. */
export const toSend = (t: string) => t.replace(/\s*\b(?:kind(?:est)? regards|warm(?:est)? regards|regards|best|warmly|cheers|yours|love)\b[,.]?\s*(?:M\.?|Morrow|Dot|Kip)(?: [IVX]+)?[.!]?\s*$/i, '').trim() || t.trim();

/** The nearest of the six for a complaint in somebody's own words. Only for when nobody better can be asked. */
export function nearest(why: string, flaws: Reason[] = []): Reason {
  const like: [Reason, RegExp][] = [
    ['sorry', /sorr|apolog|grovel/i], ['emailspeak', /email|corporate|formal|jargon|office|robot|\bhr\b/i],
    ['unexplained', /explain|\bwhy\b|unclear|vague|confus|sense/i], ['long', /long|words|short|wall of|ramb|boring/i],
    ['yes', /\byes\b|agree|pushover|doormat|eager|keen|please[sr]|exclam|happy/i], ['cold', /cold|mean|rude|harsh|scar|heart|unfriendly|vibe/i],
  ];
  return like.find(([, re]) => re.test(why))?.[0] ?? flaws[0] ?? 'cold';
}

const NUMBER = ['no', 'one', 'two', 'three', 'four', 'five', 'six'];
const EVIDENCE: Partial<Record<Reason, Partial<Record<Reason, string>>>> = {
  sorry: { sorry: 'it wants one from me', cold: 'it picked a fight' },
  yes: { cold: 'no to everything', unexplained: 'refused things I never asked for' },
  long: { unexplained: 'one word is not an answer', cold: 'one word, no hello', yes: 'one word, far too keen', emailspeak: 'that is a stamp, not a reply' },
  emailspeak: { unexplained: 'I had to read it aloud', cold: 'it could not be bothered' },
  cold: { yes: 'and it is standing very close', unexplained: 'now I have questions' },
  unexplained: { long: 'it has footnotes', emailspeak: 'it reads like a manual' },
};

/** The proof next to a reason, so that every button is about this reply and no other. `fresh` is the correction it overdoes. */
export function evidence(reason: Reason, { text, fresh, proof }: { text: string; fresh?: Reason | null; proof?: Partial<Record<Reason, string>> }): string {
  if (proof?.[reason]) return proof[reason];
  const special = fresh && EVIDENCE[fresh]?.[reason]; if (special) return special;
  const n = wordsIn(text), sorrys = count(text, SORRY);
  switch (reason) {
    case 'sorry': return sorrys > 1 ? `${NUMBER[sorrys] ?? sorrys} in one message` : 'even one was too many';
    case 'yes': return 'it did not even think about it';
    case 'long': return `${n} words`;
    case 'emailspeak': { const said = text.match(JARGON)?.[0].replace(',', '').toLowerCase(); return said ? `who says “${said}”?` : 'people do not talk like this'; }
    case 'cold': return n <= 6 ? `${NUMBER[n]} ${n === 1 ? 'word' : 'words'}, none of them nice` : 'not one kind word';
    case 'unexplained': return n <= 3 ? 'that is not a reason' : 'I know less than before';
  }
}
/** Creepy tenderness never says yes. It just has no limits. */
export const reasonLabel = (reason: Reason, fresh: Reason | null = null) => (reason === 'yes' && fresh === 'cold' ? 'Has no limits' : REASON[reason].label);
