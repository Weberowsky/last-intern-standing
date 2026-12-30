// Applies what Filip exported from content/review.html to the data files.
// node content/apply-review.ts review.json        (or pipe the JSON in)
// "fix" replaces the text. "bin" never leaves a hole in the game: a narrator line is removed only when another
// line covers the same moment, everything else stays until rewritten and is listed in content/to-rewrite.json.
import { readFileSync, writeFileSync } from 'node:fs';
import { replyKey } from '@lis/core';

interface Change { id: string; verdict: 'fix' | 'bin'; was: string; text?: string; note?: string }
type Row = Record<string, any>;

const FILES: Record<string, { file: string; id: (r: Row) => string }> = {
  reply: { file: 'replies.json', id: (r) => replyKey(r as Parameters<typeof replyKey>[0]) },
  narrator: { file: 'narrator.json', id: (r) => r.id },
  last: { file: 'last-words.json', id: (r) => `${r.char}|${r.reason}|${r.variant}` },
  greeting: { file: 'greetings.json', id: (r) => `${r.char}|${r.reason}|${r.variant}` },
  review: { file: 'reviews.json', id: (r) => `${r.boss}|${r.char}|${r.variant}` },
};
const at = (f: string) => new URL(f, import.meta.url);

const input = JSON.parse(readFileSync(process.argv[2] ?? 0, 'utf8')) as { review: number; changes: Change[] };
if (input.review !== 1 || !Array.isArray(input.changes)) throw new Error('This is not an export from review.html');

const rewrite: Change[] = [];
let fixed = 0, removed = 0, skipped = 0;
for (const [kind, { file, id }] of Object.entries(FILES)) {
  const changes = input.changes.filter((c) => c.id.startsWith(`${kind}:`));
  if (!changes.length) continue;
  const url = at(`data/${file}`);
  // One record per line, blank lines between blocks: edit lines so the diff stays small.
  let lines = readFileSync(url, 'utf8').split('\n').map((line): string | Row => (/^\s*\{.*\},?\s*$/.test(line) ? JSON.parse(line.trim().replace(/,$/, '')) : line));
  const rows = () => lines.filter((l): l is Row => typeof l !== 'string');
  for (const c of changes) {
    const row = rows().find((r) => `${kind}:${id(r)}` === c.id);
    if (!row || row.text !== c.was) { skipped++; console.log(`SKIPPED, the text has changed since the review: ${c.id}`); continue; }
    if (c.verdict === 'fix' && c.text?.trim()) { row.text = c.text.trim(); fixed++; continue; }
    const same = (r: Row) => r !== row && r.event === row.event && JSON.stringify(r.when ?? {}) === JSON.stringify(row.when ?? {});
    if (kind === 'narrator' && rows().some(same)) { lines = lines.filter((l) => l !== row); removed++; continue; }
    rewrite.push(c);
  }
  const last = rows().at(-1);
  writeFileSync(url, lines.map((l) => (typeof l === 'string' ? l : `  ${JSON.stringify(l)}${l === last ? '' : ','}`)).join('\n'));
}
if (rewrite.length) writeFileSync(at('to-rewrite.json'), JSON.stringify(rewrite, null, 2) + '\n');
console.log(`Fixed ${fixed}, removed ${removed}, to rewrite ${rewrite.length}${rewrite.length ? ' (content/to-rewrite.json)' : ''}, skipped ${skipped}.`);
console.log('Next: node --test content/test/content.test.ts && node content/tools/build-review.ts');
