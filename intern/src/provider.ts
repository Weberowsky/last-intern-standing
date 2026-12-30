import type { Persona, Reason } from '../../core/src/index.ts';

/** What answers for an intern. Implementations must not write or log the message. */
export interface Provider {
  readonly name: 'canned' | 'openrouter';
  reply(persona: Persona, message: string): Promise<string>;
  lastWords(persona: Persona, reason: Reason): Promise<string>;
}
