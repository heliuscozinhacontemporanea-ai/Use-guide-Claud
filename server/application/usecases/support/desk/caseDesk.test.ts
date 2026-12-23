import { beforeEach, describe, expect, it, vi } from 'vitest';
import type { AuditEntryInput } from '../../../../domain/audit';
import type { InMemoryCaseStore } from '../../../../domain/casework/adapters/inMemoryCaseStore';
import type { StaffActor, StaffRoleId } from '../../../../domain/staff';
import type { Ticket, TicketOrder } from '../../../../domain/ticketing';
import type { PublicCodeEntry } from '../../../../shared/kernel/publicCodeIndex';

const STARTS = '2099-12-07T01:00:00.000Z';

const world = vi.hoisted(() => ({
  store: null as unknown as InMemoryCaseStore,
  order: null as unknown as TicketOrder,
  tickets: [] as Ticket[],
  audit: [] as AuditEntryInput[],
  notices: [] as { type: string; recipientUid: string }[],
  returned: [] as unknown[],
  refunds: [] as unknown[],
  payoutStatus: 'pending',
  refundStatus: 'approved',
  othersInRole: true,
  searchedBy: [] as unknown[],
}));

vi.mock('../../../../domain/casework/factory', async () => {
  const { CaseService } = await import('../../../../domain/casework/services/caseService');
  const { CaseDeskService } = await import('../../../../domain/casework/services/caseDeskService');
  const { CaseReturnService } = await import(
    '../../../../domain/casework/services/caseReturnService'
  );
  const { CaseRefundService } = await import(
    '../../../../domain/casework/services/caseRefundService'
  );
  return {
    getCaseService: () => new CaseService(world.store),
    getCaseDeskService: () => new CaseDeskService(world.store),
    getCaseReturnService: () => new CaseReturnService(world.store),
    getCaseRefundService: () => new CaseRefundService(world.store),
  };
});
vi.mock('../../../../domain/audit', () => ({
  recordAuditEntryUseCase: async (entry: AuditEntryInput) => {
    world.audit.push(entry);
  },
}));
vi.mock('../../../../domain/staff', async (original) => ({
  ...(await original<typeof import('../../../../domain/staff')>()),
  hasOtherStaffInRoleUseCase: async () => world.othersInRole,
  getStaffMemberNamesUseCase: async () => new Map([['staff1', 'Marina A.']]),
}));
vi.mock('../../../../domain/ticketing', async (original) => {
  const real = await original<typeof import('../../../../domain/ticketing')>();
  return {
    ...real,
    getTicketOrderUseCase: async (_actor: unknown, id: string) => {
      if (id !== world.order.id) throw new real.OrderNotFoundError(id);
      return { order: world.order, tickets: world.tickets };
    },
    getOrderTransferWindowUseCase: async () => ({ allowed: true, until: STARTS }),
    listOrderRefundsUseCase: async () => [],
    listUserTicketOrdersUseCase: async () => [world.order],
    returnRequestedTicketUseCase: async (input: unknown) => {
      world.returned.push(input);
      return { newTicket: { ownerUserId: 'buyer' }, previousOwnerUid: 'receiver' };
    },
  };
});
vi.mock('../../../../domain/events', () => ({
  getEventListingByIdUseCase: async () => ({ ownerId: 'seller', title: 'Forró na Duna' }),
}));
vi.mock('../../../../domain/users', () => ({
  UsernameError: class extends Error {},
  getUserProfileUseCase: async () => ({ preferredLocale: 'en' }),
  findUserUidsByExactUseCase: async (query: unknown) => {
    world.searchedBy.push(query);
    return ['buyer'];
  },
  resolveUsernameOwnerUseCase: async () => ({ uid: 'buyer' }),
  getUserProfilesBatchUseCase: async (uids: string[]) =>
    Object.fromEntries(
      uids.map((uid) => [
        uid,
        {
          username: `${uid}.arroba`,
          firstName: 'Ana',
          lastName: 'Souza Lima',
          email: 'segredo@example.com',
          phone: '+5588999990000',
        },
      ])
    ),
}));
vi.mock('../../../../domain/payment', () => ({
  getPayoutEntryForReferenceUseCase: async () => ({
    status: world.payoutStatus,
    partnerAmountMinor: 32_400,
    releaseAt: STARTS,
  }),
  processProviderRefundUseCase: vi.fn(),
  listOwnerPaymentAccountsUseCase: async () => [],
}));
vi.mock('../../../../domain/bookings', () => ({
  getBookingUseCase: async () => null,
  listMyBookingsUseCase: async () => ({ data: [], nextCursor: null }),
  cancelBookingForAppFailureUseCase: vi.fn(),
}));
vi.mock('../../../../domain/notifications', () => ({
  createNotificationUseCase: async (notice: { type: string; recipientUid: string }) => {
    world.notices.push(notice);
  },
}));
vi.mock('../../processTicketRefundApplicationUseCase', () => ({
  processTicketRefundApplicationUseCase: async (_actor: unknown, input: unknown) => {
    world.refunds.push(input);
    return { refund: { status: world.refundStatus } };
  },
}));
vi.mock('../../bookings/releaseServiceProofHold', () => ({ releaseServiceProofHold: vi.fn() }));
vi.mock('../../../../infrastructure/firebase/publicCodes', () => ({
  FirestorePublicCodeIndex: class {},
}));

import { InMemoryCaseStore as Store } from '../../../../domain/casework/adapters/inMemoryCaseStore';
import { openSupportCaseUseCase } from '../../../../domain/casework';
import { STAFF_ROLES } from '../../../../domain/staff';
import { loadSupportPurchase } from '../supportPurchase';
import { askTicketReturnApplicationUseCase } from './askTicketReturnApplicationUseCase';
import { claimCaseApplicationUseCase } from './claimCaseApplicationUseCase';
import { readConsoleSearch } from './consoleSearchQuery';
import { forwardCaseApplicationUseCase } from './forwardCaseApplicationUseCase';
import { getDeskCaseApplicationUseCase } from './getDeskCaseApplicationUseCase';
import { openPurchaseRecordApplicationUseCase } from './openPurchaseRecordApplicationUseCase';
import { recordContactApplicationUseCase } from './recordContactApplicationUseCase';
import { refundAppFailureApplicationUseCase } from './refundAppFailureApplicationUseCase';
import { returnTicketByTeamApplicationUseCase } from './returnTicketByTeamApplicationUseCase';
import { searchConsoleApplicationUseCase } from './searchConsoleApplicationUseCase';

const REF = { type: 'ticket_order', id: 'order1' } as const;

function actor(
  uid: string,
  roleIds: StaffRoleId[],
  over: { recent?: boolean; money?: boolean; declared?: string[] } = {}
): StaffActor {
  return {
    member: {
      uid,
      isOwner: false,
      displayName: 'Marina A.',
      declaredAccountUids: over.declared ?? [],
      grants: roleIds.map((roleId) => ({ roleId })),
      orgId: 'use-guide',
    },
    permissions: new Set(roleIds.flatMap((id) => STAFF_ROLES[id].permissions)),
    roleIds,
    recentSecondFactor: over.recent ?? false,
    secondFactorForMoney: over.money ?? true,
  } as unknown as StaffActor;
}

const index = (entries: PublicCodeEntry[]) => ({
  find: async (code: string) => entries.find((entry) => entry.code === code) ?? null,
});

async function openedCase(): Promise<string> {
  const { subject } = await loadSupportPurchase(REF);
  const { supportCase } = await openSupportCaseUseCase({
    topic: 'ticket_missing',
    subject,
    requesterUid: 'buyer',
    relatedUids: ['buyer', 'seller'],
    locale: 'pt-BR',
    queue: 'support1',
    cause: null,
    message: 'Não chegou',
  });
  return supportCase.id;
}

beforeEach(() => {
  world.store = new Store();
  world.audit = [];
  world.notices = [];
  world.returned = [];
  world.refunds = [];
  world.searchedBy = [];
  world.payoutStatus = 'pending';
  world.refundStatus = 'approved';
  world.othersInRole = true;
  world.order = {
    id: 'order1',
    code: 'UG-7K4M-9XWR',
    buyerId: 'buyer',
    buyerSnapshot: { name: 'Ana Souza', email: 'segredo@example.com' },
    eventListingId: 'e1',
    eventSnapshot: { title: 'Forró na Duna', startsAt: STARTS },
    status: 'paid',
    paymentMethod: 'pix',
    totalMinor: 36_900,
    ticketCount: 2,
    createdAt: '2026-12-01T00:00:00.000Z',
  } as unknown as TicketOrder;
  world.tickets = [
    { id: 't1', position: 1, ownerUserId: 'buyer', holderName: 'Ana Souza' },
    { id: 't2', position: 2, ownerUserId: 'receiver', holderName: 'Bia Souza' },
  ].map((item) => ({
    ...item,
    status: 'issued',
    issuedAt: '2026-12-01T00:00:00.000Z',
    qrTokenHash: 'segredo-do-qr',
  })) as unknown as Ticket[];
});

describe('busca do console (D54)', () => {
  it('lê o que foi digitado: número, @, e-mail, telefone ou nome completos', () => {
    expect(readConsoleSearch('7k4m9xwr')).toMatchObject(
      [
        { by: 'code', parsed: { code: 'UG-7K4M-9XWR' } },
        { by: 'username', value: '7k4m9xwr' },
      ].slice(0, 1)
    );
    expect(readConsoleSearch('@ana.souza')).toEqual([{ by: 'username', value: '@ana.souza' }]);
    expect(readConsoleSearch(' Ana@Example.com ')).toEqual([
      { by: 'email', value: 'ana@example.com' },
    ]);
    expect(readConsoleSearch('(88) 99999-0000')).toEqual([
      { by: 'phone', value: '+5588999990000' },
    ]);
    expect(readConsoleSearch('Ana Souza Lima')).toEqual([
      { by: 'name', firstName: 'Ana', lastName: 'Souza Lima' },
    ]);
  });

  it('pelo número do ingresso, mostra a compra e com quem ele está, sem nome inteiro nem contato', async () => {
    const result = await searchConsoleApplicationUseCase(
      actor('staff1', ['support1']),
      'ug-7k4m-9xwr-2',
      index([{ code: 'UG-7K4M-9XWR', target: 'ticket_order', refId: 'order1', createdAt: STARTS }])
    );
    expect(result.purchases).toMatchObject([
      {
        code: 'UG-7K4M-9XWR',
        units: 2,
        matchedTicket: { position: 2, transferred: true, holder: { username: 'receiver.arroba' } },
      },
    ]);
    const text = JSON.stringify(result);
    for (const secret of ['segredo@', '+5588', 'Souza Lima']) expect(text).not.toContain(secret);
  });

  it('busca por dado de pessoa fica na Auditoria sem o que foi digitado', async () => {
    const result = await searchConsoleApplicationUseCase(
      actor('staff1', ['support1']),
      'segredo@example.com',
      index([])
    );
    expect(result.purchases).toHaveLength(1);
    expect(world.audit).toMatchObject([
      { action: 'record.search', retention: 'read', target: { type: 'search', id: 'email' } },
    ]);
    expect(JSON.stringify(world.audit)).not.toContain('segredo');
  });

  it('protocolo de um caso de outra fila responde como não encontrado', async () => {
    const id = await openedCase();
    const code = (await world.store.get(id))?.code ?? '';
    const found = index([{ code, target: 'case', refId: id, createdAt: STARTS }]);
    const seen = await searchConsoleApplicationUseCase(actor('s1', ['support1']), code, found);
    expect(seen.cases).toMatchObject([{ id, code }]);
    const hidden = await searchConsoleApplicationUseCase(actor('s2', ['legal']), code, found);
    expect(hidden.cases).toEqual([]);
  });
});

describe('ficha da compra (§7.10 A09, §7.11)', () => {
  it('sem atendimento: pede o registro do contato ou, a quem pode, um motivo', async () => {
    await expect(
      openPurchaseRecordApplicationUseCase(actor('staff1', ['support1']), REF)
    ).rejects.toMatchObject({ code: 'RECORD_NEEDS_CASE' });
    const trust = actor('staff2', ['trustAnalyst']);
    await expect(openPurchaseRecordApplicationUseCase(trust, REF)).rejects.toMatchObject({
      code: 'REASON_REQUIRED',
    });
    await openPurchaseRecordApplicationUseCase(trust, REF, 'fraud_check');
    expect(world.audit).toMatchObject([
      {
        action: 'record.open',
        reason: 'fraud_check',
        retention: 'read',
        target: { type: 'purchase', id: 'UG-7K4M-9XWR' },
      },
    ]);
  });

  it('o contato registrado vira atendimento da pessoa e abre a ficha', async () => {
    const staff = actor('staff1', ['support1']);
    const opened = await recordContactApplicationUseCase(staff, REF, {
      topic: 'ticket_missing',
      channel: 'whatsapp',
      note: 'Diz que o ingresso 2 não chegou',
    });
    expect(opened).toMatchObject({ requesterUid: 'buyer', assigneeUid: 'staff1', locale: 'en' });
    const record = await openPurchaseRecordApplicationUseCase(staff, REF);
    expect(record.cases).toMatchObject([{ code: opened.code }]);
    expect(world.audit.at(-1)).toMatchObject({ action: 'record.open', reason: opened.code });
    expect(record).toMatchObject({
      buyer: { username: 'buyer.arroba', shortName: 'Ana L.' },
      payment: { method: 'pix', totalMinor: 36_900 },
      payout: { status: 'pending', amountMinor: 32_400 },
    });
    const text = JSON.stringify(record);
    for (const secret of ['segredo', '+5588', 'qrToken', 'Bia Souza']) {
      expect(text).not.toContain(secret);
    }
  });

  it('compra ligada a uma conta própria não abre, e a tentativa fica registrada', async () => {
    await expect(
      openPurchaseRecordApplicationUseCase(
        actor('staff1', ['trustAnalyst'], { declared: ['seller'] }),
        REF,
        'fraud_check'
      )
    ).rejects.toMatchObject({ code: 'CONFLICT_OF_INTEREST' });
    expect(world.audit).toMatchObject([{ action: 'record.open.blocked', reason: 'conflict' }]);
  });
});

describe('devolução contestada (D54, decisão 4)', () => {
  const ASK = { position: 2, hours: 24, reason: 'wrong_person' } as const;
  const MANUAL = { reason: 'answer_without_ground', note: 'Não conhece quem comprou' } as const;

  async function askedCase(lead: StaffActor): Promise<string> {
    const id = await openedCase();
    await claimCaseApplicationUseCase(lead, id);
    await askTicketReturnApplicationUseCase(lead, id, ASK);
    const { writeCaseMessageUseCase } = await import('../../../../domain/casework');
    await writeCaseMessageUseCase(id, 'receiver', 'Comprei de um desconhecido');
    await world.store.update(id, (current) => ({
      next: { ...current, state: 'claimed', assigneeUid: lead.member.uid, waitingFor: null },
    }));
    return id;
  }

  it('com resposta de quem recebeu, quem atende sobe o caso ao Líder do atendimento', async () => {
    const staff = actor('staff1', ['support1']);
    const id = await askedCase(staff);
    const view = await getDeskCaseApplicationUseCase(staff, id);
    expect(view.forwardTo).toContain('supportLead');
    const moved = await forwardCaseApplicationUseCase(staff, id, {
      to: 'supportLead',
      reason: 'parties_disagree',
      note: '',
    });
    expect(moved).toMatchObject({ queue: 'supportLead', state: 'queued', assigneeUid: null });
  });

  it('só pede de volta um ingresso que está com outra pessoa', async () => {
    const staff = actor('staff1', ['support1']);
    const id = await openedCase();
    await claimCaseApplicationUseCase(staff, id);
    await expect(
      askTicketReturnApplicationUseCase(staff, id, { ...ASK, position: 1 })
    ).rejects.toMatchObject({ code: 'RETURN_NOT_ASKED' });
    const asked = await askTicketReturnApplicationUseCase(staff, id, ASK);
    expect(asked.returnRequest).toMatchObject({ status: 'asked', receiverUid: 'receiver' });
    expect(world.notices).toMatchObject([
      { type: 'ticket_return_requested', recipientUid: 'receiver' },
    ]);
  });

  it('quem pediu não executa enquanto houver outra pessoa que possa', async () => {
    const lead = actor('lead1', ['supportLead'], { recent: true });
    const id = await askedCase(lead);
    await expect(returnTicketByTeamApplicationUseCase(lead, id, MANUAL)).rejects.toMatchObject({
      code: 'RETURN_SAME_PERSON',
    });
    expect(world.returned).toEqual([]);
  });

  it('sozinha na função: nova segunda etapa e a marca na Auditoria', async () => {
    world.othersInRole = false;
    const id = await askedCase(actor('lead1', ['supportLead']));
    await expect(
      returnTicketByTeamApplicationUseCase(actor('lead1', ['supportLead']), id, MANUAL)
    ).rejects.toMatchObject({ code: 'STEP_UP_REQUIRED' });

    const done = await returnTicketByTeamApplicationUseCase(
      actor('lead1', ['supportLead'], { recent: true }),
      id,
      MANUAL
    );
    expect(done).toMatchObject({ state: 'resolved', outcome: 'returned_by_team' });
    expect(world.returned).toEqual([{ ticketId: 't2', actorUid: 'lead1', actorType: 'admin' }]);
    expect(world.audit.at(-1)).toMatchObject({
      action: 'case.return.manual',
      reason: 'answer_without_ground',
      flags: ['noSecondPerson', 'stepUp'],
    });
    expect(world.notices.map((notice) => [notice.type, notice.recipientUid]).slice(-2)).toEqual([
      ['ticket_returned', 'buyer'],
      ['ticket_returned_by_team', 'receiver'],
    ]);
  });
});

describe('reembolso por falha do app (D54, decisão 5)', () => {
  const INPUT = { reason: 'ticket_not_issued', note: 'Pago e sem o ingresso 2' } as const;

  async function claimedBy(staff: StaffActor): Promise<string> {
    const id = await openedCase();
    await claimCaseApplicationUseCase(staff, id);
    return id;
  }

  it('devolve tudo uma vez, abre o incidente com a causa e avisa os dois lados', async () => {
    const staff = actor('staff1', ['support1']);
    const id = await claimedBy(staff);
    const { supportCase, outcome } = await refundAppFailureApplicationUseCase(staff, id, INPUT);
    expect(outcome).toBe('refunded');
    expect(supportCase).toMatchObject({ state: 'resolved', outcome: 'app_failure_refund' });
    // Sem ingresso nem valor: a compra inteira, com a taxa de serviço.
    expect(world.refunds).toEqual([
      expect.objectContaining({ orderId: 'order1', idempotencyKey: 'app_failure_order1' }),
    ]);
    const [incident] = (await world.store.listBySubject('ticket_order', 'order1', 10)).filter(
      (item) => item.topic === 'app_failure'
    );
    expect(incident).toMatchObject({ queue: 'ops', parentId: id });
    expect(world.notices.map((notice) => [notice.type, notice.recipientUid])).toEqual([
      ['purchase_refunded_app_failure', 'buyer'],
      ['sale_refunded_app_failure', 'seller'],
    ]);
  });

  it('entrada com mais de 1 h pede a segunda etapa', async () => {
    const id = await claimedBy(actor('staff1', ['support1']));
    await expect(
      refundAppFailureApplicationUseCase(actor('staff1', ['support1'], { money: false }), id, INPUT)
    ).rejects.toMatchObject({ code: 'STEP_UP_REQUIRED' });
    expect(world.refunds).toEqual([]);
  });

  it('acima da alçada não devolve: o caso passa adiante', async () => {
    world.order = { ...world.order, totalMinor: 50_001 };
    const staff = actor('staff1', ['support1']);
    const id = await claimedBy(staff);
    await expect(refundAppFailureApplicationUseCase(staff, id, INPUT)).rejects.toMatchObject({
      code: 'REFUND_ABOVE_LIMIT',
    });
    expect(world.refunds).toEqual([]);
  });

  it('ingresso já usado não é reembolsado aqui, e recusa do banco não encerra o caso', async () => {
    const staff = actor('staff1', ['support1']);
    const id = await claimedBy(staff);
    world.refundStatus = 'failed';
    await expect(refundAppFailureApplicationUseCase(staff, id, INPUT)).rejects.toMatchObject({
      code: 'REFUND_FAILED',
    });
    expect((await world.store.get(id))?.state).toBe('claimed');
    expect(world.notices).toEqual([]);
    world.tickets = world.tickets.map((ticket) => ({ ...ticket, status: 'checked_in' }));
    await expect(refundAppFailureApplicationUseCase(staff, id, INPUT)).rejects.toMatchObject({
      code: 'REFUND_NOT_AVAILABLE',
    });
  });

  it('repasse já enviado ou compra já reembolsada não entram aqui', async () => {
    const staff = actor('staff1', ['support1']);
    const id = await claimedBy(staff);
    world.payoutStatus = 'released';
    await expect(refundAppFailureApplicationUseCase(staff, id, INPUT)).rejects.toMatchObject({
      code: 'REFUND_NOT_AVAILABLE',
    });
    world.payoutStatus = 'pending';
    world.order = { ...world.order, status: 'partially_refunded' };
    await expect(refundAppFailureApplicationUseCase(staff, id, INPUT)).rejects.toMatchObject({
      code: 'REFUND_NOT_AVAILABLE',
    });
    expect(world.refunds).toEqual([]);
  });

  it('a partir de R$ 20.000, só com uma segunda pessoa do financeiro', async () => {
    world.order = { ...world.order, totalMinor: 2_000_000 };
    const id = await openedCase();
    await world.store.update(id, (current) => ({
      next: { ...current, queue: 'financeApprover' },
    }));
    const first = actor('fin1', ['financeApprover'], { recent: true });
    await claimCaseApplicationUseCase(first, id);
    const asked = await refundAppFailureApplicationUseCase(first, id, INPUT);
    expect(asked.outcome).toBe('awaiting_second_person');
    expect(world.refunds).toEqual([]);

    const second = actor('fin2', ['financeApprover'], { recent: true });
    await claimCaseApplicationUseCase(second, id);
    const done = await refundAppFailureApplicationUseCase(second, id, INPUT);
    expect(done.outcome).toBe('refunded');
    expect(world.refunds).toHaveLength(1);
  });
});
