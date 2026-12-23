import { randomInt } from 'crypto';
import {
  buildPublicCode,
  PUBLIC_CODE_ALPHABET,
  PUBLIC_CODE_LENGTH,
  type PublicCodeKind,
} from '../../shared/kernel/publicCode';

/** Sorteado, nunca em sequência: não mostra quanto o Use Guide vende (AGENTS.md §9.6). */
export function randomPublicCode(kind: PublicCodeKind): string {
  const body = Array.from(
    { length: PUBLIC_CODE_LENGTH },
    () => PUBLIC_CODE_ALPHABET[randomInt(PUBLIC_CODE_ALPHABET.length)]
  ).join('');
  return buildPublicCode(kind, body);
}
