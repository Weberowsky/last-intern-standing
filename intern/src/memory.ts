import { appendFileSync, existsSync, mkdirSync, readFileSync, renameSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';
import { internName, REASON } from '../../core/src/index.ts';
import type { Persona, Reason } from '../../core/src/index.ts';
import { cleanPersona, isPersona } from './persona.ts';

const OURS = /^- (I am (Kip|Morrow)( [IVXLCDM]+)?\. (Why do I remember being (Kip|Morrow)( [IVXLCDM]+)?\?|The chair is adjustable\.)|(Kip|Morrow)( [IVXLCDM]+)? went through the floor\. "[A-Za-z -]{1,40}"\. I kept the stapler\. \(drop \d+\))$/;

/**
 * Everything an intern keeps on its disk, and so everything a copy inherits.
 * There is deliberately no method that takes a message: every line below is written by this file.
 */
export class Memory {
  readonly #dir: string;
  readonly #persona: string;
  readonly #diary: string;
  constructor(dir: string) {
    this.#dir = dir; this.#persona = join(dir, 'persona.json'); this.#diary = join(dir, 'diary.md');
    mkdirSync(dir, { recursive: true });
  }
  persona(): Persona | null {
    try { const p: unknown = JSON.parse(readFileSync(this.#persona, 'utf8')); return isPersona(p) ? cleanPersona(p) : null; } catch { return null; }
  }
  diary(): string { return existsSync(this.#diary) ? readFileSync(this.#diary, 'utf8') : ''; }
  /** A blank copy wakes up with somebody else's memories. */
  assign(next: Persona): { was: string | null } {
    const before = this.persona();
    const was = before && internName(before) !== internName(next) ? internName(before) : null;
    const tmp = join(this.#dir, 'persona.tmp');
    writeFileSync(tmp, JSON.stringify(cleanPersona(next)));
    renameSync(tmp, this.#persona);
    this.#write(was ? `I am ${internName(next)}. Why do I remember being ${was}?` : `I am ${internName(next)}. The chair is adjustable.`);
    return { was };
  }
  survived(drop: number, other: Persona, reason: Reason): void {
    if (this.diary().includes(`(drop ${drop})`)) return;
    this.#write(`${internName(other)} went through the floor. "${REASON[reason].label}". I kept the stapler. (drop ${drop})`);
  }
  /** Moving to a new computer. Only lines this file could have written are accepted. */
  moveIn(persona: Persona, diary: string): boolean {
    const lines = diary.split('\n').filter(Boolean);
    if (lines.length > 2000 || !lines.every((l) => OURS.test(l))) return false;
    writeFileSync(this.#persona, JSON.stringify(cleanPersona(persona)));
    writeFileSync(this.#diary, lines.map((l) => `${l}\n`).join(''));
    return true;
  }
  #write(line: string): void { appendFileSync(this.#diary, `- ${line}\n`); }
}
