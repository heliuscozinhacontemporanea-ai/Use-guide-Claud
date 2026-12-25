import { beforeEach, describe, expect, it, vi } from 'vitest';

const m = vi.hoisted(() => ({ entry: vi.fn(), accounts: vi.fn() }));
vi.mock('../../../domain/payment', async () => ({
  payoutExpectedAt: (await import('../../../domain/payment/utils/payoutRules')).payoutExpectedAt,
  getPayoutEntryForReferenceUseCase: m.entry,
  listOwnerPaymentAccountsUseCase: m.accounts,
}));

import { causeOfPayout } from './payoutCause';
import type { SupportPurchase } from './supportPurchase';

const NOW = new Date('2026-12-24T15:00:00.000Z');
const PURCHASE = {
  type: 'booking',
  sellerUid: 'partner',
  subject: { type: 'booking', id: 'bk_1' },
} as unknown as SupportPurchase;
const ENTRY = {
  accountKey: 'key-1',
  partnerAmountMinor: 30600,
  status: 'released',
  holdReasons: [],
  releaseAt: '2026-12-20T15:00:00.000Z',
  releasedAt: '2026-12-20T16:00:00.000Z',
  availableOn: null,
  canceledReason: null,
};

const causeWith = (entry: object, account: object = {}) => {
  m.entry.mockResolvedValue({ ...ENTRY, ...entry });
  m.accounts.mockResolvedValue([
    { accountKey: 'key-1', payoutsEnabled: true, refusedDepositMinor: null, ...account },
  ]);
  return causeOfPayout(PURCHASE, NOW);
};

describe('causa de "o repasse não chegou" (D54)', () => {
  beforeEach(() => vi.resetAllMocks());

  it('venda sem repasse não tem causa', async () => {
    m.entry.mockResolvedValue(null);
    await expect(causeOfPayout(PURCHASE, NOW)).resolves.toBeNull();
  });

  it('transferido, mas o Stripe só libera depois: ainda está a caminho (D56)', async () => {
    await expect(causeWith({ availableOn: '2026-12-30T03:00:00.000Z' })).resolves.toEqual({
      code: 'payout_waiting',
      facts: { amountMinor: 30600, date: '2026-12-30T03:00:00.000Z' },
    });
  });

  it('enviado e devolvido pelo banco: diz que falta corrigir a conta bancária (D56)', async () => {
    await expect(causeWith({}, { refusedDepositMinor: 124000 })).resolves.toEqual({
      code: 'deposit_refused',
      facts: { amountMinor: 124000 },
    });
    await expect(causeWith({})).resolves.toMatchObject({ code: 'payout_sent' });
  });

  it('retido, cancelado ou com a conta sem poder receber', async () => {
    const code = async (entry: object, account?: object) => (await causeWith(entry, account))?.code;
    expect(await code({ status: 'on_hold', holdReasons: ['claim'] })).toBe('payout_claim');
    expect(await code({ status: 'canceled', canceledReason: 'dispute_lost' })).toBe(
      'payout_dispute'
    );
    expect(await code({ status: 'canceled', canceledReason: 'refunded' })).toBe('payout_refunded');
    expect(await code({ status: 'pending' }, { payoutsEnabled: false })).toBe('payout_account');
    expect(await code({ status: 'pending' })).toBe('payout_ready');
  });
});
