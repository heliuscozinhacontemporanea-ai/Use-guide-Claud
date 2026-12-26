import { describe, expect, it, vi } from 'vitest';
import { TEST_FEES } from '../../../test/fees';
import { assertLotsCanAbsorb, assertNoContactInLot } from './lotRules';

describe('regras do lote (D57)', () => {
  it('nome e descrição sem contato nem chave Pix', () => {
    expect(() => assertNoContactInLot(['Pista', 'Inclui 1 drink e camiseta', null])).not.toThrow();
    for (const text of ['Fale no zap (88) 99999-0000', 'pix: ana@exemplo.com', 'siga @luau.jeri']) {
      expect(() => assertNoContactInLot(['Pista', text])).toThrow(
        expect.objectContaining({ code: 'CONTACT_IN_TEXT' })
      );
    }
  });

  it('assumir a taxa: só com preço a partir de R$ 10,00; grátis passa', () => {
    const check = (prices: number[]) => () =>
      assertLotsCanAbsorb('absorb', prices, () => TEST_FEES);
    expect(check([1000, 5000])).not.toThrow();
    expect(check([0, 1000])).not.toThrow();
    expect(check([5000, 999])).toThrow(expect.objectContaining({ code: 'ABSORB_PRICE_TOO_LOW' }));
  });

  it('sem precisar da regra, não lê a tabela de taxas', () => {
    const load = vi.fn(() => TEST_FEES);
    assertLotsCanAbsorb('pass_to_buyer', [100], load);
    assertLotsCanAbsorb('absorb', [0], load);
    expect(load).not.toHaveBeenCalled();
  });
});
