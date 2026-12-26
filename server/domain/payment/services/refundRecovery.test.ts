import { beforeEach, describe, expect, it, vi } from 'vitest';
import { LocalFieldEncryptionAdapter } from '../../../infrastructure/crypto/localFieldEncryptionAdapter';
import { InMemoryPayoutEntryAdapter } from '../adapters/inMemoryPayoutEntryAdapter';
import { InMemoryRefundRecoveryAdapter } from '../adapters/inMemoryRefundRecoveryAdapter';
import type { ProviderRefund } from '../ports/paymentGatewayPort';
import { PayoutService } from './payoutService';
import { RefundPixPaymentService } from './refundPixPaymentService';
import { RefundRecoveryInspector } from './refundRecoveryInspector';
import { type RefundFailure, RefundRecoveryService } from './refundRecoveryService';

const FAILURE: RefundFailure = {
  source: { kind: 'booking', id: 'bk_1' },
  referenceType: 'booking',
  referenceId: 'bk_1',
  paymentIntentId: 'pi_1',
  recipientUid: 'ana',
  title: 'Passeio ao pôr do sol',
  amountMinor: 15_000,
  buyerFeesMinor: 0,
  metadata: { referenceType: 'booking_refund', bookingId: 'bk_1' },
  cause: 'bank',
  failureReason: 'expired_or_canceled_card',
  returnedToBalance: true,
  providerRefundId: 're_1',
  requestedAt: '2026-12-20T09:00:00.000Z',
};
const ID = 'rr_booking_bk_1';
const KEY = { kind: 'email', value: 'Ana@Exemplo.com ' } as const;
const CODE = 'E12345678202612241530abcdefghijk';

const refund = (over: Partial<ProviderRefund> = {}): ProviderRefund => ({
  id: 're_1',
  status: 'failed',
  amountMinor: 15_000,
  metadata: FAILURE.metadata,
  failureReason: 'expired_or_canceled_card',
  returnedToBalance: true,
  ...over,
});

async function setup() {
  process.env.FIELD_ENCRYPTION_DEV_KEY = Buffer.alloc(32, 7).toString('base64');
  const clock = { value: new Date('2026-12-24T15:00:00.000Z') };
  const now = () => clock.value;
  const rows = new InMemoryRefundRecoveryAdapter();
  const entries = new InMemoryPayoutEntryAdapter();
  const payouts = new PayoutService(
    entries,
    { createTransfer: vi.fn() },
    { getPayoutDestination: vi.fn() },
    { offsetFromPayout: vi.fn(), createDebt: vi.fn() },
    { getChargeSettlement: async () => ({ method: 'card' as const, availableOn: null }) },
    now
  );
  await payouts.recordSale({
    referenceType: 'booking',
    referenceId: 'bk_1',
    code: 'UG-7K4M-9XWR',
    accountKey: 'key-1',
    paymentIntentId: 'pi_1',
    chargeId: 'ch_1',
    grossMinor: 15_000,
    buyerFeesMinor: 0,
    platformFeeMinor: 2_250,
    serviceStartsAt: '2026-12-20T23:00:00.000Z',
    timeZone: 'America/Fortaleza',
    units: 2,
    serviceEndsAt: '2026-12-30T20:00:00.000Z',
  });
  const gateway = {
    refundPayment: vi.fn().mockResolvedValue({ providerRefundId: 're_2', status: 'succeeded' }),
    listRefunds: vi.fn().mockResolvedValue([refund()]),
  };
  const transactions = {
    getTransaction: vi.fn().mockResolvedValue({ status: 'succeeded', amountMinor: 15_000 }),
  };
  const inspector = new RefundRecoveryInspector(rows, gateway, transactions, entries, now);
  return {
    clock,
    rows,
    entries,
    gateway,
    transactions,
    inspector,
    service: new RefundRecoveryService(rows, gateway, payouts, inspector, now),
    pix: new RefundPixPaymentService(rows, inspector, new LocalFieldEncryptionAdapter(), now),
    holds: () => entries.rows.get('po_booking_bk_1')?.holdReasons ?? [],
  };
}

describe('reembolso que não chegou ao comprador (D56)', () => {
  let t: Awaited<ReturnType<typeof setup>>;
  beforeEach(async () => {
    t = await setup();
  });

  it('recusa do banco pede a chave Pix e retém o repasse; o aviso repetido não muda nada', async () => {
    const first = await t.service.recordFailure(FAILURE);
    expect(first).toMatchObject({ opened: true, recovery: { id: ID, status: 'awaiting_key' } });
    expect(t.holds()).toEqual(['refund']);
    expect(await t.service.recordFailure(FAILURE)).toMatchObject({ opened: false });
    expect(t.rows.rows.get(ID)?.failedRefundIds).toEqual(['re_1']);
  });

  it.each([
    ['balance', 'retry'],
    ['dispute', 'retry'],
    ['provider', 'retry'],
  ] as const)('falha por "%s" não pede nada ao comprador', async (cause, status) => {
    const { recovery } = await t.service.recordFailure({ ...FAILURE, cause });
    expect(recovery.status).toBe(status);
    const [view] = await t.service.listForRecipient('ana');
    expect(view).toMatchObject({ status: 'in_progress', refusedByBank: false });
  });

  it('nova tentativa: mesma metadata e outra chave; aceita, a chave Pix some e o repasse segue', async () => {
    await t.service.recordFailure(FAILURE);
    await t.pix.receiveKey(ID, 'ana', KEY);
    const { status } = await t.service.retry(ID);
    expect(status).toBe('succeeded');
    expect(t.gateway.refundPayment).toHaveBeenCalledWith({
      paymentIntentId: 'pi_1',
      amountMinor: 15_000,
      idempotencyKey: `refund_recovery_${ID}_1`,
      metadata: FAILURE.metadata,
    });
    // Aviso atrasado do reembolso que falhou não conclui nada.
    expect((await t.service.markRefunded(FAILURE.source, 're_1'))?.status).toBe('retrying');
    const done = await t.service.markRefunded(FAILURE.source, 're_2');
    expect(done).toMatchObject({ status: 'refunded', pixKey: { value: null } });
    if (done) await t.service.releasePayout(done);
    expect(t.holds()).toEqual([]);
  });

  it('nova tentativa recusada volta a esperar a chave; sem resposta do Stripe, dá para tentar de novo', async () => {
    await t.service.recordFailure({ ...FAILURE, cause: 'balance' });
    t.gateway.refundPayment.mockRejectedValueOnce(new Error('timeout'));
    await expect(t.service.retry(ID)).rejects.toThrow('timeout');
    expect(t.rows.rows.get(ID)?.status).toBe('retry');

    t.gateway.refundPayment.mockResolvedValueOnce({ providerRefundId: 're_2', status: 'failed' });
    t.gateway.listRefunds.mockResolvedValue([refund(), refund({ id: 're_2' })]);
    expect(await t.service.retry(ID)).toMatchObject({
      status: 'failed',
      recovery: { status: 'awaiting_key', cause: 'bank', failedRefundIds: ['re_1', 're_2'] },
    });
  });

  it('o primeiro reembolso saiu afinal: a tentativa adota esse e não pede outro', async () => {
    await t.service.recordFailure({ ...FAILURE, cause: 'provider', providerRefundId: null });
    t.gateway.listRefunds.mockResolvedValue([refund({ id: 're_9', status: 'succeeded' })]);
    expect(await t.service.retry(ID)).toMatchObject({
      status: 'succeeded',
      recovery: { providerRefundId: 're_9' },
    });
    expect(t.gateway.refundPayment).not.toHaveBeenCalled();
  });

  it('contestação no banco ou outro reembolso do mesmo valor barram a tentativa e o Pix', async () => {
    await t.service.recordFailure(FAILURE);
    await t.pix.receiveKey(ID, 'ana', KEY);
    t.transactions.getTransaction.mockResolvedValue({ status: 'disputed', amountMinor: 15_000 });
    await expect(t.service.retry(ID)).rejects.toMatchObject({ code: 'RECOVERY_DISPUTED' });
    await expect(t.pix.request(ID, 'bia')).rejects.toMatchObject({ code: 'RECOVERY_DISPUTED' });

    t.transactions.getTransaction.mockResolvedValue({ status: 'succeeded', amountMinor: 15_000 });
    t.gateway.listRefunds.mockResolvedValue([
      refund(),
      refund({ id: 're_x', status: 'succeeded', amountMinor: 1, metadata: { outro: '1' } }),
    ]);
    await expect(t.service.retry(ID)).rejects.toMatchObject({ code: 'RECOVERY_ALREADY_RETURNED' });
    await expect(t.pix.request(ID, 'bia')).rejects.toMatchObject({
      code: 'RECOVERY_ALREADY_RETURNED',
    });
  });

  it('Pix só sai depois que o valor voltou ao saldo', async () => {
    await t.service.recordFailure({ ...FAILURE, returnedToBalance: false });
    await t.pix.receiveKey(ID, 'ana', KEY);
    t.gateway.listRefunds.mockResolvedValue([refund({ returnedToBalance: false })]);
    await expect(t.pix.request(ID, 'bia')).rejects.toMatchObject({ code: 'RECOVERY_NOT_RETURNED' });
    t.gateway.listRefunds.mockResolvedValue([refund()]);
    expect((await t.pix.request(ID, 'bia')).status).toBe('approval_pending');
  });

  it('perdida a contestação, o banco já devolveu tudo: nada mais a pagar', async () => {
    await t.service.recordFailure(FAILURE);
    await t.pix.receiveKey(ID, 'ana', KEY);
    expect(await t.service.settleByDispute('pi_1')).toMatchObject([
      { status: 'settled_by_dispute', pixKey: { value: null } },
    ]);
    expect(t.holds()).toEqual([]);
    expect(await t.service.recordFailure({ ...FAILURE, providerRefundId: 're_7' })).toMatchObject({
      opened: false,
    });
  });
});

describe('reembolso pago por Pix (D56)', () => {
  let t: Awaited<ReturnType<typeof setup>>;
  beforeEach(async () => {
    t = await setup();
    await t.service.recordFailure(FAILURE);
  });

  it('só quem comprou informa a chave, e ela nunca fica em texto puro', async () => {
    await expect(t.pix.receiveKey(ID, 'caio', KEY)).rejects.toMatchObject({
      code: 'RECOVERY_NOT_FOUND',
      statusCode: 404,
    });
    const recovery = await t.pix.receiveKey(ID, 'ana', KEY);
    expect(recovery).toMatchObject({
      status: 'key_received',
      pixKey: { masked: 'a***@exemplo.com' },
    });
    expect(JSON.stringify(t.rows.rows.get(ID))).not.toContain('ana@exemplo.com');
    const [view] = await t.service.listForRecipient('ana');
    expect(JSON.stringify(view)).not.toMatch(/"(value|ct|metadata|caseId|failureReason)"/);
    // Corrige a chave até a equipe pedir a aprovação.
    await t.pix.receiveKey(ID, 'ana', { kind: 'phone', value: '+5588999991234' });
    await t.pix.request(ID, 'bia');
    await expect(t.pix.receiveKey(ID, 'ana', KEY)).rejects.toMatchObject({
      code: 'RECOVERY_WRONG_STEP',
    });
  });

  it.each([
    ['email', 'ana@', null],
    ['email', '529.982.247-25', null],
    ['phone', '88999999999', null],
    ['phone', '52998224725', null],
    ['random', '52998224725', null],
    ['phone', '+5588999991234', '***1234'],
    ['random', '123E4567-E89B-42D3-A456-426614174000', '***4000'],
  ] as const)('chave %s "%s"', async (kind, value, masked) => {
    const receiving = t.pix.receiveKey(ID, 'ana', { kind, value });
    if (masked) expect((await receiving).pixKey?.masked).toBe(masked);
    else
      await expect(receiving).rejects.toMatchObject({ code: 'PIX_KEY_INVALID', statusCode: 422 });
  });

  it('uma pessoa pede, outra aprova, e a chave só aparece depois', async () => {
    await expect(t.pix.request(ID, 'bia')).rejects.toMatchObject({ code: 'RECOVERY_WRONG_STEP' });
    await t.pix.receiveKey(ID, 'ana', KEY);
    await t.pix.request(ID, 'bia');
    await expect(t.pix.revealKey(ID)).rejects.toMatchObject({ code: 'RECOVERY_WRONG_STEP' });
    await expect(t.pix.decide(ID, 'bia', { approve: true, alone: false })).rejects.toMatchObject({
      code: 'RECOVERY_SAME_PERSON',
      statusCode: 403,
    });
    const approved = await t.pix.decide(ID, 'rui', { approve: true, alone: false });
    expect(approved).toMatchObject({
      status: 'approved',
      approval: { requestedBy: 'bia', decidedBy: 'rui' },
    });
    // Repetido, não muda nada.
    expect(await t.pix.decide(ID, 'rui', { approve: true, alone: false })).toEqual(approved);
    expect(await t.pix.revealKey(ID)).toEqual({ kind: 'email', value: 'ana@exemplo.com' });
  });

  it('recusada, volta para quem pediu; o nome é outro, o comprador informa outra chave', async () => {
    await t.pix.receiveKey(ID, 'ana', KEY);
    await t.pix.request(ID, 'bia');
    expect(await t.pix.decide(ID, 'rui', { approve: false, alone: false })).toMatchObject({
      status: 'key_received',
      approval: null,
    });
    expect(await t.pix.askAnotherKey(ID)).toMatchObject({
      status: 'awaiting_key',
      pixKey: null,
      keyRefusedAt: '2026-12-24T15:00:00.000Z',
    });
  });

  it('paga uma vez, com o código do comprovante, e a chave some 30 dias depois', async () => {
    await t.pix.receiveKey(ID, 'ana', KEY);
    await t.pix.request(ID, 'bia');
    await t.pix.decide(ID, 'rui', { approve: true, alone: false });
    const paid = await t.pix.markPaid(ID, 'bia', CODE);
    expect(paid).toMatchObject({ status: 'paid', eraseKeyAt: '2027-01-23T15:00:00.000Z' });
    expect(await t.pix.markPaid(ID, 'bia', CODE)).toEqual(paid);
    await expect(t.service.retry(ID)).rejects.toMatchObject({ code: 'RECOVERY_WRONG_STEP' });

    expect(await t.pix.eraseExpiredKeys()).toBe(0);
    t.clock.value = new Date('2027-01-23T15:00:00.000Z');
    expect(await t.pix.eraseExpiredKeys()).toBe(1);
    expect(t.rows.rows.get(ID)?.pixKey).toMatchObject({ value: null, masked: 'a***@exemplo.com' });
    expect(await t.pix.eraseExpiredKeys()).toBe(0);
  });

  it('o mesmo comprovante não vale para dois reembolsos', async () => {
    await t.service.recordFailure({
      ...FAILURE,
      source: { kind: 'claim', id: 'c1' },
      providerRefundId: 're_5',
      amountMinor: 1,
    });
    for (const id of [ID, 'rr_claim_c1']) {
      await t.pix.receiveKey(id, 'ana', KEY);
      await t.rows.upsert(id, (row) => row && { ...row, status: 'approved' });
    }
    await t.pix.markPaid(ID, 'bia', CODE);
    await expect(t.pix.markPaid('rr_claim_c1', 'bia', CODE)).rejects.toMatchObject({
      code: 'RECOVERY_CODE_USED',
    });
  });

  it('exclusão de conta: a chave e a pessoa saem, o pagamento fica', async () => {
    await t.pix.receiveKey(ID, 'ana', KEY);
    expect(await t.service.hasOpenFor('ana')).toBe(true);
    expect(await t.service.erasePerson('ana')).toBe(1);
    expect(t.rows.rows.get(ID)).toMatchObject({
      recipientUid: null,
      pixKey: null,
      amountMinor: 15_000,
    });
    expect(await t.service.hasOpenFor('ana')).toBe(false);
  });
});
