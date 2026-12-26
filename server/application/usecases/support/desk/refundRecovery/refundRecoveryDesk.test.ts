import { randomBytes } from 'node:crypto';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import type { AuditEntryInput } from '../../../../../domain/audit';
import type { InMemoryCaseStore } from '../../../../../domain/casework/adapters/inMemoryCaseStore';
import type { SupportCase } from '../../../../../domain/casework';
import type { InMemoryRefundRecoveryAdapter } from '../../../../../domain/payment/adapters/inMemoryRefundRecoveryAdapter';
import type { RefundPixPaymentService } from '../../../../../domain/payment/services/refundPixPaymentService';
import type { RefundRecovery } from '../../../../../domain/payment/types/refundRecovery';
import type { StaffActor, StaffRoleId } from '../../../../../domain/staff';

const world = vi.hoisted(() => ({
  store: null as unknown as InMemoryCaseStore,
  rows: null as unknown as InMemoryRefundRecoveryAdapter,
  pix: null as unknown as RefundPixPaymentService,
  audit: [] as AuditEntryInput[],
  notices: [] as { type: string; recipientUid: string }[],
  completed: [] as unknown[],
  released: [] as string[],
  othersInRole: true,
  auditDown: false,
  provider: { refundPayment: vi.fn(), listRefunds: vi.fn() },
}));

vi.mock('../../../../../domain/casework/factory', async () => {
  const { CaseDeskService } = await import(
    '../../../../../domain/casework/services/caseDeskService'
  );
  const { CaseRecoveryService } = await import(
    '../../../../../domain/casework/services/caseRecoveryService'
  );
  return {
    getCaseDeskService: () => new CaseDeskService(world.store),
    getCaseRecoveryService: () => new CaseRecoveryService(world.store),
  };
});
vi.mock('../../../../../domain/payment/factory', async () => {
  const { RefundRecoveryInspector } = await import(
    '../../../../../domain/payment/services/refundRecoveryInspector'
  );
  const { RefundRecoveryService } = await import(
    '../../../../../domain/payment/services/refundRecoveryService'
  );
  const payouts = {
    hold: async () => undefined,
    releaseHold: async (type: string, id: string, reason: string) => {
      world.released.push(`${type}/${id}/${reason}`);
    },
  };
  const inspector = () =>
    new RefundRecoveryInspector(
      world.rows,
      world.provider,
      { getTransaction: async () => ({ status: 'succeeded', amountMinor: 15_000 }) as never },
      { get: async () => null }
    );
  return {
    get refundPixPaymentService() {
      return world.pix;
    },
    get refundRecoveryInspector() {
      return inspector();
    },
    get refundRecoveryService() {
      return new RefundRecoveryService(world.rows, world.provider, payouts as never, inspector());
    },
  };
});
vi.mock('../../../../../domain/audit', () => ({
  recordAuditEntryUseCase: async (entry: AuditEntryInput) => {
    if (world.auditDown) throw new Error('auditoria fora do ar');
    world.audit.push(entry);
  },
}));
vi.mock('../../../../../domain/staff', async (original) => ({
  ...(await original<typeof import('../../../../../domain/staff')>()),
  hasOtherStaffInRoleUseCase: async () => world.othersInRole,
}));
vi.mock('../../../../../domain/users', () => ({
  getUserProfileUseCase: async () => ({
    firstName: 'Ana',
    lastName: 'Souza',
    preferredLocale: 'pt-BR',
  }),
}));
vi.mock('../../../../../domain/notifications', () => ({
  createNotificationUseCase: async (notice: { type: string; recipientUid: string }) => {
    world.notices.push(notice);
  },
}));
vi.mock('../../../refunds/completeRefundApplicationUseCase', () => ({
  completeRefundApplicationUseCase: async (...args: unknown[]) => {
    world.completed.push(args);
  },
}));

import { InMemoryCaseStore as CaseStore } from '../../../../../domain/casework/adapters/inMemoryCaseStore';
import { openRefundRecoveryCaseUseCase } from '../../../../../domain/casework';
import { InMemoryRefundRecoveryAdapter as Rows } from '../../../../../domain/payment/adapters/inMemoryRefundRecoveryAdapter';
import { RefundPixPaymentService as PixService } from '../../../../../domain/payment/services/refundPixPaymentService';
import { RefundRecoveryInspector } from '../../../../../domain/payment/services/refundRecoveryInspector';
import { STAFF_ROLES } from '../../../../../domain/staff';
import { LocalFieldEncryptionAdapter } from '../../../../../infrastructure/crypto/localFieldEncryptionAdapter';
import { askAnotherPixKeyApplicationUseCase } from './askAnotherPixKeyApplicationUseCase';
import { decideRefundPixApplicationUseCase } from './decideRefundPixApplicationUseCase';
import { markRefundPaidByPixApplicationUseCase } from './markRefundPaidByPixApplicationUseCase';
import { toRefundRecoveryDeskView } from './refundRecoveryDeskView';
import { requestRefundPixApplicationUseCase } from './requestRefundPixApplicationUseCase';
import { retryRefundApplicationUseCase } from './retryRefundApplicationUseCase';
import { revealRefundPixKeyApplicationUseCase } from './revealRefundPixKeyApplicationUseCase';

const ID = 'rr_booking_bk_1';
const KEY = 'ana@exemplo.com';
const CODE = 'E12345678202601051031abcdefghijk';

function actor(
  uid: string,
  roleIds: StaffRoleId[],
  over: { recent?: boolean; money?: boolean } = {}
): StaffActor {
  return {
    member: {
      uid,
      isOwner: false,
      displayName: 'Marina A.',
      declaredAccountUids: [],
      grants: roleIds.map((roleId) => ({ roleId })),
      orgId: 'use-guide',
    },
    permissions: new Set(roleIds.flatMap((id) => STAFF_ROLES[id].permissions)),
    roleIds,
    recentSecondFactor: over.recent ?? false,
    secondFactorForMoney: over.money ?? true,
  } as unknown as StaffActor;
}
const analyst = actor('lia', ['financeAnalyst']);
const approver = actor('marina', ['financeApprover']);

function recoveryRow(over: Partial<RefundRecovery> = {}): RefundRecovery {
  return {
    id: ID,
    source: { kind: 'booking', id: 'bk_1' },
    referenceType: 'booking',
    referenceId: 'bk_1',
    paymentIntentId: 'pi_1',
    recipientUid: 'ana',
    title: 'Passeio ao pôr do sol',
    amountMinor: 15_000,
    buyerFeesMinor: 0,
    metadata: { referenceType: 'booking_refund', bookingId: 'bk_1' },
    status: 'awaiting_key',
    cause: 'bank',
    failureReason: 'expired_or_canceled_card',
    returnedToBalance: true,
    failedRefundIds: ['re_1'],
    requestedAt: '2026-12-20T12:00:00.000Z',
    failedAt: '2026-12-24T12:00:00.000Z',
    attempts: 0,
    providerRefundId: null,
    caseId: null,
    pixKey: null,
    keyRefusedAt: null,
    approval: null,
    payment: null,
    eraseKeyAt: null,
    finishedAt: null,
    createdAt: '2026-12-24T12:00:00.000Z',
    updatedAt: '2026-12-24T12:00:00.000Z',
    ...over,
  };
}

let caseId = '';
const current = async () => (await world.store.get(caseId)) as SupportCase;
const held = (uid: string, queue: SupportCase['queue'] = 'finance') =>
  world.store.update(caseId, (latest) => ({
    next: { ...latest, queue, state: 'claimed', waitingFor: null, assigneeUid: uid },
    events: [],
  }));

/** Pedido da analista, já na mão de quem aprova. */
async function requested(): Promise<void> {
  await requestRefundPixApplicationUseCase(analyst, caseId);
  await held('marina', 'financeApprover');
}
async function approved(): Promise<void> {
  await requested();
  await decideRefundPixApplicationUseCase(approver, caseId, { approve: true });
}

beforeEach(async () => {
  world.store = new CaseStore();
  world.rows = new Rows();
  world.audit = [];
  world.notices = [];
  world.completed = [];
  world.released = [];
  world.othersInRole = true;
  world.auditDown = false;
  world.provider.refundPayment.mockReset();
  world.provider.listRefunds.mockReset().mockResolvedValue([]);
  world.pix = new PixService(
    world.rows,
    new RefundRecoveryInspector(
      world.rows,
      world.provider,
      { getTransaction: async () => ({ status: 'succeeded', amountMinor: 15_000 }) as never },
      { get: async () => null }
    ),
    new LocalFieldEncryptionAdapter({
      FIELD_ENCRYPTION_DEV_KEY: randomBytes(32).toString('base64'),
    })
  );
  world.rows.rows.set(ID, recoveryRow());
  const opened = await openRefundRecoveryCaseUseCase({
    topic: 'refund_rejected',
    linked: { type: 'refund_recovery', id: ID },
    subject: {
      type: 'booking',
      id: 'bk_1',
      code: 'UG-7K4M-9XWR',
      title: 'Passeio ao pôr do sol',
    } as SupportCase['subject'],
    relatedUids: ['ana', 'parceiro'],
    locale: 'pt-BR',
    cause: 'bank',
    needsKey: true,
  });
  caseId = opened.id;
  await world.pix.receiveKey(ID, 'ana', { kind: 'email', value: KEY });
  await held('lia');
});

describe('reembolso por Pix no console, com duas pessoas (D56)', () => {
  it('pedir, aprovar, ver a chave e pagar: o caso anda junto e cada passo fica na Auditoria', async () => {
    await requestRefundPixApplicationUseCase(analyst, caseId);
    expect(await current()).toMatchObject({
      queue: 'financeApprover',
      state: 'queued',
      assigneeUid: null,
    });

    await held('marina', 'financeApprover');
    await decideRefundPixApplicationUseCase(approver, caseId, { approve: true });
    expect(await current()).toMatchObject({ queue: 'finance', assigneeUid: 'lia' });

    expect(await revealRefundPixKeyApplicationUseCase(analyst, caseId)).toEqual({
      kind: 'email',
      value: KEY,
      holderName: 'Ana Souza',
      visibleForSeconds: 300,
    });

    await markRefundPaidByPixApplicationUseCase(analyst, caseId, CODE);
    expect(await current()).toMatchObject({ state: 'resolved', outcome: 'paid_by_pix' });
    expect(world.completed).toEqual([
      [
        { kind: 'booking', id: 'bk_1' },
        { reference: CODE, amountMinor: 15_000 },
      ],
    ]);
    expect(world.released).toEqual(['booking/bk_1/refund']);
    expect(world.notices).toMatchObject([{ type: 'refund_pix_sent', recipientUid: 'ana' }]);
    expect(world.audit.map(({ action, area }) => [action, area])).toEqual([
      ['case.pix.request', 'finance'],
      ['case.pix.approve', 'finance'],
      ['case.pix.reveal', 'finance'],
      ['case.pix.paid', 'finance'],
    ]);
    expect(JSON.stringify([world.audit, world.notices])).not.toContain(KEY);
  });

  it('sem a segunda etapa da última hora, nenhum passo de dinheiro sai', async () => {
    const stale = actor('lia', ['financeAnalyst'], { money: false });
    const steps = [
      requestRefundPixApplicationUseCase(stale, caseId),
      decideRefundPixApplicationUseCase(stale, caseId, { approve: true }),
      revealRefundPixKeyApplicationUseCase(stale, caseId),
      markRefundPaidByPixApplicationUseCase(stale, caseId, CODE),
      askAnotherPixKeyApplicationUseCase(stale, caseId, 'other_name'),
      retryRefundApplicationUseCase(stale, caseId),
    ];
    for (const step of steps) {
      await expect(step).rejects.toMatchObject({ code: 'STEP_UP_REQUIRED' });
    }
    expect(world.audit).toEqual([]);
    expect(world.rows.rows.get(ID)?.status).toBe('key_received');
  });

  it('quem não está com o caso não age, nem vê a chave (IDOR)', async () => {
    const other = actor('rui', ['financeAnalyst']);
    await expect(requestRefundPixApplicationUseCase(other, caseId)).rejects.toMatchObject({
      code: 'CASE_NOT_YOURS',
    });
    await approved();
    await expect(revealRefundPixKeyApplicationUseCase(other, caseId)).rejects.toMatchObject({
      code: 'CASE_NOT_YOURS',
    });
    await expect(revealRefundPixKeyApplicationUseCase(approver, caseId)).rejects.toMatchObject({
      code: 'CASE_FORBIDDEN',
    });
  });

  it('a chave só abre depois da aprovação, e nunca sem o registro na Auditoria', async () => {
    await expect(revealRefundPixKeyApplicationUseCase(analyst, caseId)).rejects.toMatchObject({
      code: 'RECOVERY_WRONG_STEP',
    });
    await approved();
    world.auditDown = true;
    await expect(revealRefundPixKeyApplicationUseCase(analyst, caseId)).rejects.toThrow(
      'auditoria fora do ar'
    );
  });

  it('quem pediu não aprova enquanto houver outra pessoa; sozinha, só com nova segunda etapa e marca', async () => {
    const both: StaffRoleId[] = ['financeAnalyst', 'financeApprover'];
    await requestRefundPixApplicationUseCase(actor('lia', both), caseId);
    await held('lia', 'financeApprover');
    const approve = (recent: boolean) =>
      decideRefundPixApplicationUseCase(actor('lia', both, { recent }), caseId, { approve: true });
    await expect(approve(true)).rejects.toMatchObject({ code: 'RECOVERY_SAME_PERSON' });
    world.othersInRole = false;
    await expect(approve(false)).rejects.toMatchObject({ code: 'STEP_UP_REQUIRED' });
    await approve(true);
    expect(world.audit.at(-1)).toMatchObject({
      action: 'case.pix.approve',
      flags: ['stepUp', 'noSecondPerson'],
    });
  });

  it('recusado: volta para quem pediu, com o motivo no histórico e na Auditoria', async () => {
    await requested();
    await decideRefundPixApplicationUseCase(approver, caseId, {
      approve: false,
      reason: 'does_not_match',
      note: 'Valor diferente da compra',
    });
    expect(await current()).toMatchObject({ queue: 'finance', assigneeUid: 'lia' });
    expect(world.rows.rows.get(ID)).toMatchObject({ status: 'key_received', approval: null });
    expect(world.audit.at(-1)).toMatchObject({
      action: 'case.pix.decline',
      reason: 'does_not_match',
    });
  });

  it('o nome no banco é de outra pessoa: a chave some e o comprador é avisado para informar outra', async () => {
    await approved();
    await askAnotherPixKeyApplicationUseCase(analyst, caseId, 'other_name');
    expect(world.rows.rows.get(ID)).toMatchObject({ status: 'awaiting_key', pixKey: null });
    expect(await current()).toMatchObject({ state: 'waiting', waitingFor: 'pix_key' });
    expect(world.notices).toMatchObject([{ type: 'refund_pix_key_again', recipientUid: 'ana' }]);
  });

  it('marcar de novo com o mesmo código termina o que faltou, sem pagar outra vez', async () => {
    await approved();
    const update = vi.spyOn(world.store, 'update').mockRejectedValueOnce(new Error('timeout'));
    const pay = () => markRefundPaidByPixApplicationUseCase(analyst, caseId, CODE);
    await expect(pay()).rejects.toThrow('timeout');
    update.mockRestore();
    await pay();
    expect(world.rows.rows.get(ID)?.payment).toMatchObject({ paidBy: 'lia' });
    expect(await current()).toMatchObject({ state: 'resolved', outcome: 'paid_by_pix' });
  });
});

describe('tentar a devolução de novo pelo Stripe (D56)', () => {
  beforeEach(() => {
    world.rows.rows.set(
      ID,
      recoveryRow({
        status: 'retry',
        cause: 'balance',
        failureReason: 'insufficient_funds',
        caseId,
      })
    );
  });

  it('aceita na hora: termina a compra e fecha o caso; quem não soube da falha não recebe aviso', async () => {
    world.provider.refundPayment.mockResolvedValue({
      providerRefundId: 're_2',
      status: 'succeeded',
    });
    const { supportCase, outcome } = await retryRefundApplicationUseCase(analyst, caseId);
    expect(outcome).toBe('refunded');
    expect(supportCase).toMatchObject({ state: 'resolved', outcome: 'refund_sent' });
    expect(world.completed).toHaveLength(1);
    expect(world.notices).toEqual([]);
    expect(world.audit).toMatchObject([{ action: 'case.refund.retry', reason: 'balance' }]);
  });

  it('sem resposta final, o caso espera o banco', async () => {
    world.provider.refundPayment.mockResolvedValue({ providerRefundId: 're_2', status: 'pending' });
    const { supportCase, outcome } = await retryRefundApplicationUseCase(analyst, caseId);
    expect(outcome).toBe('waiting_bank');
    expect(supportCase).toMatchObject({ state: 'waiting', waitingFor: 'bank' });
    expect(world.completed).toEqual([]);
  });

  it('recusada pelo banco agora: o comprador é chamado para informar a chave', async () => {
    world.provider.refundPayment.mockResolvedValue({ providerRefundId: 're_2', status: 'failed' });
    world.provider.listRefunds.mockResolvedValueOnce([]).mockResolvedValue([
      {
        id: 're_2',
        status: 'failed',
        amountMinor: 15_000,
        metadata: {},
        failureReason: 'lost_or_stolen_card',
        returnedToBalance: true,
      },
    ]);
    const { supportCase, outcome } = await retryRefundApplicationUseCase(analyst, caseId);
    expect(outcome).toBe('refused');
    expect(supportCase).toMatchObject({ state: 'waiting', waitingFor: 'pix_key' });
    expect(world.notices).toMatchObject([{ type: 'refund_refused', recipientUid: 'ana' }]);
  });
});

describe('o que a tela do caso recebe', () => {
  it('chave só coberta, sem IDs do Stripe; conferência só para quem está com o caso', async () => {
    const supportCase = await current();
    const view = await toRefundRecoveryDeskView(supportCase, true);
    expect(view).toMatchObject({
      status: 'key_received',
      pixKey: { kind: 'email', masked: 'a***@exemplo.com' },
      checks: { returnedToBalance: true, noOtherRefund: true, notDisputed: true },
    });
    expect(JSON.stringify(view)).not.toMatch(/ana@|pi_1|re_1|"ct"/);
    expect((await toRefundRecoveryDeskView(supportCase, false))?.checks).toBeNull();
  });

  it('Stripe fora do ar: a tela abre sem a conferência', async () => {
    world.provider.listRefunds.mockRejectedValueOnce(new Error('timeout'));
    expect((await toRefundRecoveryDeskView(await current(), true))?.checks).toBeNull();
  });
});
