import { describe, expect, it } from 'vitest';
import { staffDeclaredUsernameSchema } from '../../../../src/domain/staff/schemas/staffAccessSchemas';
import { normalizeUsername } from './username';

// O console repete a regra do @ (D21) para não carregar o domínio de usuários do app no bundle dele.
const SAMPLES = [
  '@Ana.Jeri',
  ' ana_jeri ',
  'ab',
  'abc',
  '.ana',
  'ana.',
  'a..na',
  'ana jeri',
  'ána',
  'a'.repeat(30),
  'a'.repeat(31),
  'comprador.teste',
];

describe('@ declarado no console (EN4c) × @ do app (D21)', () => {
  it('aceita e normaliza do mesmo jeito', () => {
    for (const sample of SAMPLES) {
      const console = staffDeclaredUsernameSchema.safeParse(sample);
      expect(console.success ? console.data : null, sample).toBe(normalizeUsername(sample));
    }
  });
});
