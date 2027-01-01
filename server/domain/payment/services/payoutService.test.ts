import { describe, expect, it, vi } from 'vitest';
import { InMemoryAccountDebtAdapter } from '../adapters/inMemoryAccountDebtAdapter';
import { InMemoryPayoutEntryAdapter } from '../adapters/inMemoryPayoutEntryAdapter';
import { DebtService } from './debtService';
import { PayoutReleaseService } from './payoutReleaseService';
import { PayoutService, type RecordSaleInput } from './payoutService';

const SALE: RecordSaleInput = {
  referenceType: 'ticket_order',
  referenceId: 'ord_1',
  code: 'UG-7K4M-9XWR',
  accountKey: 'key-1',
  paymentIntentId: 'pi_1',
  chargeId: 'ch_1',
  grossMinor: 10600,
  buyerFeesMinor: 600,
  platformFeeMinor: 1000,
  serviceStartsAt: '2026-12-20T23:00:00.000Z',
  timeZone: 'America/Fortaleza',
  units: 2,
  serviceEndsAt: '2026-12-21T03:00:00.000Z',
};

function setup(now = '2026-12-23T04:00:00.000Z', destination: string | null = 'acct_1') {
  const repo = new InMemoryPayoutEntryAdapter();
  const transfers = { createTransfer: vi.fn().mockResolvedValue({ transferId: 'tr_1' }) };
  const accounts = { getPayoutDestination: vi.fn().mockResolvedValue(destination) };
  const clock = { value: new Date(now) };
  const debtRows = new InMemoryAccountDebtAdapter();
  const debts = new DebtService(debtRows, { createPaymentIntent: vi.fn() }, () => clock.value);
  const gateway = {
    getChargeSettlement: vi.fn().mockResolvedValue({
      method: 'card',
      availableOn: '2026-12-20T03:00:00.000Z',
    }),
  };
  const time = () => clock.value;
  const service = new PayoutService(repo, debts, gateway, time);
  const release = new PayoutReleaseService(repo, transfers, accounts, debts, time);
  return { gateway, repo, transfers, accounts, service, release, clock, debts, debtRows };
}

describe('PayoutService (D14)', () => {
  it('venda que espera a prova do serviço nasce retida e só sai depois de soltar (D20)', async () => {
    const { service, release, repo, transfers } = setup();
    const entry = await service.recordSale({ ...SALE, holdReasons: ['service_proof'] });
    expect(entry).toMatchObject({ status: 'on_hold', holdReasons: ['service_proof'] });
    await release.releaseDue();
    expect(transfers.createTransfer).not.toHaveBeenCalled();
    await service.releaseHold('ticket_order', 'ord_1', 'service_proof');
    expect(repo.rows.get(entry.id)?.status).toBe('pending');
    await release.releaseDue();
    expect(transfers.createTransfer).toHaveBeenCalledTimes(1);
  });

  it('soltar a prova mantém a reclamação que também retém a venda', async () => {
    const { service, repo } = setup();
    const entry = await service.recordSale({ ...SALE, holdReasons: ['service_proof'] });
    await service.setHold(entry.id, 'claim', true);
    await service.releaseHold('ticket_order', 'ord_1', 'service_proof');
    expect(repo.rows.get(entry.id)).toMatchObject({ status: 'on_hold', holdReasons: ['claim'] });
    await expect(service.releaseHold('booking', 'nao_existe', 'service_proof')).resolves.toBeNull();
  });

  it('registra a venda uma vez, com liberação 48 h depois do fim', async () => {
    const { service, repo } = setup();
    const entry = await service.recordSale(SALE);
    await service.recordSale(SALE);
    expect(repo.rows.size).toBe(1);
    expect(entry).toMatchObject({
      status: 'pending',
      partnerAmountMinor: 9000,
      releaseAt: '2026-12-23T03:00:00.000Z',
    });
  });

  it('não libera antes do prazo; depois transfere com a cobrança de origem e idempotência', async () => {
    const { service, release, transfers, clock } = setup('2026-12-23T02:00:00.000Z');
    await service.recordSale(SALE);
    expect(await release.releaseDue()).toEqual({
      released: 0,
      waitingAccount: 0,
      failed: 0,
      stuck: [],
      complete: true,
    });
    clock.value = new Date('2026-12-23T04:00:00.000Z');
    expect((await release.releaseDue()).released).toBe(1);
    expect(transfers.createTransfer).toHaveBeenCalledWith(
      expect.objectContaining({
        amountMinor: 9000,
        destinationAccountId: 'acct_1',
        sourceChargeId: 'ch_1',
        idempotencyKey: 'tr_po_ticket_order_ord_1',
      })
    );
    expect((await release.releaseDue()).released).toBe(0);
  });

  it('conta sem repasses habilitados: a entrada espera', async () => {
    const { service, release, transfers } = setup(undefined, null);
    await service.recordSale(SALE);
    expect(await release.releaseDue()).toEqual({
      released: 0,
      waitingAccount: 1,
      failed: 0,
      stuck: [],
      complete: true,
    });
    expect(transfers.createTransfer).not.toHaveBeenCalled();
  });

  it('reembolso antes do repasse recalcula a parte do proprietário e conta uma vez', async () => {
    const { service, repo } = setup();
    await service.recordSale(SALE);
    const refund = { ...SALE, refundKey: 'ref_1', amountMinor: 5300, buyerFeesMinor: 300 };
    await service.applyRefund(refund);
    await service.applyRefund(refund);
    expect(repo.rows.get('po_ticket_order_ord_1')?.partnerAmountMinor).toBe(4500);
    await service.applyRefund({ ...refund, refundKey: 'ref_2' });
    expect(repo.rows.get('po_ticket_order_ord_1')).toMatchObject({
      status: 'canceled',
      canceledReason: 'fully_refunded',
      partnerAmountMinor: 0,
    });
  });

  it('contestação segura o repasse; ganha ou a plataforma arca volta à fila, sem prova cancela', async () => {
    const { service, release, repo } = setup();
    await service.recordSale(SALE);
    await service.holdForDispute('pi_1');
    expect((await release.releaseDue()).released).toBe(0);
    await service.closeDispute('pi_1', 'won');
    expect(repo.rows.get('po_ticket_order_ord_1')?.status).toBe('pending');
    await service.holdForDispute('pi_1');
    await service.closeDispute('pi_1', 'lost_platform_absorbs');
    expect(repo.rows.get('po_ticket_order_ord_1')?.status).toBe('pending');
    await service.holdForDispute('pi_1');
    await service.closeDispute('pi_1', 'lost_partner_pays');
    expect(repo.rows.get('po_ticket_order_ord_1')).toMatchObject({
      status: 'canceled',
      canceledReason: 'dispute_lost',
      partnerAmountMinor: 0,
    });
  });

  it('contestação perdida sem prova depois do repasse vira dívida do CNPJ (D16)', async () => {
    const { service, release, debtRows } = setup();
    await service.recordSale(SALE);
    await release.releaseDue();
    await service.closeDispute('pi_1', 'lost_platform_absorbs');
    expect(debtRows.rows.size).toBe(0);
    await service.closeDispute('pi_1', 'lost_partner_pays');
    expect([...debtRows.rows.values()]).toEqual([
      expect.objectContaining({ reason: 'dispute_lost', accountKey: 'key-1', amountMinor: 9000 }),
    ]);
  });

  it('reembolso depois do repasse vira dívida pela diferença (B29)', async () => {
    const { service, release, repo, debtRows } = setup();
    await service.recordSale(SALE);
    await release.releaseDue();
    const refund = { ...SALE, refundKey: 'ref_1', amountMinor: 5300, buyerFeesMinor: 300 };
    await service.applyRefund(refund);
    await service.applyRefund(refund);
    expect(repo.rows.get('po_ticket_order_ord_1')).toMatchObject({
      status: 'released',
      partnerAmountMinor: 4500,
    });
    expect([...debtRows.rows.values()]).toEqual([
      expect.objectContaining({ reason: 'post_release_refund', amountMinor: 4500 }),
    ]);
  });

  it('dívida vencida sai do repasse e a transferência leva o resto', async () => {
    const { service, release, transfers, debts, repo, clock } = setup('2026-12-20T00:00:00.000Z');
    await debts.createDebt({
      accountKey: 'key-1',
      reason: 'cancellation_penalty',
      referenceType: 'booking_slot',
      referenceId: 'slot-1',
      amountMinor: 2500,
    });
    await service.recordSale(SALE);
    clock.value = new Date('2026-12-23T04:00:00.000Z');
    await release.releaseDue();
    expect(transfers.createTransfer).toHaveBeenCalledWith(
      expect.objectContaining({ amountMinor: 6500 })
    );
    expect(repo.rows.get('po_ticket_order_ord_1')).toMatchObject({
      status: 'released',
      offsetMinor: 2500,
    });
  });

  it('transferência que falhou depois do desconto: a nova rodada desconta o mesmo valor', async () => {
    const { service, release, transfers, debts, repo, clock } = setup('2026-12-20T00:00:00.000Z');
    await debts.createDebt({
      accountKey: 'key-1',
      reason: 'cancellation_penalty',
      referenceType: 'booking_slot',
      referenceId: 'slot-1',
      amountMinor: 2500,
    });
    await service.recordSale(SALE);
    clock.value = new Date('2026-12-23T04:00:00.000Z');
    const log = vi.spyOn(console, 'error').mockImplementation(() => undefined);
    const refusal = Object.assign(new Error('acct_1 recusou'), { code: 'account_closed' });
    transfers.createTransfer.mockRejectedValueOnce(refusal);
    expect((await release.releaseDue()).failed).toBe(1);
    expect(log).toHaveBeenCalledWith(expect.anything(), 'falhou', {
      entryId: 'po_ticket_order_ord_1',
      code: 'account_closed',
    });
    await release.releaseDue();
    expect(transfers.createTransfer).toHaveBeenLastCalledWith(
      expect.objectContaining({ amountMinor: 6500 })
    );
    expect(repo.rows.get('po_ticket_order_ord_1')?.offsetMinor).toBe(2500);
  });

  it('dívida que consome todo o repasse: libera sem transferir', async () => {
    const { service, release, transfers, debts, repo, clock } = setup('2026-12-20T00:00:00.000Z');
    await debts.createDebt({
      accountKey: 'key-1',
      reason: 'dispute_lost',
      referenceType: 'ticket_order',
      referenceId: 'ord_0',
      amountMinor: 20000,
    });
    await service.recordSale(SALE);
    clock.value = new Date('2026-12-23T04:00:00.000Z');
    expect((await release.releaseDue()).released).toBe(1);
    expect(transfers.createTransfer).not.toHaveBeenCalled();
    expect(repo.rows.get('po_ticket_order_ord_1')?.offsetMinor).toBe(9000);
  });

  it('reagendamento move o prazo do repasse para 48 h depois da nova data (D16)', async () => {
    const { service, release, repo } = setup();
    await service.recordSale(SALE);
    await service.reschedule('ticket_order', 'ord_1', {
      startsAt: '2026-12-27T23:00:00.000Z',
      endsAt: '2026-12-28T03:00:00.000Z',
    });
    expect(repo.rows.get('po_ticket_order_ord_1')).toMatchObject({
      serviceStartsAt: '2026-12-27T23:00:00.000Z',
      serviceEndsAt: '2026-12-28T03:00:00.000Z',
      releaseAt: '2026-12-30T03:00:00.000Z',
    });
    expect((await release.releaseDue()).released).toBe(0);
  });

  it('dia do dinheiro: vale o que vier depois entre o repasse e o prazo do Stripe (D56)', async () => {
    const { service, release, clock, gateway } = setup();
    gateway.getChargeSettlement.mockResolvedValue({
      method: 'card',
      availableOn: '2027-01-10T03:00:00.000Z',
    });
    await service.recordSale(SALE);
    const view = async () => (await service.listForAccounts(['key-1'], 10)).data[0];
    expect(await view()).toMatchObject({
      method: 'card',
      units: 2,
      expectedAt: '2027-01-10T03:00:00.000Z',
      arrived: false,
    });

    // A transferência já saiu, mas o Stripe ainda segura o dinheiro da compra.
    await release.releaseDue();
    expect(await view()).toMatchObject({ status: 'released', arrived: false });
    clock.value = new Date('2027-01-10T12:00:00.000Z');
    expect(await view()).toMatchObject({ status: 'released', arrived: true });
  });

  it('Stripe sem a data na confirmação: a venda entra assim mesmo e a data é completada depois', async () => {
    const { service, repo, gateway } = setup();
    vi.spyOn(console, 'error').mockImplementation(() => undefined);
    gateway.getChargeSettlement.mockRejectedValueOnce(new Error('fora do ar'));
    const entry = await service.recordSale(SALE);
    expect(entry).toMatchObject({ method: null, availableOn: null });

    gateway.getChargeSettlement.mockResolvedValueOnce({ method: 'pix', availableOn: null });
    expect(await service.fillSettlements()).toBe(0);
    expect(await service.fillSettlements()).toBe(1);
    expect(repo.rows.get(entry.id)).toMatchObject({
      method: 'card',
      availableOn: '2026-12-20T03:00:00.000Z',
    });
    expect(await service.fillSettlements()).toBe(0);
  });

  it('extrato: só os CNPJs pedidos, mais recentes primeiro, sem IDs do Stripe', async () => {
    const { service, clock } = setup('2026-12-01T00:00:00.000Z');
    await service.recordSale({ ...SALE, title: 'Festival' });
    clock.value = new Date('2026-12-02T00:00:00.000Z');
    await service.recordSale({ ...SALE, referenceId: 'ord_2', paymentIntentId: 'pi_2' });
    await service.recordSale({
      ...SALE,
      referenceId: 'ord_3',
      paymentIntentId: 'pi_3',
      accountKey: 'key-2',
    });
    const first = await service.listForAccounts(['key-1'], 1);
    expect(first.data.map((entry) => entry.referenceId)).toEqual(['ord_2']);
    expect(first.nextCursor).toBe('po_ticket_order_ord_2');
    const second = await service.listForAccounts(['key-1'], 1, first.nextCursor ?? undefined);
    expect(second.data[0]).toMatchObject({ referenceId: 'ord_1', title: 'Festival' });
    expect(JSON.stringify(second.data)).not.toMatch(/pi_|ch_|chargeId|paymentIntentId/);
    // 106,00 = 6,00 de taxa de serviço + 10,00 de taxa da plataforma + 90,00 do proprietário.
    expect(second.data[0]).toMatchObject({
      grossMinor: 10600,
      buyerFeesMinor: 600,
      platformFeeMinor: 1000,
      partnerAmountMinor: 9000,
    });
  });
});
