import { beforeEach, describe, expect, it, vi } from 'vitest';

const { list } = vi.hoisted(() => ({ list: vi.fn() }));
vi.mock('stripe', () => ({
  default: class {
    charges = { list };
  },
}));

import { StripeActivityAdapter } from './stripeActivityAdapter';

const PERIOD = {
  from: new Date('2026-12-24T00:00:00.000Z'),
  to: new Date('2026-12-25T00:00:00.000Z'),
};
const card = (country: string | null) => ({ type: 'card', card: { country } });
const charge = (over: Record<string, unknown>) => ({
  payment_intent: 'pi_1',
  paid: true,
  status: 'succeeded',
  created: Date.parse('2026-12-24T12:00:00.000Z') / 1000,
  metadata: { referenceType: 'booking', referenceId: 'bk_1' },
  refunded: false,
  livemode: true,
  amount: 22_955,
  balance_transaction: { fee: 955 },
  payment_method_details: card('BR'),
  ...over,
});

async function feesOf(...charges: Record<string, unknown>[]) {
  list.mockReturnValue({ autoPagingToArray: async () => charges });
  const payments = await new StripeActivityAdapter('chave-de-teste').listPayments(PERIOD);
  return payments.map(({ fee }) => fee);
}

describe('StripeActivityAdapter.listPayments', () => {
  beforeEach(() => {
    list.mockReset();
  });

  it('traz a tarifa cobrada, separada por forma de pagar', async () => {
    const amountMinor = 22_955;
    await expect(
      feesOf(
        charge({}),
        charge({ payment_method_details: { type: 'pix' }, balance_transaction: { fee: 273 } }),
        charge({ payment_method_details: card('US'), balance_transaction: { fee: 1_414 } }),
        charge({ payment_method_details: card(null) })
      )
    ).resolves.toEqual([
      { variant: 'card', amountMinor, chargedMinor: 955 },
      { variant: 'pix', amountMinor, chargedMinor: 273 },
      { variant: 'foreign_card', amountMinor, chargedMinor: 1_414 },
      { variant: 'card', amountMinor, chargedMinor: 955 },
    ]);
    expect(list).toHaveBeenCalledWith(
      expect.objectContaining({ expand: ['data.balance_transaction'] })
    );
  });

  it('sem tarifa a comparar: conta ainda aberta, outra forma de pagar e cartão de fora no teste', async () => {
    await expect(
      feesOf(
        charge({ balance_transaction: null }),
        charge({ payment_method_details: { type: 'boleto' } }),
        charge({ payment_method_details: card('US'), livemode: false })
      )
    ).resolves.toEqual([null, null, null]);
  });
});
