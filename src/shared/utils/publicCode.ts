/**
 * Número da compra (`UG-7K4M-9XWR`) e protocolo do atendimento (`AT-…`), AGENTS.md §9.6. Identifica,
 * não autoriza. Sem vogais, 0, 1, I e L, e sem B, G, S e Z, que se confundem com 8, 6, 5 e 2.
 */
export const PUBLIC_CODE_ALPHABET = '23456789CDFHJKMNPQRTVWXY';
export const PUBLIC_CODE_LENGTH = 8;

const PREFIXES = { purchase: 'UG', case: 'AT' } as const;
const LOOKALIKES: Record<string, string> = { B: '8', G: '6', S: '5', Z: '2' };
const TYPED = new RegExp(
  `^(UG|AT)?([${PUBLIC_CODE_ALPHABET}BGSZ]{${PUBLIC_CODE_LENGTH}})(\\d{1,3})?$`
);

export type PublicCodeKind = keyof typeof PREFIXES;

export interface ParsedPublicCode {
  kind: PublicCodeKind;
  /** Como está gravado, sem a posição: `UG-7K4M-9XWR`. */
  code: string;
  /** Posição do ingresso ou da entrada na compra (`-2`), quando a pessoa digitou. */
  position?: number;
}

export function buildPublicCode(kind: PublicCodeKind, body: string): string {
  return `${PREFIXES[kind]}-${body.slice(0, 4)}-${body.slice(4)}`;
}

export function publicCodeWithPosition(code: string, position: number): string {
  return `${code}-${position}`;
}

/** Aceita minúsculas, espaços, `#`, sem prefixo e sem traços; devolve null se não for um número. */
export function parsePublicCode(input: string): ParsedPublicCode | null {
  const typed = TYPED.exec(input.toUpperCase().replace(/[^A-Z0-9]/g, ''));
  if (!typed) return null;
  const [, prefix, rawBody = '', position] = typed;
  const kind: PublicCodeKind = prefix === PREFIXES.case ? 'case' : 'purchase';
  const body = rawBody.replace(/[BGSZ]/g, (letter) => LOOKALIKES[letter] ?? letter);
  return {
    kind,
    code: buildPublicCode(kind, body),
    ...(kind === 'purchase' && Number(position) > 0 ? { position: Number(position) } : {}),
  };
}
