import { beforeEach, describe, expect, it, vi } from 'vitest';
import { LocalFieldEncryptionAdapter } from '../../../infrastructure/crypto/localFieldEncryptionAdapter';
import { InMemoryAccountDebtAdapter } from '../adapters/inMemoryAccountDebtAdapter';
import { InMemoryPayoutEntryAdapter } from '../adapters/inMemoryPayoutEntryAdapter';
import { InMemoryRefundRecoveryAdapter } from '../adapters/inMemoryRefundRecoveryAdapter';
import { DebtService } from './debtService';
import { PartnerShareService } from './partnerShareService';
import { PayoutReleaseService } from './payoutReleaseService';
import { PayoutService } from './payoutService';
import { RefundPixPaymentService } from './refundPixPaymentService';
import { RefundRecoveryInspector } from './refundRecoveryInspector';
import { RefundRecoveryService } from './refundRecoveryService';

const ENTRY = 'po_booking_bk_1';
const ID = `rr_partner_share_${ENTRY}`;
const SHARE = {
  referenceType: 'booking',
  referenceId: 'bk_1',
  recipientUid: 'partner',
  title: 'Passeio de buggy',
};
const KEY = { kind: 'email', value: 'financeiro@exemplo.com' } as const;
const CODE = 'E12345678202612281530abcdefghijk';
const DUE = '2026-12-30T21:00:00.000Z';

async function setup() {
  process.env.FIELD_ENCRYPTION_DEV_KEY = Buffer.alloc(32, 7).toString('base64');
  const clock = { value: new Date('2026-12-26T12:00:00.000Z') };
  const now = () => clock.value;
  const rows = new InMemoryRefundRecoveryAdapter();
  const entries = new InMemoryPayoutEntryAdapter();
  const debts = new DebtService(new InMemoryAccountDebtAdapter(), {} as never, now);
  const createTransfer = vi.fn().mockResolvedValue({ transferId: 'tr_1' });
  const payouts = new PayoutService(
    entries,
    debts,
    { getChargeSettlement: async () => ({ method: 'pix' as const, availableOn: null }) },
    now
  );
  const release = new PayoutReleaseService(
    entries,
    { createTransfer },
    { getPayoutDestination: vi.fn().mockResolvedValue('acct_1') },
    debts,
    now
  );
  await payouts.recordSale({
    referenceType: 'booking',
    referenceId: 'bk_1',
    code: 'UG-7K4M-9XWR',
    accountKey: 'key-1',
    paymentIntentId: 'pi_1',
    chargeId: 'ch_1',
    grossMinor: 17_250,
    buyerFeesMinor: 2_250,
    platformFeeMinor: 0,
    serviceStartsAt: '2026-12-28T17:00:00.000Z',
    timeZone: 'America/Fortaleza',
    units: 2,
    serviceEndsAt: '2026-12-28T21:00:00.000Z',
  });
  await payouts.hold('booking', 'bk_1', 'refund');
  const gateway = { refundPayment: vi.fn(), listRefunds: vi.fn().mockResolvedValue([]) };
  const transaction = { status: 'refunded', amountMinor: 17_250 };
  const inspector = new RefundRecoveryInspector(
    rows,
    gateway,
    { getTransaction: async () => transaction as never },
    entries,
    now
  );
  return {
    clock,
    rows,
    entries,
    debts,
    payouts,
    release,
    gateway,
    transaction,
    createTransfer,
    share: new PartnerShareService(rows, entries, debts, now),
    service: new RefundRecoveryService(rows, gateway, payouts, inspector, now),
    pix: new RefundPixPaymentService(rows, inspector, new LocalFieldEncryptionAdapter(), now),
    entry: () => entries.rows.get(ENTRY),
  };
}

describe('parte do parceiro paga por Pix (D57)', () => {
  let t: Awaited<ReturnType<typeof setup>>;
  beforeEach(async () => {
    t = await setup();
  });
  const due = () => {
    t.clock.value = new Date(DUE);
  };
  const approved = async () => {
    due();
    await t.share.open(SHARE);
    await t.pix.receiveKey(ID, 'partner', KEY);
    await t.pix.request(ID, 'lia');
    await t.pix.decide(ID, 'marina', { approve: true, alone: false });
  };

  it('só depois de 48 h do serviço e sem nada além da devolução segurando a venda', async () => {
    await expect(t.share.open(SHARE)).rejects.toMatchObject({ code: 'PARTNER_SHARE_NOT_DUE' });
    due();
    await t.payouts.hold('booking', 'bk_1', 'claim');
    await expect(t.share.open(SHARE)).rejects.toMatchObject({ code: 'PARTNER_SHARE_NOT_DUE' });
    expect(t.rows.rows.size).toBe(0);
  });

  it('abre uma vez só, com o valor do parceiro, e o repasse comum não sai junto', async () => {
    due();
    const opened = await t.share.open(SHARE);
    expect(opened).toMatchObject({
      id: ID,
      status: 'awaiting_key',
      cause: 'outside_refund',
      recipientUid: 'partner',
      amountMinor: 15_000,
    });
    expect(await t.share.open(SHARE)).toEqual(opened);
    await t.release.releaseDue();
    expect(t.createTransfer).not.toHaveBeenCalled();
    expect(t.entry()).toMatchObject({ status: 'on_hold', holdReasons: ['refund'] });
  });

  it('pago por Pix: o repasse termina sem transferência, e repetir não muda nada', async () => {
    await approved();
    const paid = await t.pix.markPaid(ID, 'lia', CODE);
    await t.share.settle(paid);
    await t.share.settle(paid);
    expect(t.entry()).toMatchObject({
      status: 'released',
      releasedAt: DUE,
      pixPayment: { paidAt: DUE, transactionCode: CODE },
    });
    expect(t.entry()).not.toHaveProperty('holdReasons');
    await t.release.releaseDue();
    expect(t.createTransfer).not.toHaveBeenCalled();
    const [sale] = await t.payouts.listForReferences('booking', ['bk_1']);
    expect(sale).toMatchObject({ expectedAt: DUE, pixPayment: { transactionCode: CODE } });
  });

  it('dívida vencida do CNPJ sai antes, uma vez só', async () => {
    await t.debts.createDebt({
      accountKey: 'key-1',
      reason: 'cancellation_penalty',
      referenceType: 'booking_slot',
      referenceId: 'slot-9',
      amountMinor: 4_000,
    });
    due();
    expect(await t.share.open(SHARE)).toMatchObject({ amountMinor: 11_000 });
    expect(await t.share.open(SHARE)).toMatchObject({ amountMinor: 11_000 });
    expect(t.entry()).toMatchObject({ offsetMinor: 4_000 });
  });

  it('dívida maior que a venda: não há Pix, e a rotina encerra o repasse', async () => {
    await t.debts.createDebt({
      accountKey: 'key-1',
      reason: 'dispute_lost',
      referenceType: 'booking',
      referenceId: 'bk_0',
      amountMinor: 90_000,
    });
    due();
    expect(await t.share.open(SHARE)).toBeNull();
    expect((await t.release.releaseDue()).released).toBe(1);
    expect(t.createTransfer).not.toHaveBeenCalled();
    expect(t.entry()).toMatchObject({ status: 'released', offsetMinor: 15_000 });
  });

  it('só quem vendeu informa a chave (IDOR)', async () => {
    due();
    await t.share.open(SHARE);
    await expect(t.pix.receiveKey(ID, 'outra', KEY)).rejects.toMatchObject({
      code: 'RECOVERY_NOT_FOUND',
    });
    expect(t.rows.rows.get(ID)?.pixKey).toBeNull();
    expect(await t.service.listForRecipient('outra')).toEqual([]);
  });

  it('o valor acompanha o repasse até o pedido; depois disso, outra mudança trava', async () => {
    due();
    await t.share.open(SHARE);
    await t.pix.receiveKey(ID, 'partner', KEY);
    const refund = { referenceType: 'booking', referenceId: 'bk_1', buyerFeesMinor: 0 };
    await t.payouts.applyRefund({ ...refund, refundKey: 'a', amountMinor: 1_000 });
    expect(await t.pix.request(ID, 'lia')).toMatchObject({ amountMinor: 14_000 });
    await t.payouts.applyRefund({ ...refund, refundKey: 'b', amountMinor: 1_000 });
    await expect(t.pix.decide(ID, 'marina', { approve: true, alone: false })).rejects.toMatchObject(
      { code: 'PARTNER_SHARE_NOT_DUE' }
    );
  });

  it('nunca tenta pelo Stripe', async () => {
    due();
    await t.share.open(SHARE);
    await expect(t.service.retry(ID)).rejects.toMatchObject({ code: 'RECOVERY_WRONG_STEP' });
    expect(t.gateway.refundPayment).not.toHaveBeenCalled();
  });

  it('contestada: ninguém paga; perdida com o parceiro sem o valor, termina', async () => {
    due();
    await t.share.open(SHARE);
    await t.pix.receiveKey(ID, 'partner', KEY);
    t.transaction.status = 'disputed';
    await t.payouts.hold('booking', 'bk_1', 'dispute');
    await expect(t.pix.request(ID, 'lia')).rejects.toMatchObject({ code: 'RECOVERY_DISPUTED' });
    // O reembolso do comprador termina com a contestação; a parte do parceiro depende de quem paga.
    expect(await t.service.settleByDispute('pi_1')).toEqual([]);
    expect(await t.share.cancelByDispute('pi_1')).toBeNull();
    await t.payouts.closeDispute('pi_1', 'lost_partner_pays');
    expect(await t.share.cancelByDispute('pi_1')).toMatchObject({
      status: 'settled_by_dispute',
      approval: null,
    });
    expect(t.rows.rows.get(ID)?.pixKey?.value ?? null).toBeNull();
  });
});
