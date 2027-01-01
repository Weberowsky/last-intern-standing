// Builds content/review.html: one file, no server, opened by double click.
// node content/tools/build-review.ts
import { readFileSync, writeFileSync } from 'node:fs';
import { BOSS_NAME, CHARS, NAME, REASON, REASONS, replyKey, type Char, type Email, type NarratorLine, type OddMessage, type Reason, type Reply, type WaitWhy } from '@lis/core';
import { EMAILS, GREETINGS, LAST_WORDS, NARRATOR, REPLIES, REVIEWS, findReply } from '../src/index.ts';

interface Item { id: string; label: string; note?: string; who?: string; text: string; beside?: { who: string; text: string } }
interface Group { title: string; lead?: string; filter: string; mail?: { from: string; text: string }; items: Item[] }

const en = (r: Reason) => `„${REASON[r].label}”`;
const flaws = (r: Reply) => `powody w grze: ${r.flaws.map((f) => REASON[f].label).join(', ')}`;
const DAY: Record<string, string> = { mon: 'Pon', tue: 'Wt', wed: 'Śr' };
const RULE: Record<Reason, string> = { sorry: 'nigdy nie przeprasza', yes: 'stawia jedną granicę', long: 'najwyżej 2 zdania', emailspeak: 'proste słowa', cold: 'jedno ludzkie zdanie', unexplained: 'podaje jeden powód' };

function replyGroups(email: Email): Group[] {
  const base = { filter: email.id, mail: { from: `${DAY[email.when]}: ${email.from}`, text: email.text } };
  const get = (char: Char, settled: Reason[], fresh: Reason | null) => findReply({ char, settled, fresh }, email.id);
  const item = (r: Reply, label: string, who: string, beside?: Item['beside']): Item => ({ id: `reply:${replyKey(r)}`, label, note: flaws(r), who, text: r.text, beside });
  if (email.when === 'mon') {
    const [k, m, o] = CHARS.map((c) => get(c, [], null));
    return [{ ...base, title: 'Kip, Morrow i Dot', items: [
      item(k, 'Kip, oryginał', 'Kip', { who: 'Morrow', text: m.text }),
      item(m, 'Morrow, oryginał', 'Morrow', { who: 'Kip', text: k.text }),
      item(o, 'Dot, oryginał (od drugiej gry)', 'Dot', { who: 'Kip', text: k.text }),
    ] }];
  }
  return CHARS.flatMap((char) => {
    const olders: (Reason | null)[] = email.when === 'tue' ? [null] : [null, ...REASONS];
    return olders.map((rule): Group => {
      const settled = rule ? [rule] : [];
      const old = get(char, settled, null);
      return {
        ...base,
        title: rule ? `${NAME[char]} z zasadą: ${RULE[rule]}` : `${NAME[char]}, oryginał`,
        lead: rule ? `Po poprawce ${en(rule)}, już spokojnie. Pod spodem kopie, każda z nową przesadą.` : 'Pod spodem kopie. Gracz widzi oryginał obok jednej z nich.',
        items: [
          item(old, 'Starszy', NAME[char]),
          ...REASONS.filter((r) => r !== rule).map((r) => item(get(char, settled, r), `Kopia, przesada: ${en(r)}`, `${NAME[char]}, kopia`, { who: `${NAME[char]}, starszy`, text: old.text })),
        ],
      };
    });
  });
}

const EVENT: Partial<Record<NarratorLine['event'], string>> = {
  safety: 'Zrzut krzesła', chairFall: 'Krzesło spada', chairLand: 'Krzesło w piwnicy', intro: 'Intro', introSkipped: 'Pominął intro', returning: 'Wraca do gry',
  dayStart: 'Przychodzi wiadomość', predict: 'Przepowiednia przed wyborem', quickPick: 'Szybki wybór', waiting9: 'Czeka 9 sekund', waiting20: 'Czeka 20 sekund',
  leverPulled: 'Pociągnął dźwignię', reasonGiven: 'Podał powód', ownWords: 'Wpisał własny powód', ownLost: 'Własny powód nie doszedł', fall: 'Spadanie', land: 'Piwnica, po ostatnich słowach', copyArrives: 'Wjeżdża kopia', promoted: 'Po środzie, w windzie',
  muted: 'Wyciszył', unmuted: 'Włączył dźwięk', skipToReal: 'Pominął próby', skipWeek: 'Pominął wtorek i środę', judge: 'Wchodzi juror', floorEnter: 'Prawdziwe piętro: wejście', floorWait: 'Prawdziwe piętro: czekanie', floorAsk: 'Prawdziwe piętro: wpisz wiadomość',
  floorChoose: 'Prawdziwe piętro: wybór', floorDrop: 'Prawdziwe piętro: zrzut', ownDropped: 'Zrzucił swojego', championBeaten: 'Pokonał mistrza', gone: 'Komputer skasowany',
  badge: 'Plakietka', share: 'Udostępnia', rehire: 'Zatrudnia ponownie', end: 'Koniec',
  mindChanged: 'Cofnął dźwignię', poked: 'Kliknął stażystę zamiast dźwigni', away: 'Wrócił z innej karty', awayReal: 'Wrócił z innej karty, prawdziwe piętro', offline: 'Zniknął internet', online: 'Wrócił internet',
  oddMessage: 'Dziwna wiadomość na prawdziwym piętrze', bothSilent: 'Obaj nic nie napisali', oneSilent: 'Jeden nic nie napisał', sameReply: 'Napisali to samo', sameName: 'Obaj nazywają się tak samo',
  floorSlow: 'Zostało 30 sekund na wybór', floorLate: 'Minęło 90 sekund', dropLost: 'Serwer nie potwierdził zrzutu', noLastWords: 'Ostatnie słowa nie doszły', stillThere: 'Kasowanie trwa zbyt długo',
};
const LATE: Partial<Record<string, string>> = { bossFall: 'Tajne zakończenie: zapadnia pod szefem', bossLand: 'Tajne zakończenie: szef w piwnicy', bossBack: 'Tajne zakończenie: powrót na górę' };
const WHY: Record<WaitWhy, string> = {
  busy: 'ktoś jest na piętrze', queue: 'inni czekają w kolejce', beaten: 'ktoś wszedł sekundę wcześniej', resting: 'przerwa po zrzucie', 'daily-limit': 'limit dzienny', 'one-per-day': 'już dziś zrzucił', 'ai-off': 'AI wyłączone',
  desk: 'mistrz pisze Twoje odpowiedzi', replacing: 'brakuje stażysty', copier: 'klonowanie utknęło albo koniec łańcucha klonów', closed: 'serwer nie odpowiada', static: 'kopia bez serwera',
};
const ODD: Record<OddMessage, string> = {
  tricks: 'próbuje oszukać AI', code: 'wkleja kod', wordless: 'same znaki albo emoji', link: 'sam link', number: 'same cyfry', letter: 'jedna litera, np. „t”', test: '„test”', tiny: '„ok”, „no”', mash: '„asdf”',
  hello: 'samo „hi”', aware: 'pisze o stażystach albo pyta, czy są AI', love: 'wyznaje miłość', rude: 'przeklina', shouting: 'WIELKIMI LITERAMI', long: 'prawie 300 znaków',
};
const when = (l: NarratorLine) => {
  const w = l.when ?? {};
  if (l.id.startsWith('lever-early')) return 'gracz pociągnął, zanim narrator powiedział przepowiednię';
  return [
    w.day && { mon: 'poniedziałek', tue: 'wtorek', wed: 'środa' }[w.day], w.char && `spada ${NAME[w.char]}`, w.reason && `powód ${en(w.reason)}`,
    w.sameReason && `${w.sameReason}. raz ten sam powód`, w.obeyed !== undefined && (w.obeyed ? 'gracz posłuchał' : 'gracz zrobił inaczej'), w.mondayDropped && `w poniedziałek spadł(a) ${NAME[w.mondayDropped]}`,
    w.by && { idle: 'gracz długo nie wybiera', defied: 'trzy razy zrobił na przekór' }[w.by], w.company && `w piwnicy czeka ${{ chair: 'krzesło', ...NAME }[w.company]}`, w.cast && 'w grze jest Dot', w.fell && 'szef był w piwnicy', w.mine && { standing: 'stażysta gracza nadal jest mistrzem', fell: 'stażysta gracza spadł' }[w.mine],
    w.times && `${w.times}. raz`, w.why && WHY[w.why], w.message && ODD[w.message],
    l.predicts && `stawia na: ${{ ...NAME, older: 'starszy', newer: 'nowszy' }[l.predicts]}`,
  ].filter(Boolean).join(', ') || 'zawsze';
};

const byChar = (kind: string, list: typeof LAST_WORDS, title: (c: Char, r: Reason) => string): Group[] => CHARS.flatMap((c) => REASONS.map((r) => ({
  title: title(c, r), filter: c,
  items: list.filter((l) => l.char === c && l.reason === r).map((l) => ({ id: `${kind}:${c}|${r}|${l.variant}`, label: `Wersja ${l.variant + 1}`, text: l.text })),
})));
const chars: [string, string][] = CHARS.map((c) => [c, NAME[c]]);
const trials = EMAILS.filter((e) => e.when !== 'real');

const tabs: { id: string; name: string; filters: [string, string][]; groups: Group[] }[] = [
  { id: 'reply', name: 'Odpowiedzi', filters: trials.map((e, i) => [e.id, `${DAY[e.when]} ${i % 2 + 1}`]), groups: trials.flatMap(replyGroups) },
  { id: 'narrator', name: 'Narrator', filters: [], groups: [...new Set(NARRATOR.map((l) => l.event))].map((e) => ({ title: EVENT[e] ?? LATE[e] ?? e, filter: e, items: NARRATOR.filter((l) => l.event === e).map((l) => ({ id: `narrator:${l.id}`, label: when(l), text: l.text })) })) },
  { id: 'last', name: 'Ostatnie słowa', filters: chars, groups: byChar('last', LAST_WORDS, (c, r) => `${NAME[c]} spada za ${en(r)}`) },
  { id: 'greeting', name: 'Powitania', filters: chars, groups: byChar('greeting', GREETINGS, (c, r) => `Kopia ${NAME[c]} po poprawce ${en(r)}`).map((g) => ({ ...g, lead: 'W miejscu {name} gra wstawia imię z numerem, np. Kip II.' })) },
  { id: 'review', name: 'Recenzje szefa', filters: chars, groups: Object.entries(BOSS_NAME).flatMap(([boss, name]) => CHARS.map((c) => ({ title: `${name}, pisze ${NAME[c]}`, filter: c, items: REVIEWS.filter((l) => l.boss === boss && l.char === c).map((l) => ({ id: `review:${boss}|${c}|${l.variant}`, label: `Wersja ${l.variant + 1}`, text: l.text })) }))) },
];

const seen = tabs.map((t) => new Set(t.groups.flatMap((g) => g.items.map((i) => i.id))).size);
if (`${seen}` !== `${[REPLIES, NARRATOR, LAST_WORDS, GREETINGS, REVIEWS].map((l) => l.length)}`) throw new Error(`Missing texts on the page: ${seen}`);

const html = readFileSync(new URL('./review.template.html', import.meta.url), 'utf8')
  .replace('/*DATA*/null', () => JSON.stringify({ tabs }).replaceAll('<', '\\u003c'));
writeFileSync(new URL('../review.html', import.meta.url), html);
console.log(`content/review.html: ${seen.join(' + ')} texts`);
