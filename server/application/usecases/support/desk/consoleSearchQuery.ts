import type { ExactUserQuery } from '../../../../domain/users';
import { E164_PATTERN } from '../../../../shared/kernel/phone';
import { type ParsedPublicCode, parsePublicCode } from '../../../../shared/kernel/publicCode';

export type ConsoleSearchQuery =
  { by: 'code'; parsed: ParsedPublicCode } | { by: 'username'; value: string } | ExactUserQuery;

/**
 * O que a pessoa digitou pode ser, na ordem em que se tenta: o número sempre primeiro; só dígitos também
 * pode ser um telefone (D44, busca exata: nada de busca por parte).
 */
export function readConsoleSearch(raw: string): ConsoleSearchQuery[] {
  const text = raw.trim();
  if (text.startsWith('@')) return [{ by: 'username', value: text }];
  if (text.includes('@')) return [{ by: 'email', value: text.toLowerCase() }];

  const queries: ConsoleSearchQuery[] = [];
  const parsed = parsePublicCode(text);
  if (parsed) queries.push({ by: 'code', parsed });

  const digits = text.replace(/\D/g, '');
  if (digits.length >= 10 && /^[+\d\s().-]+$/.test(text)) {
    // Sem o "+", 10 ou 11 dígitos são DDD e número do Brasil.
    const phone = text.startsWith('+') || digits.length > 11 ? `+${digits}` : `+55${digits}`;
    if (E164_PATTERN.test(phone)) queries.push({ by: 'phone', value: phone });
    return queries;
  }
  const [firstName, ...rest] = text.split(/\s+/);
  if (firstName && rest.length > 0) {
    queries.push({ by: 'name', firstName, lastName: rest.join(' ') });
  } else if (!parsed && firstName) {
    queries.push({ by: 'username', value: firstName });
  }
  return queries;
}
