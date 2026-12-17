import { StaffError } from '../errors/staffError';

/** Cursor das listas paginadas da equipe: a data e o id do último item, em base64url. */
export function encodeCursor(parts: string[]): string {
  return Buffer.from(JSON.stringify(parts)).toString('base64url');
}

export function decodeCursor(cursor: string): [string, string] {
  try {
    const parts: unknown = JSON.parse(Buffer.from(cursor, 'base64url').toString('utf8'));
    if (Array.isArray(parts) && parts.length === 2) {
      const [at, id] = parts;
      if (typeof at === 'string' && typeof id === 'string') return [at, id];
    }
  } catch {
    // cai no erro abaixo
  }
  throw new StaffError('INVALID_CURSOR', 'Cursor inválido.');
}
