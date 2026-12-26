import { beforeEach, describe, expect, it, vi } from 'vitest';
import type { AuditEntryInput } from '../../../../../domain/audit';
import type { SupportCase } from '../../../../../domain/casework';
import type { InMemoryCaseStore } from '../../../../../domain/casework/adapters/inMemoryCaseStore';
import type { StaffActor, StaffRoleId } from '../../../../../domain/staff';
import type { SupportPurchase } from '../../supportPurchase';

const world = vi.hoisted(() => ({
  store: null as unknown as InMemoryCaseStore,
  purchase: null as unknown as SupportPurchase,
  payoutStatus: 'on_hold' as string | null,
  partnerAmountMinor: 7_000,
  total: { paidMinor: 8_300, refundedMinor: 8_300, outsideRefundIds: ['re_fora'] },
  reference: { status: 'succeeded' } as { status: string } | null,
  audit: [] as AuditEntryInput[],
  notices: [] as { type: string; recipientUid: string; params: unknown }[],
  released: [] as string[],
  completed: [] as unknown[][],
  ticketRefunds: vi.fn(),
  cancelBooking: vi.fn(),
  proofHold: vi.fn(),
  mail: vi.fn(),
  returnPayment: vi.fn(),
}));

vi.mock('../../../../../domain/casework/factory', async () => {
  const { CasePaymentCheckService } = await import(
    '../../../../../domain/casework/services/casePaymentCheckService'
  );
  return { getCasePaymentCheckService: () => new CasePaymentCheckService(world.store) };
});
vi.mock('../../../../../domain/payment', () => ({
  getRefundedTotalUseCase: async () => world.total,
  getPaymentReferenceUseCase: async () => world.reference,
  getPayoutEntryForReferenceUseCase: async () =>
    world.payoutStatus
      ? {
          status: world.payoutStatus,
          partnerAmountMinor: world.partnerAmountMinor,
          releaseAt: '2099-01-01T00:00:00.000Z',
        }
      : null,
  isDueOutsideStripe: () => false,
  releasePayoutHoldUseCase: async (type: string, id: string, reason: string) => {
    world.released.push(`${type}/${id}/${reason}`);
  },
}));
vi.mock('../../../../../domain/ticketing', () => ({
  requestTicketRefundUseCase: world.ticketRefunds,
}));
vi.mock('../../../../../domain/bookings', () => ({
  cancelBookingByTeamUseCase: world.cancelBooking,
}));
vi.mock('../../../../../domain/audit', () => ({
  recordAuditEntryUseCase: async (entry: AuditEntryInput) => {
    world.audit.push(entry);
  },
}));
vi.mock('../../../../../domain/notifications', () => ({
  createNotificationUseCase: async (notice: (typeof world.notices)[number]) => {
    world.notices.push(notice);
  },
}));
vi.mock('../../../refunds/completeRefundApplicationUseCase', () => ({
  completeRefundApplicationUseCase: async (...args: unknown[]) => {
    world.completed.push(args);
  },
}));
vi.mock('../../../bookings/releaseServiceProofHold', () => ({
  releaseServiceProofHold: world.proofHold,
}));
vi.mock('../../../emails/queuePurchaseEmail', () => ({ queuePurchaseCanceledEmail: world.mail }));
vi.mock('../../../purchases/returnUnacceptedPaymentApplicationUseCase', () => ({
  returnUnacceptedPaymentApplicationUseCase: world.returnPayment,
}));
vi.mock('../../supportPurchase', async (original) => ({
  ...(await original<typeof import('../../supportPurchase')>()),
  loadSupportPurchase: async () => world.purchase,
}));

import { openPaymentCheckCaseUseCase } from '../../../../../domain/casework';
import { InMemoryCaseStore as CaseStore } from '../../../../../domain/casework/adapters/inMemoryCaseStore';
import { STAFF_ROLES } from '../../../../../domain/staff';
import { cancelOutsideRefundedPurchaseApplicationUseCase } from './cancelOutsideRefundedPurchaseApplicationUseCase';
import { keepOutsideRefundedPurchaseApplicationUseCase } from './keepOutsideRefundedPurchaseApplicationUseCase';
import { toOutsideRefundDeskView } from './paymentCheckDeskView';
import { returnUnmatchedPaymentApplicationUseCase } from './returnUnmatchedPaymentApplicationUseCase';

function actor(uid: string, roleId: StaffRoleId, money = true): StaffActor {
  return {
    member: {
      uid,
      isOwner: false,
      displayName: 'Lia A.',
      declaredAccountUids: uid === 'parente' ? ['ana'] : [],
      grants: [{ roleId }],
      orgId: 'use-guide',
    },
    permissions: new Set(STAFF_ROLES[roleId].permissions),
    roleIds: [roleId],
    recentSecondFactor: true,
    secondFactorForMoney: money,
  } as unknown as StaffActor;
}
const analyst = actor('lia', 'financeAnalyst');
const approver = actor('marina', 'financeApprover');
const DECISION = { reason: 'buyer_asked', note: 'Pediu pelo WhatsApp' } as const;

function purchaseOf(
  type: 'ticket_order' | 'booking',
  over: { status?: string; used?: boolean; totalMinor?: number; reason?: string } = {}
): SupportPurchase {
  const totalMinor = over.totalMinor ?? 8_300;
  const id = type === 'booking' ? 'bk_1' : 'ord_1';
  const row = { id, buyerId: 'ana', totalMinor, status: over.status };
  return {
    type,
    subject: { type, id, code: 'UG-4HQP-2C9T', title: 'Passeio de buggy', startsAt: null },
    buyerUid: 'ana',
    sellerUid: 'partner',
    totalMinor,
    ...(type === 'booking'
      ? {
          booking: {
            ...row,
            status: over.status ?? 'confirmed',
            checkIns: over.used ? [{}] : [],
            ...(over.reason ? { cancellation: { reason: over.reason } } : {}),
          },
        }
      : {
          order: { ...row, status: over.status ?? 'paid' },
          tickets: [{ id: 't1', status: over.used ? 'checked_in' : 'issued' }],
        }),
  } as unknown as SupportPurchase;
}

let caseId = '';
const current = async () => (await world.store.get(caseId)) as SupportCase;

async function found(
  topic: 'refund_outside_app' | 'payment_unmatched',
  { by = 'lia', late = true, amountMinor = 8_300 } = {}
): Promise<void> {
  const { supportCase } = await openPaymentCheckCaseUseCase({
    topic,
    subject: world.purchase.subject,
    linkId: 'pi_1',
    cause:
      topic === 'refund_outside_app'
        ? { code: 'refund_outside_app', facts: { amountMinor, paidMinor: 8_300 } }
        : {
            code: late ? 'payment_unmatched_late' : 'payment_unmatched_other',
            facts: { amountMinor },
          },
    relatedUids: ['ana', 'partner'],
    locale: 'pt-BR',
  });
  caseId = supportCase.id;
  await world.store.update(caseId, (latest) => ({
    next: { ...latest, state: 'claimed', assigneeUid: by },
    events: [],
  }));
}

beforeEach(() => {
  vi.clearAllMocks();
  world.store = new CaseStore();
  world.purchase = purchaseOf('ticket_order');
  world.payoutStatus = 'on_hold';
  world.total = { paidMinor: 8_300, refundedMinor: 8_300, outsideRefundIds: ['re_fora'] };
  world.reference = { status: 'succeeded' };
  world.audit = [];
  world.notices = [];
  world.released = [];
  world.completed = [];
  world.ticketRefunds.mockResolvedValue({ refund: { id: 'rf_1' } });
});

describe('reembolso feito fora do app: cancelar a compra (D56)', () => {
  it('ingresso: a compra termina com a devolução que já existe, sem outra, e avisa os dois lados', async () => {
    await found('refund_outside_app');
    const { code } = await current();
    await expect(
      cancelOutsideRefundedPurchaseApplicationUseCase(analyst, caseId, DECISION)
    ).resolves.toMatchObject({ state: 'resolved', outcome: 'purchase_canceled' });
    expect(world.ticketRefunds).toHaveBeenCalledWith(
      { uid: 'lia', admin: true },
      {
        orderId: 'ord_1',
        reason: `outside_refund ${code}`,
        idempotencyKey: 'outside_refund_ord_1',
      }
    );
    expect(world.completed).toEqual([
      [
        { kind: 'ticket', id: 'rf_1' },
        { reference: 're_fora', amountMinor: 0 },
      ],
    ]);
    expect(world.released).toEqual(['ticket_order/ord_1/refund']);
    expect(world.mail).toHaveBeenCalledTimes(1);
    expect(world.notices).toMatchObject([
      { type: 'purchase_canceled_by_team', recipientUid: 'ana', params: { amountMinor: 8_300 } },
      { type: 'sale_canceled_by_team', recipientUid: 'partner' },
    ]);
    expect(world.audit).toMatchObject([
      { action: 'case.outsideRefund.cancel', reason: 'buyer_asked' },
    ]);
  });

  it('reserva: a vaga volta à venda e a confirmação do serviço deixa de prender o repasse', async () => {
    world.purchase = purchaseOf('booking');
    await found('refund_outside_app');
    await cancelOutsideRefundedPurchaseApplicationUseCase(analyst, caseId, DECISION);
    expect(world.cancelBooking).toHaveBeenCalledWith('bk_1', 'lia', 'outside_refund');
    expect(world.completed).toEqual([
      [
        { kind: 'booking', id: 'bk_1' },
        { reference: 're_fora', amountMinor: 8_300 },
      ],
    ]);
    expect(world.proofHold).toHaveBeenCalledWith('bk_1');
  });

  it.each([
    [
      'só parte voltou',
      () => {
        world.total = { ...world.total, refundedMinor: 4_000 };
      },
    ],
    [
      'nada voltou fora do app',
      () => {
        world.total = { ...world.total, outsideRefundIds: [] };
      },
    ],
    [
      'já usada',
      () => {
        world.purchase = purchaseOf('ticket_order', { used: true });
      },
    ],
    [
      'repasse já enviado',
      () => {
        world.payoutStatus = 'released';
      },
    ],
  ])('%s: recusa e não muda nada', async (_name, change) => {
    await found('refund_outside_app');
    change();
    await expect(
      cancelOutsideRefundedPurchaseApplicationUseCase(analyst, caseId, DECISION)
    ).rejects.toMatchObject({ code: 'REFUND_NOT_AVAILABLE' });
    expect((await current()).state).toBe('claimed');
    expect([world.completed, world.released, world.audit, world.notices]).toEqual([[], [], [], []]);
  });

  it('a tentativa que parou no meio continua: cancelada sem concluir, ou concluída sem fechar', async () => {
    world.purchase = purchaseOf('booking', { status: 'canceled', reason: 'outside_refund' });
    await found('refund_outside_app');
    await cancelOutsideRefundedPurchaseApplicationUseCase(analyst, caseId, DECISION);
    expect(world.completed).toHaveLength(1);

    world.store = new CaseStore();
    world.purchase = purchaseOf('booking', { status: 'refunded' });
    await found('refund_outside_app');
    await cancelOutsideRefundedPurchaseApplicationUseCase(analyst, caseId, DECISION);
    expect(world.completed).toHaveLength(1);
    expect((await current()).outcome).toBe('purchase_canceled');
  });
});

describe('reembolso feito fora do app: manter a compra (D56)', () => {
  /** Voltaram R$ 10 de R$ 83: o que sobrou paga os R$ 70 do parceiro. */
  const PART = { paidMinor: 8_300, refundedMinor: 1_000, outsideRefundIds: ['re_fora'] };

  it('libera o repasse e registra; ninguém recebe aviso, porque nada mudou', async () => {
    world.total = PART;
    await found('refund_outside_app');
    await expect(
      keepOutsideRefundedPurchaseApplicationUseCase(analyst, caseId, DECISION)
    ).resolves.toMatchObject({ outcome: 'purchase_kept' });
    expect(world.released).toEqual(['ticket_order/ord_1/refund']);
    expect(world.notices).toEqual([]);
    expect(world.audit).toMatchObject([{ action: 'case.outsideRefund.keep' }]);
  });

  it('o que sobrou não paga a parte do parceiro: recusa, porque o Stripe não transfere', async () => {
    await found('refund_outside_app', { by: 'marina' });
    for (const refundedMinor of [8_300, 1_301]) {
      world.total = { ...PART, refundedMinor };
      await expect(
        keepOutsideRefundedPurchaseApplicationUseCase(approver, caseId, DECISION)
      ).rejects.toMatchObject({ code: 'REFUND_NOT_AVAILABLE' });
    }
    expect([world.released, world.audit]).toEqual([[], []]);
    expect((await current()).state).toBe('claimed');
  });

  it('repasse já enviado: o parceiro não perde nada, e a compra pode ser mantida', async () => {
    world.payoutStatus = 'released';
    await found('refund_outside_app');
    await keepOutsideRefundedPurchaseApplicationUseCase(analyst, caseId, DECISION);
    expect((await current()).outcome).toBe('purchase_kept');
  });

  it('acima de R$ 200, só o Aprovador; o valor é o do Stripe agora, e não o do caso', async () => {
    await found('refund_outside_app');
    world.total = { paidMinor: 90_000, refundedMinor: 20_001, outsideRefundIds: ['re_fora'] };
    await expect(
      keepOutsideRefundedPurchaseApplicationUseCase(analyst, caseId, DECISION)
    ).rejects.toMatchObject({ code: 'REFUND_ABOVE_LIMIT' });
    expect(world.released).toEqual([]);

    world.store = new CaseStore();
    await found('refund_outside_app', { by: 'marina' });
    await keepOutsideRefundedPurchaseApplicationUseCase(approver, caseId, DECISION);
    expect((await current()).outcome).toBe('purchase_kept');
  });

  it('a tela diz o que falta para cancelar e quem pode manter', async () => {
    await found('refund_outside_app', { amountMinor: 1_300 });
    const supportCase = await current();
    const view = (who: StaffActor) => toOutsideRefundDeskView(who, supportCase, world.purchase);
    await expect(view(analyst)).resolves.toEqual({
      refundedMinor: 1_300,
      paidMinor: 8_300,
      cancelBlock: 'partial',
      canDecide: true,
      keepBlock: null,
      partnerPix: null,
    });
    world.partnerAmountMinor = 7_001;
    await expect(view(analyst)).resolves.toMatchObject({
      keepBlock: 'transfer',
      partnerPix: { amountMinor: 7_001, from: '2099-01-01T00:00:00.000Z', block: 'early' },
    });
    await expect(view(actor('ana.s', 'support2'))).resolves.toMatchObject({ canDecide: false });
    await expect(
      toOutsideRefundDeskView(analyst, { ...supportCase, topic: 'payment' }, world.purchase)
    ).resolves.toBeNull();
  });
});

describe('pago sem compra que aceite: devolver (D56)', () => {
  it('prazo encerrado: devolve tudo e avisa o comprador', async () => {
    await found('payment_unmatched', { amountMinor: 5_300 });
    await expect(
      returnUnmatchedPaymentApplicationUseCase(analyst, caseId, { note: '' })
    ).resolves.toMatchObject({ outcome: 'payment_returned' });
    expect(world.returnPayment).toHaveBeenCalledWith({
      paymentIntentId: 'pi_1',
      purchase: world.purchase.subject,
      reason: 'late',
      buyer: { uid: 'ana', title: 'Passeio de buggy' },
      amountMinor: 5_300,
    });
    expect(world.audit).toMatchObject([{ action: 'case.payment.return', reason: 'payment_late' }]);
  });

  it('pagamento que não era daquela compra volta com o motivo certo (B149)', async () => {
    await found('payment_unmatched', { late: false });
    await returnUnmatchedPaymentApplicationUseCase(analyst, caseId, { note: '' });
    expect(world.returnPayment).toHaveBeenCalledWith(
      expect.objectContaining({
        reason: 'mismatch',
        buyer: { uid: 'ana', title: 'Passeio de buggy' },
      })
    );
  });

  it('já devolvido: só fecha o caso', async () => {
    world.reference = { status: 'refund_requested' };
    await found('payment_unmatched');
    await returnUnmatchedPaymentApplicationUseCase(analyst, caseId, { note: '' });
    expect(world.returnPayment).not.toHaveBeenCalled();
    expect((await current()).state).toBe('resolved');
  });

  it('o Stripe recusa: o caso continua aberto', async () => {
    world.returnPayment.mockRejectedValueOnce(new Error('sem saldo'));
    await found('payment_unmatched');
    await expect(
      returnUnmatchedPaymentApplicationUseCase(analyst, caseId, { note: '' })
    ).rejects.toThrow('sem saldo');
    expect((await current()).state).toBe('claimed');
  });
});

describe('quem decide (AGENTS.md §7.11)', () => {
  const decisions = [
    ['cancelar', 'refund_outside_app', cancelOutsideRefundedPurchaseApplicationUseCase],
    ['manter', 'refund_outside_app', keepOutsideRefundedPurchaseApplicationUseCase],
    ['devolver', 'payment_unmatched', returnUnmatchedPaymentApplicationUseCase],
  ] as const;

  it.each(decisions)(
    '%s: só o Financeiro, com o caso na mão e a segunda etapa',
    async (_n, topic, decide) => {
      await found(topic);
      for (const [who, code] of [
        [actor('lia', 'supportLead'), 'FORBIDDEN'],
        [actor('lia', 'financeAnalyst', false), 'STEP_UP_REQUIRED'],
        [actor('outra', 'financeAnalyst'), undefined],
        [actor('parente', 'financeAnalyst'), undefined],
      ] as const) {
        await expect(decide(who, caseId, DECISION)).rejects.toMatchObject(
          code ? { code } : { code: expect.any(String) }
        );
      }
      expect((await current()).state).toBe('claimed');
      expect([world.completed, world.released, world.audit]).toEqual([[], [], []]);
      expect(world.returnPayment).not.toHaveBeenCalled();
    }
  );

  it.each(decisions)('%s não vale para um caso de outro assunto', async (_n, topic, decide) => {
    await found(topic === 'payment_unmatched' ? 'refund_outside_app' : 'payment_unmatched');
    await expect(decide(analyst, caseId, DECISION)).rejects.toMatchObject({
      code: expect.any(String),
    });
    expect((await current()).state).toBe('claimed');
  });
});
