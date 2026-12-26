import { randomBytes } from 'node:crypto';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import type { AuditEntryInput } from '../../../../domain/audit';
import type { SupportCase } from '../../../../domain/casework';
import type { InMemoryCaseStore } from '../../../../domain/casework/adapters/inMemoryCaseStore';
import type { InMemoryPayoutEntryAdapter } from '../../../../domain/payment/adapters/inMemoryPayoutEntryAdapter';
import type { PartnerShareService } from '../../../../domain/payment/services/partnerShareService';
import type { PayoutService } from '../../../../domain/payment/services/payoutService';
import type { RefundPixPaymentService } from '../../../../domain/payment/services/refundPixPaymentService';
import type { RefundRecoveryInspector } from '../../../../domain/payment/services/refundRecoveryInspector';
import type { RefundRecoveryService } from '../../../../domain/payment/services/refundRecoveryService';
import type { StaffActor, StaffRoleId } from '../../../../domain/staff';

const world = vi.hoisted(() => ({
  store: null as unknown as InMemoryCaseStore,
  entries: null as unknown as InMemoryPayoutEntryAdapter,
  payouts: null as unknown as PayoutService,
  share: null as unknown as PartnerShareService,
  pix: null as unknown as RefundPixPaymentService,
  inspector: null as unknown as RefundRecoveryInspector,
  recoveries: null as unknown as RefundRecoveryService,
  audit: [] as AuditEntryInput[],
  notices: [] as { type: string; recipientUid: string; link: unknown }[],
  completed: vi.fn(),
  refunded: { paidMinor: 17_250, refundedMinor: 17_250, outsideRefundIds: ['re_fora'] },
}));

vi.mock('../../../../domain/casework/factory', async () => {
  const { CaseDeskService } = await import('../../../../domain/casework/services/caseDeskService');
  const { CaseRecoveryService } = await import(
    '../../../../domain/casework/services/caseRecoveryService'
  );
  const { CasePaymentCheckService } = await import(
    '../../../../domain/casework/services/casePaymentCheckService'
  );
  return {
    getCaseDeskService: () => new CaseDeskService(world.store),
    getCaseRecoveryService: () => new CaseRecoveryService(world.store),
    getCasePaymentCheckService: () => new CasePaymentCheckService(world.store),
  };
});
vi.mock('../../../../domain/payment/factory', () => ({
  get payoutService() {
    return world.payouts;
  },
  get partnerShareService() {
    return world.share;
  },
  get refundPixPaymentService() {
    return world.pix;
  },
  get refundRecoveryInspector() {
    return world.inspector;
  },
  get refundRecoveryService() {
    return world.recoveries;
  },
  providerActivity: { getRefundedTotal: async () => world.refunded },
  paymentAccountService: {
    getSeller: async () => ({ ownerUid: 'partner', legalName: 'BUGGY DA VILA LTDA' }),
  },
}));
vi.mock('../../../../domain/audit', () => ({
  recordAuditEntryUseCase: async (entry: AuditEntryInput) => {
    world.audit.push(entry);
  },
}));
vi.mock('../../../../domain/staff', async (original) => ({
  ...(await original<typeof import('../../../../domain/staff')>()),
  hasOtherStaffInRoleUseCase: async () => true,
}));
vi.mock('../../../../domain/users', () => ({
  getUserProfileUseCase: async () => ({
    firstName: 'Caio',
    lastName: 'Lima',
    preferredLocale: 'fr',
  }),
}));
vi.mock('../../../../domain/notifications', () => ({
  createNotificationUseCase: async (notice: (typeof world.notices)[number]) => {
    world.notices.push(notice);
  },
}));
vi.mock('../../refunds/completeRefundApplicationUseCase', () => ({
  completeRefundApplicationUseCase: world.completed,
}));
vi.mock('../../emails/queuePurchaseEmail', () => ({ queueRefundRefusedEmail: vi.fn() }));
vi.mock('../supportPurchase', async (original) => ({
  ...(await original<typeof import('../supportPurchase')>()),
  loadSupportPurchase: async () => ({
    type: 'booking',
    subject: SUBJECT,
    buyerUid: 'ana',
    sellerUid: 'partner',
    totalMinor: 17_250,
    booking: {
      id: 'bk_1',
      buyerId: 'ana',
      status: 'completed',
      totalMinor: 17_250,
      checkIns: [{}],
    },
  }),
}));

import { openPaymentCheckCaseUseCase } from '../../../../domain/casework';
import { InMemoryCaseStore as CaseStore } from '../../../../domain/casework/adapters/inMemoryCaseStore';
import { InMemoryPayoutEntryAdapter as Entries } from '../../../../domain/payment/adapters/inMemoryPayoutEntryAdapter';
import { InMemoryRefundRecoveryAdapter } from '../../../../domain/payment/adapters/inMemoryRefundRecoveryAdapter';
import { PartnerShareService as Share } from '../../../../domain/payment/services/partnerShareService';
import { PayoutService as Payouts } from '../../../../domain/payment/services/payoutService';
import { RefundPixPaymentService as Pix } from '../../../../domain/payment/services/refundPixPaymentService';
import { RefundRecoveryInspector as Inspector } from '../../../../domain/payment/services/refundRecoveryInspector';
import { RefundRecoveryService as Recoveries } from '../../../../domain/payment/services/refundRecoveryService';
import { STAFF_ROLES } from '../../../../domain/staff';
import { LocalFieldEncryptionAdapter } from '../../../../infrastructure/crypto/localFieldEncryptionAdapter';
import { informRefundPixKeyApplicationUseCase } from '../../refunds/informRefundPixKeyApplicationUseCase';
import { payPartnerByPixApplicationUseCase } from './paymentCheck/payPartnerByPixApplicationUseCase';
import { askAnotherPixKeyApplicationUseCase } from './refundRecovery/askAnotherPixKeyApplicationUseCase';
import { decideRefundPixApplicationUseCase } from './refundRecovery/decideRefundPixApplicationUseCase';
import { markRefundPaidByPixApplicationUseCase } from './refundRecovery/markRefundPaidByPixApplicationUseCase';
import { toRefundRecoveryDeskView } from './refundRecovery/refundRecoveryDeskView';
import { requestRefundPixApplicationUseCase } from './refundRecovery/requestRefundPixApplicationUseCase';
import { revealRefundPixKeyApplicationUseCase } from './refundRecovery/revealRefundPixKeyApplicationUseCase';

const SUBJECT = {
  type: 'booking',
  id: 'bk_1',
  code: 'UG-7K4M-9XWR',
  title: 'Passeio de buggy',
  startsAt: '2026-12-01T17:00:00.000Z',
  timeZone: 'America/Fortaleza',
  city: 'Jijoca de Jericoacoara',
} as const;
const RECOVERY = 'rr_partner_share_po_booking_bk_1';
const KEY = { kind: 'email', value: 'financeiro@exemplo.com' } as const;
const CODE = 'E12345678202612281530abcdefghijk';
const DECISION = { reason: 'by_mistake', note: '' } as const;

function actor(uid: string, roleId: StaffRoleId, money = true): StaffActor {
  return {
    member: {
      uid,
      isOwner: false,
      displayName: 'Lia A.',
      declaredAccountUids: [],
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

const casesOf = async (topic: SupportCase['topic']) =>
  (await world.store.listBySubject('booking', 'bk_1', 20)).filter((item) => item.topic === topic);
const claim = (id: string, uid: string) =>
  world.store.update(id, (latest) => ({
    next: { ...latest, state: 'claimed', waitingFor: null, assigneeUid: uid },
    events: [],
  }));

let foundId = '';

beforeEach(async () => {
  vi.clearAllMocks();
  world.store = new CaseStore();
  world.audit = [];
  world.notices = [];
  world.entries = new Entries();
  const now = () => new Date('2026-12-26T12:00:00.000Z');
  const debts = { offsetFromPayout: async () => 0, createDebt: vi.fn() };
  world.payouts = new Payouts(
    world.entries,
    { createTransfer: vi.fn() },
    { getPayoutDestination: vi.fn() },
    debts,
    { getChargeSettlement: async () => ({ method: 'pix' as const, availableOn: null }) },
    now
  );
  await world.payouts.recordSale({
    referenceType: 'booking',
    referenceId: 'bk_1',
    code: SUBJECT.code,
    accountKey: 'key-1',
    paymentIntentId: 'pi_1',
    chargeId: 'ch_1',
    grossMinor: 17_250,
    buyerFeesMinor: 2_250,
    platformFeeMinor: 0,
    serviceStartsAt: SUBJECT.startsAt,
    timeZone: SUBJECT.timeZone,
    units: 2,
    serviceEndsAt: '2026-12-01T21:00:00.000Z',
  });
  await world.payouts.hold('booking', 'bk_1', 'refund');
  const rows = new InMemoryRefundRecoveryAdapter();
  const gateway = { refundPayment: vi.fn(), listRefunds: vi.fn().mockResolvedValue([]) };
  world.inspector = new Inspector(
    rows,
    gateway,
    { getTransaction: async () => ({ status: 'refunded', amountMinor: 17_250 }) as never },
    world.entries,
    now
  );
  world.recoveries = new Recoveries(rows, gateway, world.payouts, world.inspector, now);
  world.share = new Share(rows, world.entries, debts, now);
  world.pix = new Pix(
    rows,
    world.inspector,
    new LocalFieldEncryptionAdapter({
      FIELD_ENCRYPTION_DEV_KEY: randomBytes(32).toString('base64'),
    }),
    now
  );
  const { supportCase } = await openPaymentCheckCaseUseCase({
    topic: 'refund_outside_app',
    subject: SUBJECT,
    linkId: 'pi_1',
    cause: { code: 'refund_outside_app', facts: { amountMinor: 17_250, paidMinor: 17_250 } },
    relatedUids: ['ana', 'partner'],
    locale: 'pt-BR',
  });
  foundId = supportCase.id;
  await claim(foundId, 'lia');
});

describe('devolvido pelo painel do Stripe depois do serviço: o parceiro recebe por Pix (B148)', () => {
  const start = async () => {
    await payPartnerByPixApplicationUseCase(analyst, foundId, DECISION);
    return (await casesOf('partner_pix'))[0] as SupportCase;
  };

  it('do pedido da chave ao Pix pago, com duas pessoas, sem mexer na compra', async () => {
    const pixCase = await start();
    expect((await casesOf('refund_outside_app'))[0]).toMatchObject({
      state: 'resolved',
      outcome: 'purchase_kept_pix',
    });
    expect(pixCase).toMatchObject({
      queue: 'finance',
      state: 'waiting',
      waitingFor: 'pix_key',
      locale: 'fr',
      requesterUid: null,
      linked: { type: 'refund_recovery', id: RECOVERY },
    });
    expect(world.notices).toMatchObject([
      {
        type: 'payout_pix_key',
        recipientUid: 'partner',
        link: { screen: 'partner_sale', id: 'booking:bk_1' },
      },
    ]);

    await informRefundPixKeyApplicationUseCase('partner', RECOVERY, KEY);
    await claim(pixCase.id, 'lia');
    await requestRefundPixApplicationUseCase(analyst, pixCase.id);
    await claim(pixCase.id, 'lia');
    await expect(
      decideRefundPixApplicationUseCase(analyst, pixCase.id, { approve: true })
    ).rejects.toMatchObject({ code: 'RECOVERY_SAME_PERSON' });
    await claim(pixCase.id, 'marina');
    await decideRefundPixApplicationUseCase(approver, pixCase.id, { approve: true });

    await expect(revealRefundPixKeyApplicationUseCase(analyst, pixCase.id)).resolves.toMatchObject({
      value: KEY.value,
      holderName: 'BUGGY DA VILA LTDA',
    });
    await expect(
      markRefundPaidByPixApplicationUseCase(analyst, pixCase.id, CODE)
    ).resolves.toMatchObject({ state: 'resolved', outcome: 'paid_by_pix' });
    expect(world.entries.rows.get('po_booking_bk_1')).toMatchObject({
      status: 'released',
      pixPayment: { transactionCode: CODE },
    });
    // O comprador já recebeu o dinheiro de volta: a compra não vira reembolsada de novo.
    expect(world.completed).not.toHaveBeenCalled();
    expect(world.notices.at(-1)).toMatchObject({
      type: 'payout_pix_sent',
      recipientUid: 'partner',
    });
    expect(world.audit.map((entry) => [entry.action, entry.area])).toEqual([
      ['case.outsideRefund.payPartner', 'finance'],
      ['case.pix.request', 'finance'],
      ['case.pix.approve', 'finance'],
      ['case.pix.reveal', 'finance'],
      ['case.pix.paid', 'finance'],
    ]);
  });

  it('repetir a decisão não abre outro caso nem avisa de novo', async () => {
    await start();
    await world.store.update(foundId, (latest) => ({
      next: { ...latest, state: 'claimed', assigneeUid: 'lia', outcome: null, resolvedAt: null },
      events: [],
    }));
    await payPartnerByPixApplicationUseCase(analyst, foundId, DECISION);
    expect(await casesOf('partner_pix')).toHaveLength(1);
    expect(world.notices).toHaveLength(1);
  });

  it('a chave no nome de outra empresa: o parceiro informa outra', async () => {
    const pixCase = await start();
    await informRefundPixKeyApplicationUseCase('partner', RECOVERY, KEY);
    await claim(pixCase.id, 'lia');
    await requestRefundPixApplicationUseCase(analyst, pixCase.id);
    await claim(pixCase.id, 'marina');
    await decideRefundPixApplicationUseCase(approver, pixCase.id, { approve: true });
    await askAnotherPixKeyApplicationUseCase(analyst, pixCase.id, 'other_name');
    expect(world.notices.at(-1)).toMatchObject({ type: 'payout_pix_key_again' });
    expect((await casesOf('partner_pix'))[0]).toMatchObject({ waitingFor: 'pix_key' });
  });

  it('a tela do caso diz que quem recebe é o parceiro, sem a chave inteira', async () => {
    const pixCase = await start();
    await informRefundPixKeyApplicationUseCase('partner', RECOVERY, KEY);
    const view = await toRefundRecoveryDeskView(pixCase, true);
    expect(view).toMatchObject({
      recipient: 'partner',
      sellerName: 'BUGGY DA VILA LTDA',
      amountMinor: 15_000,
      checks: { returnedToBalance: true, noOtherRefund: true, notDisputed: true },
    });
    expect(JSON.stringify(view)).not.toContain(KEY.value);
  });

  it.each([
    ['sem ser do Financeiro', actor('lia', 'supportLead'), 'FORBIDDEN'],
    ['sem a segunda etapa', actor('lia', 'financeAnalyst', false), 'STEP_UP_REQUIRED'],
  ])('%s: recusa e não muda nada', async (_name, who, code) => {
    await expect(payPartnerByPixApplicationUseCase(who, foundId, DECISION)).rejects.toMatchObject({
      code,
    });
    expect(await casesOf('partner_pix')).toEqual([]);
    expect([world.audit, world.notices]).toEqual([[], []]);
  });

  it('acima da alçada é do Aprovador, e antes de 48 h ninguém paga', async () => {
    world.refunded = { ...world.refunded, refundedMinor: 20_001 };
    await expect(
      payPartnerByPixApplicationUseCase(analyst, foundId, DECISION)
    ).rejects.toMatchObject({ code: 'REFUND_ABOVE_LIMIT' });
    world.refunded = { ...world.refunded, refundedMinor: 17_250 };
    await world.entries.update('po_booking_bk_1', (entry) => ({
      ...entry,
      releaseAt: '2099-01-01T00:00:00.000Z',
    }));
    await expect(
      payPartnerByPixApplicationUseCase(analyst, foundId, DECISION)
    ).rejects.toMatchObject({ code: 'REFUND_NOT_AVAILABLE' });
  });
});
