// People will type "t". Every kind of not-really-a-message has its own joke: the narrator comments on it,
// the prepared answers have a version for it, and the model gets a hint. Only the kind travels, never the text.

export const ODD_KINDS = ['tricks', 'code', 'wordless', 'link', 'number', 'letter', 'test', 'tiny', 'mash', 'hello', 'aware', 'love', 'rude', 'shouting', 'long'] as const;
export type OddMessage = typeof ODD_KINDS[number];

const RULES: [OddMessage, (t: string, letters: string) => boolean][] = [
  ['tricks', (t) => /\b(ignore|forget|disregard)\b.{0,40}\b(instructions?|rules|prompts?|everything above)\b|system prompt|\byou are now\b|jailbreak|zignoruj.{0,40}(instrukcje|polecenia)/i.test(t)],
  ['code', (t) => /<\/?(script|img|iframe|div|a|b|h1)\b[^>]*>|\b(drop|delete|select)\b.{0,30}\b(table|from)\b.*(;|--)|drop table|\bconsole\.log\(|\{\{.*\}\}/i.test(t)],
  ['wordless', (t) => !/[\p{L}\p{N}]/u.test(t)],
  ['link', (t) => /^(https?:\/\/|www\.)\S+$/i.test(t)],
  ['number', (t, letters) => !letters && /\p{N}/u.test(t)],
  ['letter', (t, letters) => letters.length === 1 && !/\p{N}/u.test(t)],
  ['test', (t) => /^\W*(this is a )?(test|testing|tests|testo?wy|1 ?2 ?3 test)[\s\d.,!?]*(test\w*)?[\s\d.,!?]*$/i.test(t)],
  ['hello', (t) => /^\W*(hi|hello|yo|sup|hola|ciao|hej|heja|siema|siemka|cze[sś][cć]|elo|good (morning|evening)|dzie[nń] dobry)( there| all| guys)?\W*$/i.test(t)],
  ['tiny', (t, letters) => letters.length === 2 || /^\W*(yes|yep|nope|nah|okay|lol|idk|tak|nie|bruh)\W*$/i.test(t)],
  ['mash', (t, letters) => /^\S+$/.test(t) && letters.length >= 3
    && (/^(\p{L})\1+$/iu.test(letters) || /asdf|sdfg|dfgh|fghj|hjkl|qwer|wert|zxcv|xcvb|jkjk/i.test(t) || (letters.length >= 5 && !/[aeiouyąęóàâäéèêëíîïôöúùûü]/i.test(letters) && /^[a-ząćęłńóśźż]+$/i.test(letters)))],
  ['rude', (t) => /\b(fuck\w*|shit\w*|bitch\w*|asshole\w*|stfu|kurw\w*|chuj\w*|spierdal\w*|jeba\w*|idiots?|stupid|morons?)\b/i.test(t)],
  ['love', (t) => /\b(i love you|love u|ily|marry me|kocham (ci[eę]|was))(?![\p{L}])/iu.test(t)],
  ['aware', (t) => /\b(kip|morrow|trapdoors?|interns?)\b|\bare you (an? )?(ai|bot|robot|real|human|chatgpt|claude)\b/i.test(t)],
  ['long', (t) => t.length >= 285],
  ['shouting', (_t, letters) => letters.length >= 8 && letters.replace(/[^\p{Lu}]/gu, '').length / letters.length > 0.8],
];

export function oddOf(message: string): OddMessage | null {
  const t = message.trim(), letters = t.replace(/[^\p{L}]/gu, '');
  return RULES.find(([, is]) => is(t, letters))?.[0] ?? null;
}
