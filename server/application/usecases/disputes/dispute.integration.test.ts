import { beforeEach, describe, expect, it, vi } from 'vitest';
import type { AuditEntryInput } from '../../../domain/audit';
import type { InMemoryCaseStore } from '../../../domain/casework/adapters/inMemoryCaseStore';
import type { InMemoryDisputeAdapter } from '../../../domain/payment/adapters/inMemoryDisputeAdapter';
import type { InMemoryPayoutEntryAdapter } from '../../../domain/payment/adapters/inMemoryPayoutEntryAdapter';
import type { ProviderDispute } from '../../../domain/payment/ports/disputeGatewayPort';
import type { StaffActor, StaffRoleId } from '../../../domain/staff';

const world = vi.hoisted(() => ({
  store: null as unknown as InMemoryCaseStore,
  rows: null as unknown as InMemoryDisputeAdapter,
  entries: null as unknown as InMemoryPayoutEntryAdapter,
  provider: null as unknown as ProviderDispute,
  defenses: [] as unknown[],
  debts: vi.fn(),
  usedAt: null as string | null,
  orderStatus: 'paid',
  referenceType: 'ticket_order',
  paymentStatus: 'succeeded',
  occurrence: { id: 'occ_1', status: 'scheduled' } as Record<string, string>,
  notices: [] as { type: string; recipientUid: string; dedupeKey: string; params: unknown }[],
  audit: [] as AuditEntryInput[],
}));

vi.mock('../../../domain/casework/factory', async () => {
  const { CaseService } = await import('../../../domain/casework/services/caseService');
  const { CaseDeskService } = await import('../../../domain/casework/services/caseDeskService');
  const { CaseDisputeService } = await import(
    '../../../domain/casework/services/caseDisputeService'
  );
  return {
    getCaseService: () => new CaseService(world.store),
    getCaseDeskService: () => new CaseDeskService(world.store),
    getCaseDisputeService: () => new CaseDisputeService(world.store),
  };
});
vi.mock('../../../domain/payment/factory', async () => {
  const { DisputeService } = await import('../../../domain/payment/services/disputeService');
  const { PayoutService } = await import('../../../domain/payment/services/payoutService');
  const { PartnerShareService } = await import(
    '../../../domain/payment/services/partnerShareService'
  );
  const { InMemoryRefundRecoveryAdapter } = await import(
    '../../../domain/payment/adapters/inMemoryRefundRecoveryAdapter'
  );
  const gateway = {
    getDispute: async () => world.provider,
    sendDefense: async (_id: string, defense: unknown) => {
      world.defenses.push(defense);
      world.provider = { ...world.provider, needsResponse: false, defenseSent: true };
      return world.provider;
    },
    acceptDispute: async () => {
      world.provider = { ...world.provider, needsResponse: false, result: 'lost' };
      return world.provider;
    },
  };
  return {
    get disputeService() {
      return new DisputeService(world.rows, gateway);
    },
    get payoutService() {
      return new PayoutService(
        world.entries,
        { createTransfer: vi.fn() },
        { getPayoutDestination: vi.fn() },
        { offsetFromPayout: vi.fn(), createDebt: world.debts },
        { getChargeSettlement: async () => ({ method: 'card' as const, availableOn: null }) }
      );
    },
    get partnerShareService() {
      return new PartnerShareService(new InMemoryRefundRecoveryAdapter(), world.entries, {
        offsetFromPayout: vi.fn(),
      });
    },
    stripePaymentService: {
      getPaymentReference: async () => ({
        referenceType: world.referenceType,
        referenceId: 'ord_1',
        status: world.paymentStatus,
        payerUid: 'ana',
        amountMinor: 12_000,
      }),
      updateTransactionStatus: async (_id: string, status: string) => {
        world.paymentStatus = status;
      },
      reopenWonDispute: async () => undefined,
    },
  };
});
vi.mock('../refunds/settleRefundsByDisputeApplicationUseCase', () => ({
  settleRefundsByDisputeApplicationUseCase: vi.fn(),
}));
vi.mock('../../../domain/ticketing', () => ({
  OrderNotFoundError: class extends Error {},
  TicketingDomainError: class extends Error {},
  getFirstCheckInOfOrderUseCase: async () => world.usedAt,
  getTicketOrderUseCase: async () => ({
    tickets: [],
    order: {
      id: 'ord_1',
      code: 'UG-9PWC-5T4H',
      buyerId: 'ana',
      eventListingId: 'ev_1',
      occurrenceId: 'occ_1',
      ticketCount: 1,
      status: world.orderStatus,
      totalMinor: 12_000,
      createdAt: '2026-11-20T17:00:00.000Z',
      paidAt: '2026-11-20T17:03:00.000Z',
      buyerSnapshot: { name: 'Ana Souza' },
      salesPolicySnapshot: { cancellationPolicy: 'flexible' },
      termsAcceptance: { version: '2026-11-07', acceptedAt: '2026-11-20T17:03:00.000Z' },
      eventSnapshot: {
        title: 'Forró na Duna',
        startsAt: '2026-11-29T01:00:00.000Z',
        timeZone: 'America/Fortaleza',
      },
    },
  }),
  markTicketOrderDisputedUseCase: async () => {
    world.orderStatus = 'disputed';
  },
  endDisputedTicketOrderUseCase: async () => {
    if (world.orderStatus === 'disputed') world.orderStatus = 'refunded';
  },
  restoreDisputedTicketOrderUseCase: async () => {
    world.orderStatus = 'paid';
    return { id: 'ord_1', occurrenceId: 'occ_1', status: 'paid' };
  },
}));
vi.mock('../../../domain/bookings', () => ({ BookingDomainError: class extends Error {} }));
vi.mock('../../../domain/events', () => ({
  getEventListingByIdUseCase: async () => ({ ownerId: 'partner', title: 'Forró na Duna' }),
  getEventOccurrenceByIdUseCase: async () => world.occurrence,
}));
vi.mock('../bookings/refundCanceledSlotBookingApplicationUseCase', () => ({
  refundCanceledSlotBookingApplicationUseCase: vi.fn(),
}));
vi.mock('../processTicketRefundApplicationUseCase', () => ({
  processTicketRefundApplicationUseCase: async () => undefined,
}));
vi.mock('../payouts/chargeCancellationPenaltyApplicationUseCase', () => ({
  chargeCancellationPenaltyApplicationUseCase: async () => 2_400,
}));
vi.mock('../../../domain/users', () => ({
  getUserProfileUseCase: async () => ({ preferredLocale: 'fr' }),
}));
vi.mock('../../../domain/audit', () => ({
  recordAuditEntryUseCase: async (entry: AuditEntryInput) => {
    world.audit.push(entry);
  },
}));
vi.mock('../../../domain/notifications', () => ({
  createNotificationUseCase: async (notice: (typeof world.notices)[number]) => {
    if (world.notices.some((sent) => sent.dedupeKey === notice.dedupeKey)) return;
    world.notices.push(notice);
  },
  getPurchaseEmailSentAtUseCase: async () => '2026-11-20T17:04:00.000Z',
}));

import { getPartnerRepliedAtUseCase, writeCaseMessageUseCase } from '../../../domain/casework';
import { InMemoryCaseStore as CaseStore } from '../../../domain/casework/adapters/inMemoryCaseStore';
import { InMemoryDisputeAdapter as Rows } from '../../../domain/payment/adapters/inMemoryDisputeAdapter';
import { InMemoryPayoutEntryAdapter as Entries } from '../../../domain/payment/adapters/inMemoryPayoutEntryAdapter';
import { PayoutService } from '../../../domain/payment/services/payoutService';
import { STAFF_ROLES } from '../../../domain/staff';
import { acceptDisputeApplicationUseCase } from '../support/desk/dispute/acceptDisputeApplicationUseCase';
import { concludeDisputeApplicationUseCase } from '../support/desk/dispute/concludeDisputeApplicationUseCase';
import { sendDisputeDefenseApplicationUseCase } from '../support/desk/dispute/sendDisputeDefenseApplicationUseCase';
import { reapplyOpenDisputeApplicationUseCase } from './reapplyOpenDisputeApplicationUseCase';
import { reconcileDisputeApplicationUseCase } from './reconcileDisputeApplicationUseCase';
import { settleOverdueDisputesApplicationUseCase } from './settleOverdueDisputesApplicationUseCase';

const DAY_MS = 86_400_000;
const inDays = (days: number) => new Date(Date.now() + days * DAY_MS).toISOString();

function staff(uid: string, roleIds: StaffRoleId[], money = true): StaffActor {
  return {
    member: { uid, isOwner: false, displayName: 'Lia M.', declaredAccountUids: [], grants: [] },
    permissions: new Set(roleIds.flatMap((id) => STAFF_ROLES[id].permissions)),
    roleIds,
    recentSecondFactor: false,
    secondFactorForMoney: money,
  } as unknown as StaffActor;
}
const analyst = staff('lia', ['financeAnalyst']);

const reconcile = () => reconcileDisputeApplicationUseCase('dp_1', 'pi_1');
const bank = (over: Partial<ProviderDispute>) => {
  world.provider = { ...world.provider, ...over };
  return reconcile();
};
const theCase = async () => {
  const [found] = await world.store.listBySubject('ticket_order', 'ord_1', 10);
  if (!found) throw new Error('sem caso');
  return found;
};
const claimed = async (uid = 'lia') => {
  const { id } = await theCase();
  await world.store.update(id, (current) => ({
    next: { ...current, state: 'claimed', assigneeUid: uid },
    events: [],
  }));
  return id;
};
const entry = () => world.entries.rows.get('po_ticket_order_ord_1');
const row = () => world.rows.rows.get('dp_1');
const sent = () => world.notices.map((notice) => [notice.type, notice.recipientUid]);

beforeEach(async () => {
  vi.spyOn(console, 'error').mockImplementation(() => undefined);
  world.store = new CaseStore();
  world.rows = new Rows();
  world.entries = new Entries();
  world.defenses = [];
  world.debts.mockReset();
  world.usedAt = null;
  world.orderStatus = 'paid';
  world.referenceType = 'ticket_order';
  world.paymentStatus = 'succeeded';
  world.occurrence = { id: 'occ_1', status: 'scheduled' };
  world.notices = [];
  world.audit = [];
  world.provider = {
    id: 'dp_1',
    method: 'card',
    amountMinor: 12_000,
    reason: 'fraudulent',
    inquiry: false,
    openedAt: inDays(0),
    responseDueAt: inDays(8),
    needsResponse: true,
    defenseSent: false,
    result: null,
  };
  await new PayoutService(
    world.entries,
    { createTransfer: vi.fn() },
    { getPayoutDestination: vi.fn() },
    { offsetFromPayout: vi.fn(), createDebt: world.debts },
    { getChargeSettlement: async () => ({ method: 'card' as const, availableOn: null }) }
  ).recordSale({
    referenceType: 'ticket_order',
    referenceId: 'ord_1',
    code: 'UG-9PWC-5T4H',
    accountKey: 'key-1',
    paymentIntentId: 'pi_1',
    chargeId: 'ch_1',
    grossMinor: 12_000,
    buyerFeesMinor: 0,
    platformFeeMinor: 1_200,
    serviceStartsAt: '2026-12-20T23:00:00.000Z',
    timeZone: 'America/Fortaleza',
    units: 2,
    serviceEndsAt: '2099-11-29T05:00:00.000Z',
  });
});

describe('contestação no cartão, do aviso do Stripe ao fim (D56)', () => {
  it('aberta: trava a compra, segura o repasse, abre um caso com o prazo do banco e avisa os dois', async () => {
    await reconcile();
    await reconcile();
    expect(world.orderStatus).toBe('disputed');
    expect(entry()?.holdReasons).toEqual(['dispute']);
    const supportCase = await theCase();
    expect(supportCase).toMatchObject({
      topic: 'dispute',
      queue: 'finance',
      requesterUid: 'partner',
      locale: 'fr',
      dueAt: world.provider.responseDueAt,
    });
    expect(row()).toMatchObject({
      caseId: supportCase.id,
      status: 'open',
      seller: { amountMinor: 10_800, paidOut: false },
    });
    expect(sent()).toEqual([
      ['purchase_disputed', 'ana'],
      ['sale_disputed', 'partner'],
    ]);
  });

  it('o aviso chega antes do pagamento: confirmada a compra, segura o repasse e mostra o valor dele', async () => {
    const sale = entry();
    if (!sale) throw new Error('sem repasse');
    world.entries.rows.clear();
    await reconcile();
    expect(row()).toMatchObject({ seller: null });

    world.entries.rows.set(sale.id, sale);
    await reapplyOpenDisputeApplicationUseCase('pi_1');
    expect(entry()?.holdReasons).toEqual(['dispute']);
    expect(row()).toMatchObject({
      status: 'open',
      seller: { amountMinor: 10_800, paidOut: false },
    });
    expect(sent()).toHaveLength(2);
    expect(await world.store.listBySubject('ticket_order', 'ord_1', 10)).toHaveLength(1);
  });

  it('pagamento sem contestação não muda nada', async () => {
    await reapplyOpenDisputeApplicationUseCase('pi_1');
    expect(world.orderStatus).toBe('paid');
    expect(entry()?.holdReasons ?? []).toEqual([]);
  });

  it('ganha: a compra volta a valer, o repasse solta e o caso termina', async () => {
    await reconcile();
    await bank({ result: 'won', needsResponse: false });
    // O aviso de abertura que chega atrasado não trava a compra de novo.
    await reconcile();
    expect(world.orderStatus).toBe('paid');
    expect(entry()).toMatchObject({ status: 'pending', partnerAmountMinor: 10_800 });
    expect(await theCase()).toMatchObject({ state: 'resolved', outcome: 'dispute_won' });
    expect(sent().slice(2)).toEqual([
      ['purchase_dispute_kept', 'ana'],
      ['sale_dispute_won', 'partner'],
    ]);
  });

  it('ganha com a data cancelada pelo parceiro: só ele é avisado, da multa', async () => {
    await reconcile();
    world.occurrence = { id: 'occ_1', status: 'canceled', canceledBy: 'partner' };
    await bank({ result: 'won', needsResponse: false });
    expect(sent().slice(2)).toEqual([['sale_dispute_penalty', 'partner']]);
    expect(world.notices.at(-1)?.params).toMatchObject({ amountMinor: 2_400 });
  });

  it('perdida com entrada registrada: o Use Guide cobre, e o parceiro recebe', async () => {
    world.usedAt = '2026-11-29T01:41:00.000Z';
    await reconcile();
    await bank({ result: 'lost', needsResponse: false });
    expect(entry()).toMatchObject({ status: 'pending', partnerAmountMinor: 10_800 });
    // O banco já devolveu: a compra não fica "em disputa" para sempre.
    expect(world.orderStatus).toBe('refunded');
    expect(await theCase()).toMatchObject({ outcome: 'dispute_platform_pays' });
    expect(sent().slice(2)).toEqual([
      ['purchase_dispute_returned', 'ana'],
      ['sale_dispute_covered', 'partner'],
    ]);
  });

  it('perdida sem prova e com o prazo do parceiro vencido: o valor sai do repasse', async () => {
    await bank({ openedAt: inDays(-30), responseDueAt: inDays(-10) });
    await bank({ result: 'lost', needsResponse: false });
    expect(entry()).toMatchObject({ status: 'canceled', canceledReason: 'dispute_lost' });
    expect(await theCase()).toMatchObject({ outcome: 'dispute_partner_pays' });
    expect(world.notices.at(-1)).toMatchObject({
      type: 'sale_dispute_lost',
      params: { amountMinor: 10_800 },
    });
  });

  it('defesa: vai uma vez, em dois idiomas, com a prova e sem o nome do comprador', async () => {
    world.usedAt = '2026-11-29T01:41:00.000Z';
    await reconcile();
    const id = await claimed();
    await sendDisputeDefenseApplicationUseCase(analyst, id, 'O grupo entrou junto.');
    expect(world.defenses).toHaveLength(1);
    const text = JSON.stringify(world.defenses[0]);
    expect(text).toContain('foram enviados por e-mail em 20 de novembro de 2026');
    expect(text).toContain('were emailed on November 20, 2026');
    expect(text).toContain('Uso registrado no local em 28 de novembro de 2026');
    expect(text).toContain('November 28, 2026');
    expect(text).toContain('O grupo entrou junto.');
    expect(text).not.toContain('Ana');
    expect(await theCase()).toMatchObject({ state: 'waiting', waitingFor: 'bank' });
    expect(world.audit.at(-1)).toMatchObject({ action: 'case.dispute.defend', area: 'finance' });
    await expect(sendDisputeDefenseApplicationUseCase(analyst, id, '')).rejects.toMatchObject({
      code: 'DISPUTE_WRONG_STEP',
    });
  });

  it('defesa e aceite pedem o caso assumido e a segunda etapa da última hora', async () => {
    await reconcile();
    const { id } = await theCase();
    await expect(sendDisputeDefenseApplicationUseCase(analyst, id, '')).rejects.toMatchObject({
      code: 'CASE_NOT_YOURS',
    });
    await claimed();
    await expect(
      acceptDisputeApplicationUseCase(staff('lia', ['financeAnalyst'], false), id, {
        reason: 'buyer_right',
        note: '',
      })
    ).rejects.toMatchObject({ code: 'STEP_UP_REQUIRED' });
    expect(row()?.accepted).toBeNull();
  });

  it('aceita: o banco encerra na hora, e a equipe espera a resposta do parceiro', async () => {
    await reconcile();
    const id = await claimed();
    const after = await acceptDisputeApplicationUseCase(analyst, id, {
      reason: 'no_evidence',
      note: '',
    });
    expect(row()).toMatchObject({ status: 'deciding', accepted: { by: 'lia' } });
    expect(after).toMatchObject({ state: 'claimed', waitingFor: null });
    expect(sent().at(-1)).toEqual(['purchase_dispute_returned', 'ana']);
  });

  it('a consulta que vira contestação pede outra defesa', async () => {
    await bank({ inquiry: true });
    const id = await claimed();
    await expect(
      acceptDisputeApplicationUseCase(analyst, id, { reason: 'other', note: '' })
    ).rejects.toMatchObject({ code: 'DISPUTE_WRONG_STEP' });
    await sendDisputeDefenseApplicationUseCase(analyst, id, '');
    await bank({ inquiry: false, needsResponse: true, defenseSent: false });
    expect(row()?.defense).toBeNull();
  });

  it('plano contestado não tem venda: não abre caso nem avisa', async () => {
    world.referenceType = 'plan_payment';
    await reconcile();
    await bank({ result: 'lost', needsResponse: false });
    expect(world.notices).toEqual([]);
    expect(row()).toMatchObject({ status: 'closed', outcome: 'lost_platform_absorbs' });
  });
});

describe('contestação de Pix: o banco já decidiu (D56)', () => {
  const pix = () =>
    bank({ method: 'pix', responseDueAt: null, needsResponse: false, result: 'lost' });

  it('sem entrada: devolve ao comprador, avisa o parceiro e espera 5 dias por ele', async () => {
    await pix();
    await pix();
    expect(row()).toMatchObject({
      status: 'deciding',
      code: 'UG-9PWC-5T4H',
      units: 1,
      timeZone: 'America/Fortaleza',
    });
    expect(world.orderStatus).toBe('refunded');
    expect(entry()?.holdReasons).toEqual(['dispute']);
    expect(sent()).toEqual([
      ['purchase_dispute_returned', 'ana'],
      ['sale_disputed', 'partner'],
    ]);
    const { id, state, dueAt } = await theCase();
    expect(state).toBe('queued');
    expect(dueAt).toBe(row()?.partnerReplyDueAt);
    const returned = (await world.store.listEvents(id, 50)).filter(
      (event) => event.type === 'dispute_returned'
    );
    expect(returned).toHaveLength(1);
  });

  it('a rotina diária encerra quem não respondeu a tempo e deixa quem respondeu com a equipe', async () => {
    await pix();
    expect(await settleOverdueDisputesApplicationUseCase()).toEqual({ settled: 0, failed: 0 });
    const expire = () =>
      world.rows.upsert('dp_1', (now) => now && { ...now, partnerReplyDueAt: inDays(-1) });
    await expire();
    const { id } = await theCase();
    await writeCaseMessageUseCase(id, 'partner', 'Tenho a foto da entrada.');
    expect(await getPartnerRepliedAtUseCase(id)).toEqual(expect.any(String));
    expect(await settleOverdueDisputesApplicationUseCase()).toEqual({ settled: 0, failed: 0 });

    world.store = new CaseStore();
    world.rows = new Rows();
    await pix();
    await expire();
    expect(await settleOverdueDisputesApplicationUseCase()).toEqual({ settled: 1, failed: 0 });
    expect(entry()).toMatchObject({ status: 'canceled', partnerAmountMinor: 0 });
  });

  it('concluir contra o parceiro espera a resposta ou o prazo dele', async () => {
    await pix();
    const id = await claimed();
    const noProof = { reason: 'no_proof', note: '' } as const;
    await expect(concludeDisputeApplicationUseCase(analyst, id, noProof)).rejects.toMatchObject({
      code: 'DISPUTE_WAITS_PARTNER',
    });
    await writeCaseMessageUseCase(id, 'partner', 'Não tenho registro.');
    expect(await concludeDisputeApplicationUseCase(analyst, id, noProof)).toMatchObject({
      state: 'resolved',
      outcome: 'dispute_partner_pays',
    });
    expect(world.audit.at(-1)).toMatchObject({
      action: 'case.dispute.conclude',
      reason: 'no_proof',
    });
  });

  it('com prova de fora do app o Use Guide cobre, até a alçada de quem decide', async () => {
    await pix();
    const id = await claimed();
    const proven = { reason: 'proof_outside_app', note: 'Foto na entrada.' } as const;
    await world.rows.upsert(
      'dp_1',
      (now) => now && { ...now, seller: { amountMinor: 20_001, paidOut: false } }
    );
    await expect(concludeDisputeApplicationUseCase(analyst, id, proven)).rejects.toMatchObject({
      code: 'DISPUTE_ABOVE_LIMIT',
    });
    await world.store.update(id, (current) => ({
      next: { ...current, queue: 'financeApprover', assigneeUid: 'marina' },
      events: [],
    }));
    await concludeDisputeApplicationUseCase(staff('marina', ['financeApprover']), id, proven);
    expect(entry()).toMatchObject({ status: 'pending', partnerAmountMinor: 10_800 });
    expect(row()).toMatchObject({ outcome: 'lost_platform_absorbs' });
  });

  it('quem não decide contestação não conclui', async () => {
    await pix();
    const id = await claimed();
    await expect(
      concludeDisputeApplicationUseCase(staff('lia', ['support1']), id, {
        reason: 'no_proof',
        note: '',
      })
    ).rejects.toMatchObject({ code: 'FORBIDDEN' });
  });
});
