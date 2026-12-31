import { appendFileSync, existsSync, mkdirSync, readFileSync, renameSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';
import { internName } from '../../core/src/index.ts';
import type { Persona, Reason } from '../../core/src/index.ts';
import { isOurs, survivedLine, wakeUpLine } from './diary.ts';
import { cleanPersona, isPersona } from './persona.ts';

/**
 * Everything an intern keeps on its disk, and so everything a copy inherits.
 * There is deliberately no method that takes a message: every line comes from diary.ts.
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
    this.#write(wakeUpLine(next, was));
    return { was };
  }
  survived(drop: number, other: Persona, reason: Reason): void {
    if (this.diary().includes(`(drop ${drop})`)) return;
    this.#write(survivedLine(this.persona(), other, reason, drop));
  }
  /** Moving to a new computer. Only lines this file could have written are accepted. */
  moveIn(persona: Persona, diary: string): boolean {
    const lines = diary.split('\n').filter(Boolean);
    if (lines.length > 2000 || !lines.every((l) => l.startsWith('- ') && isOurs(l.slice(2)))) return false;
    writeFileSync(this.#persona, JSON.stringify(cleanPersona(persona)));
    writeFileSync(this.#diary, lines.map((l) => `${l}\n`).join(''));
    return true;
  }
  #write(line: string): void { appendFileSync(this.#diary, `- ${line}\n`); }
}
