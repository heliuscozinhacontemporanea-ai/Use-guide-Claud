import { beforeEach, describe, expect, it, vi } from 'vitest';
import { InMemoryDisputeAdapter } from '../adapters/inMemoryDisputeAdapter';
import type { ProviderDispute } from '../ports/disputeGatewayPort';
import { partnerReplyDueAt } from '../utils/disputeRules';
import { type DisputedSale, DisputeService } from './disputeService';

const OPENED = '2026-12-02T12:00:00.000Z';
const BANK_DUE = '2026-12-12T23:59:59.000Z';
const SALE: DisputedSale = {
  paymentIntentId: 'pi_1',
  referenceType: 'ticket_order',
  referenceId: 'ord_1',
  buyerUid: 'ana',
  sellerUid: 'partner',
  title: 'Forró na Duna',
  code: 'UG-9PWC-5T4H',
  units: 1,
  timeZone: 'America/Fortaleza',
  usedAt: null,
  seller: { amountMinor: 10_800, paidOut: false },
};
const CARD: ProviderDispute = {
  id: 'dp_1',
  method: 'card',
  amountMinor: 12_000,
  reason: 'fraudulent',
  inquiry: false,
  openedAt: OPENED,
  responseDueAt: BANK_DUE,
  needsResponse: true,
  defenseSent: false,
  result: null,
};
const PIX: ProviderDispute = {
  ...CARD,
  method: 'pix',
  responseDueAt: null,
  needsResponse: false,
  result: 'lost',
};
const DEFENSE = {
  service: 'Ingresso',
  serviceDate: '2026-11-28',
  cancellationPolicy: 'Flexível',
  summary: 'Resumo',
};

let provider: ProviderDispute;
let now: Date;
let store: InMemoryDisputeAdapter;
const sendDefense = vi.fn(async () => provider);
const acceptDispute = vi.fn(async () => provider);
const service = () =>
  new DisputeService(
    store,
    { getDispute: async () => provider, sendDefense, acceptDispute },
    () => now
  );

beforeEach(() => {
  provider = CARD;
  now = new Date('2026-12-02T13:00:00.000Z');
  store = new InMemoryDisputeAdapter();
  sendDefense.mockClear();
  acceptDispute.mockClear();
});

describe('prazo do parceiro numa contestação (D56)', () => {
  it('no cartão termina na véspera do prazo do banco, com pelo menos um dia', () => {
    expect(partnerReplyDueAt(OPENED, BANK_DUE)).toBe('2026-12-11T23:59:59.000Z');
    expect(partnerReplyDueAt(OPENED, '2026-12-03T00:00:00.000Z')).toBe('2026-12-03T12:00:00.000Z');
  });

  it('sem defesa possível (Pix), são 5 dias', () => {
    expect(partnerReplyDueAt(OPENED, null)).toBe('2026-12-07T12:00:00.000Z');
  });
});

describe('DisputeService (D56)', () => {
  it('acompanhar de novo atualiza prazo e prova, sem apagar o repasse conhecido nem o caso', async () => {
    await service().track('dp_1', SALE);
    await service().attachCase('dp_1', 'case-1');
    provider = { ...CARD, responseDueAt: '2026-12-15T23:59:59.000Z' };
    const { dispute, result } = await service().track('dp_1', {
      ...SALE,
      usedAt: '2026-11-29T01:41:00.000Z',
      seller: null,
    });
    expect(result).toBeNull();
    expect(dispute).toMatchObject({
      responseDueAt: '2026-12-15T23:59:59.000Z',
      // O prazo dito ao parceiro não muda depois.
      partnerReplyDueAt: '2026-12-11T23:59:59.000Z',
      usedAt: '2026-11-29T01:41:00.000Z',
      seller: SALE.seller,
      caseId: 'case-1',
    });
  });

  it('a defesa vai uma vez só; se já chegou ao banco, só registra o envio', async () => {
    await service().track('dp_1', SALE);
    provider = { ...CARD, needsResponse: false, defenseSent: true };
    const sent = await service().sendDefense('dp_1', 'nina', DEFENSE);
    expect(sent.defense).toEqual({ sentBy: 'nina', sentAt: now.toISOString() });
    expect(sendDefense).not.toHaveBeenCalled();
    await expect(service().sendDefense('dp_1', 'nina', DEFENSE)).rejects.toMatchObject({
      code: 'DISPUTE_WRONG_STEP',
    });
  });

  it('com o prazo do banco vencido ou no Pix, não há defesa a enviar', async () => {
    await service().track('dp_1', SALE);
    now = new Date('2026-12-13T12:00:00.000Z');
    await expect(service().sendDefense('dp_1', 'nina', DEFENSE)).rejects.toMatchObject({
      code: 'DISPUTE_DEFENSE_CLOSED',
    });
    provider = { ...PIX, result: null };
    await expect(service().sendDefense('dp_1', 'nina', DEFENSE)).rejects.toMatchObject({
      code: 'DISPUTE_DEFENSE_CLOSED',
    });
    expect(sendDefense).not.toHaveBeenCalled();
  });

  it('uma consulta do banco não pode ser aceita; o que já foi aceito não é defendido', async () => {
    provider = { ...CARD, inquiry: true };
    await service().track('dp_1', SALE);
    await expect(service().accept('dp_1', 'nina')).rejects.toMatchObject({
      code: 'DISPUTE_WRONG_STEP',
    });
    provider = CARD;
    await service().track('dp_1', SALE);
    await service().accept('dp_1', 'nina');
    expect(acceptDispute).toHaveBeenCalledTimes(1);
    await expect(service().sendDefense('dp_1', 'nina', DEFENSE)).rejects.toMatchObject({
      code: 'DISPUTE_WRONG_STEP',
    });
  });

  it('perdida sem prova espera o parceiro; concluir contra ele, só com a resposta ou o prazo vencido', async () => {
    provider = PIX;
    await service().track('dp_1', SALE);
    const decided = await service().recordBankDecision('dp_1', 'lost');
    expect(decided.status).toBe('deciding');
    // O aviso repetido não muda a data da decisão.
    now = new Date('2026-12-03T12:00:00.000Z');
    expect(await service().recordBankDecision('dp_1', 'lost')).toEqual(decided);
    const conclude = (replied: boolean) =>
      service().assertCanConclude('dp_1', 'lost_partner_pays', replied);
    await expect(conclude(false)).rejects.toMatchObject({ code: 'DISPUTE_WAITS_PARTNER' });
    await expect(conclude(true)).resolves.toMatchObject({ id: 'dp_1' });
    expect(await service().listOverdueReplies(10)).toEqual([]);
    now = new Date('2026-12-07T12:00:00.000Z');
    await expect(conclude(false)).resolves.toMatchObject({ id: 'dp_1' });
    expect(await service().listOverdueReplies(10)).toHaveLength(1);
  });

  it('cada pessoa lê só as próprias, sem o identificador do pagamento nem quem é a outra', async () => {
    await service().track('dp_1', SALE);
    expect(await service().listForBuyer('partner')).toEqual([]);
    expect(await service().listForBuyer('ana')).toEqual([
      {
        referenceType: 'ticket_order',
        referenceId: 'ord_1',
        method: 'card',
        amountMinor: 12_000,
        status: 'open',
        openedAt: OPENED,
        decidedAt: null,
      },
    ]);
    const [seller] = await service().listForSeller('partner');
    expect(seller).toMatchObject({ code: 'UG-9PWC-5T4H', units: 1, payoutMinor: 10_800 });
    const text = JSON.stringify(seller);
    for (const hidden of ['pi_1', 'ana', 'dp_1']) expect(text).not.toContain(hidden);
  });

  it('exclusão de conta tira a pessoa e deixa o registro do dinheiro (§7.5)', async () => {
    await service().track('dp_1', SALE);
    await service().erasePerson('ana');
    expect(store.rows.get('dp_1')).toMatchObject({
      buyerUid: null,
      sellerUid: 'partner',
      amountMinor: 12_000,
    });
  });
});
