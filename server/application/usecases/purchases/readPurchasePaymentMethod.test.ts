import { beforeEach, describe, expect, it, vi } from 'vitest';

const m = vi.hoisted(() => ({ retrieve: vi.fn() }));
vi.mock('../../../domain/payment', () => ({ retrievePaymentIntentUseCase: m.retrieve }));

import { readPurchasePaymentMethod } from './readPurchasePaymentMethod';

describe('readPurchasePaymentMethod', () => {
  beforeEach(() => {
    m.retrieve.mockReset();
  });

  it.each([
    ['pix', 'pix'],
    ['card', 'card'],
    ['boleto', 'other'],
    [null, undefined],
  ])('%s vira %s', async (type, expected) => {
    m.retrieve.mockResolvedValue({ paymentMethodType: type });
    expect(await readPurchasePaymentMethod('pi_1')).toBe(expected);
  });

  it('sem resposta do Stripe não impede a confirmação da compra', async () => {
    m.retrieve.mockRejectedValue(new Error('timeout'));
    expect(await readPurchasePaymentMethod('pi_1')).toBeUndefined();
  });
});
