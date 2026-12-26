import { describe, expect, it } from 'vitest';
import { writtenTextSchema } from './writtenTextSchema';

const schema = writtenTextSchema(500);

describe('writtenTextSchema', () => {
  it('guarda o texto sem espaços nas pontas e o idioma da tela', () => {
    expect(schema.parse({ locale: 'fr', text: '  Boisson incluse  ' })).toEqual({
      locale: 'fr',
      text: 'Boisson incluse',
    });
    expect(schema.safeParse({ locale: 'pt-BR', text: 'a'.repeat(500) }).success).toBe(true);
  });

  it.each([
    ['maior que o limite', { locale: 'pt-BR', text: 'a'.repeat(501) }],
    ['idioma fora dos três', { locale: 'es', text: 'Bebida' }],
    ['sem idioma', { text: 'Bebida' }],
    [
      'tradução ou hash enviados pelo cliente',
      { locale: 'pt-BR', text: 'Bebida', translations: { en: { text: 'Drink' } } },
    ],
  ])('recusa %s', (_, value) => {
    expect(schema.safeParse(value).success).toBe(false);
  });
});
