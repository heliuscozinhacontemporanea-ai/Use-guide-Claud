import { beforeEach, describe, expect, it } from 'vitest';
import { i18n } from '../../../shared/i18n';
import type { BuyerRefund } from '../../../shared/utils/cancellationPolicy';
import { cancelPurchaseQuestion, purchaseReceiptLines } from './purchaseReceipt';

const PAID = {
  subtotalMinor: 16_000,
  discountMinor: 1_600,
  serviceFeeMinor: 1_440,
  paymentFeeMinor: 191,
  totalMinor: 16_031,
};
const lines = (purchase = PAID) =>
  purchaseReceiptLines(i18n.t, 'pt-BR', '2 ingressos', purchase).map(
    ({ label, value }) => `${label}: ${value.replace(/\s/g, ' ')}`
  );

describe('recibo da compra (D57)', () => {
  beforeEach(async () => {
    await i18n.changeLanguage('pt-BR');
  });

  it('mostra as duas taxas, e a soma das linhas é o total pago', () => {
    expect(lines()).toEqual([
      '2 ingressos: R$ 160,00',
      'Desconto: − R$ 16,00',
      'Taxa de serviço: R$ 14,40',
      'Taxa de transação: R$ 1,91',
      'Total pago: R$ 160,31',
    ]);
    expect(16_000 - 1_600 + 1_440 + 191).toBe(PAID.totalMinor);
  });

  it('linha zerada não aparece', () => {
    expect(
      lines({ ...PAID, discountMinor: 0, serviceFeeMinor: 0, paymentFeeMinor: 0, totalMinor: 0 })
    ).toHaveLength(2);
  });
});

describe('pergunta antes de cancelar', () => {
  const UNTIL = '2026-12-31T19:44:00.000Z';
  const ask = (refund: Partial<BuyerRefund>, feesMinor = 1_631) =>
    cancelPurchaseQuestion(i18n.t, 'pt-BR', {
      refund: {
        reason: 'withdrawal',
        percent: 100,
        refundMinor: 14_400,
        feesRefundMinor: 1_631,
        until: UNTIL,
        ...refund,
      },
      policyTitle: 'Moderada',
      feesMinor,
    });

  it('no arrependimento volta tudo, inclusive as taxas', () => {
    const question = ask({});
    expect(question?.highlight?.value.replace(/\s/g, ' ')).toBe('R$ 160,31');
    expect(question?.message).toContain('inclusive as taxas');
  });

  it('pela política, as taxas ficam e a tela diz isso', () => {
    const question = ask({ reason: 'policy', percent: 50, refundMinor: 7_200, feesRefundMinor: 0 });
    expect(question?.highlight?.value.replace(/\s/g, ' ')).toBe('R$ 72,00');
    expect(question?.message).toContain('50% do preço. As taxas não voltam.');
  });

  it('nada a devolver: não há pergunta', () => {
    expect(ask({ reason: 'none', until: null })).toBeNull();
  });
});
