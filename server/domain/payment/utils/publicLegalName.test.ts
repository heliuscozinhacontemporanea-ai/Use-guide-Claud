import { describe, expect, it } from 'vitest';
import { publicLegalName } from './publicLegalName';

describe('razão social mostrada a quem compra (D56)', () => {
  it('mantém o nome da empresa, inclusive com a raiz do CNPJ na frente', () => {
    expect(publicLegalName('  Duna Eventos   Ltda. ')).toBe('Duna Eventos Ltda.');
    expect(publicLegalName('12.345.678 Maria Souza')).toBe('12.345.678 Maria Souza');
  });

  it.each(['Maria Souza 12345678909', 'Maria Souza 123.456.789-09', '12345678909 Maria Souza'])(
    'tira o CPF que o MEI traz no nome: %s',
    (name) => {
      expect(publicLegalName(name)).toBe('Maria Souza');
    }
  );

  it('sem nome, devolve nulo', () => {
    expect(publicLegalName(null)).toBeNull();
    expect(publicLegalName('12345678909')).toBeNull();
  });
});
