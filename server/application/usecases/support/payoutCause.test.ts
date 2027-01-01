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
    const paused = (status: string) =>
      code({ status: 'pending' }, { payoutsEnabled: false, status });
    expect(await paused('pending')).toBe('payout_account');
    // Nada falta ao parceiro: pedir para completar o cadastro o mandaria a uma tela sem nada a fazer.
    expect(await paused('restricted')).toBe('payout_blocked');
    expect(await paused('disabled')).toBe('payout_blocked');
    expect(await code({ status: 'pending' })).toBe('payout_ready');
  });

  it('recusado pelo Stripe: diz de quem é a correção, e não que segue no próximo envio (D57)', async () => {
    const refused = (reason: string) =>
      causeWith({ status: 'pending', transferRefusal: { since: '', reason, code: 'x' } });
    // A conta já recebe de novo: sai na próxima rodada.
    await expect(refused('account')).resolves.toMatchObject({ code: 'payout_ready' });
    for (const ours of ['balance', 'other', 'unknown']) {
      await expect(refused(ours)).resolves.toEqual({
        code: 'payout_delayed',
        facts: { amountMinor: 30600 },
      });
    }
  });
});
