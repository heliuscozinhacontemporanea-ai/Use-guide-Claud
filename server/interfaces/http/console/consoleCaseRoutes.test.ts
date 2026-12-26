import type { Server } from 'node:http';
import type { AddressInfo } from 'node:net';
import express from 'express';
import { afterAll, beforeAll, beforeEach, describe, expect, it, vi } from 'vitest';
import type { AuditEntry } from '../../../domain/audit/types/auditEntry';
import type { InMemoryCaseStore } from '../../../domain/casework/adapters/inMemoryCaseStore';
import type { PaymentCheckDay } from '../../../domain/payment';
import type { StaffStorePort } from '../../../domain/staff/ports/staffStorePort';
import type { StaffSessionClaims } from '../../../domain/staff/types/staffSession';
import type { Ticket, TicketOrder } from '../../../domain/ticketing';

const STARTS = '2099-12-07T01:00:00.000Z';
const STEPS = { chosen: 12, reserved: 9, paymentOpened: 7, paid: 5 };

const world = vi.hoisted(() => ({
  staff: null as unknown as StaffStorePort,
  cases: null as unknown as InMemoryCaseStore,
  audit: [] as AuditEntry[],
  claims: new Map<string, StaffSessionClaims>(),
  order: null as unknown as TicketOrder,
  tickets: [] as Ticket[],
  checks: [] as PaymentCheckDay[],
}));

vi.mock('../../../domain/staff/factory', async () => {
  const { StaffActorService } = await import('../../../domain/staff/services/staffActorService');
  const { StaffMemberService } = await import('../../../domain/staff/services/staffMemberService');
  return {
    getStaffActorService: () => new StaffActorService(world.staff),
    getStaffMemberService: () => new StaffMemberService(world.staff, {} as never),
  };
});
vi.mock('../../../domain/insights/factory', () => ({
  insightsService: {
    // O documento interno pode ganhar campos: a resposta leva só as quantidades.
    getPurchaseFunnel: async () => ({
      tickets: { ...STEPS, itemId: 'ev' },
      bookings: { ...STEPS, itemId: 'it' },
    }),
  },
}));
vi.mock('../../../domain/audit/factory', async () => {
  const { AuditService } = await import('../../../domain/audit/services/auditService');
  const store = {
    newId: () => `audit-${world.audit.length + 1}`,
    append: async (entry: AuditEntry) => {
      world.audit.push(entry);
    },
    list: async () => ({ entries: [], nextCursor: null }),
  };
  return { getAuditService: () => new AuditService(store as never) };
});
vi.mock('../../../domain/casework/factory', async () => {
  const { CaseService } = await import('../../../domain/casework/services/caseService');
  const { CaseDeskService } = await import('../../../domain/casework/services/caseDeskService');
  const { CaseReturnService } = await import('../../../domain/casework/services/caseReturnService');
  const { CaseRefundService } = await import('../../../domain/casework/services/caseRefundService');
  const { CaseRecoveryService } = await import(
    '../../../domain/casework/services/caseRecoveryService'
  );
  const { CaseDisputeService } = await import(
    '../../../domain/casework/services/caseDisputeService'
  );
  const { CasePaymentCheckService } = await import(
    '../../../domain/casework/services/casePaymentCheckService'
  );
  return {
    getCasePaymentCheckService: () => new CasePaymentCheckService(world.cases),
    getCaseService: () => new CaseService(world.cases),
    getCaseDeskService: () => new CaseDeskService(world.cases),
    getCaseReturnService: () => new CaseReturnService(world.cases),
    getCaseRefundService: () => new CaseRefundService(world.cases),
    getCaseRecoveryService: () => new CaseRecoveryService(world.cases),
    getCaseDisputeService: () => new CaseDisputeService(world.cases),
  };
});
vi.mock('../../../infrastructure/firebase/firestoreRateLimiter', () => ({
  consumeRateLimit: async () => true,
}));
vi.mock('../../../infrastructure/firebase/publicCodes', () => ({
  FirestorePublicCodeIndex: class {
    async find() {
      return { type: 'ticket_order', id: 'order1' };
    }
  },
}));
vi.mock('../../../domain/ticketing', async (original) => {
  const real = await original<typeof import('../../../domain/ticketing')>();
  return {
    ...real,
    getTicketOrderUseCase: async (_actor: unknown, id: string) => {
      if (id !== world.order.id) throw new real.OrderNotFoundError(id);
      return { order: world.order, tickets: world.tickets };
    },
    getOrderTransferWindowUseCase: async () => ({ allowed: true, until: STARTS }),
    listOrderRefundsUseCase: async () => [],
  };
});
vi.mock('../../../domain/events', async (original) => ({
  ...(await original<typeof import('../../../domain/events')>()),
  getEventListingByIdUseCase: async () => ({ ownerId: 'seller', title: 'Forró na Duna' }),
}));
vi.mock('../../../domain/users', async (original) => ({
  ...(await original<typeof import('../../../domain/users')>()),
  getUserProfileUseCase: async () => ({ preferredLocale: 'pt-BR' }),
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
vi.mock('../../../domain/payment', async (original) => ({
  ...(await original<typeof import('../../../domain/payment')>()),
  getPayoutEntryForReferenceUseCase: async () => null,
  listOwnerPaymentAccountsUseCase: async () => [],
  getRefundedTotalUseCase: async () => ({
    paidMinor: 36_900,
    refundedMinor: 36_900,
    outsideRefundIds: ['re_fora'],
  }),
  listPaymentChecksUseCase: async () => world.checks,
  getStripeWatchSummaryUseCase: async () => ({ checkedAt: null, alert: null }),
}));
vi.mock('../../../domain/notifications', () => ({ createNotificationUseCase: async () => {} }));

import { openPaymentCheckCaseUseCase } from '../../../domain/casework';
import { InMemoryCaseStore as CaseStore } from '../../../domain/casework/adapters/inMemoryCaseStore';
import {
  InMemoryStaffStore,
  readyStaffMember,
  seedStaffScenario,
} from '../../../domain/staff/adapters/inMemoryStaffStore';
import type { StaffRoleId } from '../../../domain/staff/types/staffRoles';
import { runWithLogContext } from '../../../infrastructure/logging/structuredLog';
import { consoleRouter } from './consoleRoutes';
import { resetStaffTokenVerifier, setStaffTokenVerifier } from './requireStaff';

let server: Server;
let base = '';

beforeAll(async () => {
  setStaffTokenVerifier({
    verify: async (token: string) => {
      const claims = world.claims.get(token);
      if (!claims) throw new Error('token inválido');
      return claims;
    },
  });
  const app = express();
  app.use((_req, _res, next) => runWithLogContext({ requestId: 'req-1' }, next));
  app.use(express.json());
  app.use('/api/console', consoleRouter);
  server = app.listen(0, '127.0.0.1');
  await new Promise((resolve) => server.once('listening', resolve));
  base = `http://127.0.0.1:${(server.address() as AddressInfo).port}/api/console`;
});
afterAll(async () => {
  resetStaffTokenVerifier();
  await new Promise((resolve) => server.close(resolve));
});

beforeEach(() => {
  const at = new Date(Date.now() - 86_400_000).toISOString();
  const store = new InMemoryStaffStore();
  seedStaffScenario(store, at);
  for (const [uid, roleId, groupId] of [
    ['support', 'support1', 'g-s1'],
    ['ops', 'opsEngineer', 'g-ops'],
    ['analyst', 'financeAnalyst', 'g-fin'],
    ['approver', 'financeApprover', 'g-fin'],
  ] satisfies [string, StaffRoleId, string][]) {
    store.members.set(uid, readyStaffMember(uid, at, { roles: [{ roleId, groupId }] }));
  }
  world.staff = store;
  world.cases = new CaseStore();
  world.audit = [];
  world.claims.clear();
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
  ].map((item) => ({ ...item, status: 'issued', issuedAt: at })) as unknown as Ticket[];
});

async function call(uid: string | null, method: string, path: string, body?: unknown) {
  if (uid) {
    world.claims.set(`tok-${uid}`, {
      uid,
      ownerClaim: false,
      secondFactor: true,
      authTime: Math.floor(Date.now() / 1000),
    });
  }
  const response = await fetch(`${base}${path}`, {
    method,
    headers: {
      ...(uid ? { authorization: `Bearer tok-${uid}` } : {}),
      ...(body === undefined ? {} : { 'content-type': 'application/json' }),
    },
    ...(body === undefined ? {} : { body: JSON.stringify(body) }),
  });
  return { status: response.status, body: await response.json() };
}

const PURCHASE = { type: 'ticket_order', id: 'order1' };
const CONTACT = { ...PURCHASE, topic: 'ticket_missing', channel: 'whatsapp', note: 'Não chegou' };

async function openCase(): Promise<string> {
  const { body } = await call('support', 'POST', '/cases', CONTACT);
  return body.data.id;
}

describe('Casos e Busca pela API do console (D54)', () => {
  it('sem token, 401; sem a permissão da rota, 403', async () => {
    expect((await call(null, 'GET', '/cases')).status).toBe(401);
    expect((await call('admin1', 'POST', '/searches', { text: 'UG-7K4M-9XWR' })).status).toBe(403);
    expect((await call('ops', 'POST', '/cases', CONTACT)).status).toBe(403);
    const id = await openCase();
    for (const [path, body] of [
      ['manual-return', { reason: 'no_answer' }],
      ['fix', { note: 'Corrigido' }],
    ] as const) {
      const denied = await call('support', 'POST', `/cases/${id}/${path}`, body);
      expect(denied).toMatchObject({ status: 403, body: { error: { code: 'FORBIDDEN' } } });
    }
  });

  it('campo a mais, motivo fora da lista ou nota faltando: 400 VALIDATION_ERROR', async () => {
    const id = await openCase();
    for (const [path, body] of [
      ['/searches', { text: 'UG-7K4M-9XWR', role: 'admin' }],
      ['/cases', { ...CONTACT, topic: 'app_failure' }],
      ['/cases', { ...CONTACT, assigneeUid: 'lead1' }],
      ['/record-openings', { ...PURCHASE, reason: 'curiosidade' }],
      [`/cases/${id}/forward`, { to: 'support2', reason: 'porque sim' }],
      [`/cases/${id}/return-requests`, { position: 2, hours: 36, reason: 'wrong_person' }],
      [`/cases/${id}/incidents`, { note: '' }],
    ] as const) {
      const refused = await call('support', 'POST', path, body);
      expect(refused, path).toMatchObject({
        status: 400,
        body: { error: { code: 'VALIDATION_ERROR' } },
      });
    }
  });

  it('o contato registrado responde 201 e abre o atendimento sem dado pessoal', async () => {
    const opened = await call('support', 'POST', '/cases', CONTACT);
    expect(opened.status).toBe(201);
    expect(opened.body.data).toMatchObject({ state: 'claimed', assigneeUid: 'support' });
    const detail = await call('support', 'GET', `/cases/${opened.body.data.id}`);
    expect(detail.body.data).toMatchObject({
      mine: true,
      canClaim: false,
      requester: { username: 'buyer.arroba', shortName: 'Ana L.' },
      purchase: {
        totalMinor: 36_900,
        buyer: { username: 'buyer.arroba' },
        transferred: [{ position: 2, owner: { username: 'receiver.arroba' } }],
      },
    });
    const text = JSON.stringify(detail.body);
    for (const secret of ['segredo', '+5588', 'Bia Souza', 'relatedUids', 'requesterUid']) {
      expect(text).not.toContain(secret);
    }
  });

  it('IDOR: caso de outra fila não abre; quem não assumiu não responde', async () => {
    const id = await openCase();
    expect(await call('ops', 'GET', `/cases/${id}`)).toMatchObject({
      status: 403,
      body: { error: { code: 'CASE_FORBIDDEN' } },
    });
    expect((await call('support', 'GET', '/cases/nao-existe')).status).toBe(404);
    const reply = { text: 'Oi', after: 'wait' };
    expect(await call('lead1', 'POST', `/cases/${id}/replies`, reply)).toMatchObject({
      status: 409,
      body: { error: { code: 'CASE_NOT_YOURS' } },
    });
  });

  it('passar para uma fila que a pessoa não vê devolve o caso vazio, e não um erro', async () => {
    const id = await openCase();
    const moved = await call('support', 'POST', `/cases/${id}/forward`, {
      to: 'support2',
      reason: 'above_limit',
    });
    expect(moved).toMatchObject({ status: 200, body: { data: null } });
    const lead = await call('lead1', 'GET', `/cases/${id}`);
    expect(lead.body.data).toMatchObject({ queue: 'support2', canClaim: true, mine: false });
    const claimed = await call('lead1', 'POST', `/cases/${id}/claim`);
    expect(claimed.body.data).toMatchObject({ mine: true, canClaim: false });
  });

  it('o Analista financeiro responde na conversa do caso que assumiu (D57)', async () => {
    const id = await openCase();
    const moved = await call('support', 'POST', `/cases/${id}/forward`, {
      to: 'finance',
      reason: 'money',
    });
    expect(moved.status).toBe(200);
    const reply = { text: 'O reembolso cai em até 5 dias úteis.', after: 'wait' };
    expect((await call('analyst', 'POST', `/cases/${id}/replies`, reply)).status).toBe(409);
    expect((await call('analyst', 'POST', `/cases/${id}/claim`)).status).toBe(200);
    expect(await call('analyst', 'POST', `/cases/${id}/replies`, reply)).toMatchObject({
      status: 200,
      body: {
        data: { messages: expect.arrayContaining([expect.objectContaining({ text: reply.text })]) },
      },
    });
  });

  it('a ficha pede atendimento ou motivo, e a leitura fica na Auditoria sem PII', async () => {
    expect(await call('support', 'POST', '/record-openings', PURCHASE)).toMatchObject({
      status: 403,
      body: { error: { code: 'RECORD_NEEDS_CASE' } },
    });
    await openCase();
    const record = await call('support', 'POST', '/record-openings', PURCHASE);
    expect(record).toMatchObject({ status: 200, body: { data: { code: 'UG-7K4M-9XWR' } } });
    expect(world.audit.at(-1)).toMatchObject({
      action: 'record.open',
      target: { type: 'purchase', id: 'UG-7K4M-9XWR' },
    });
    expect(JSON.stringify(world.audit)).not.toMatch(/segredo|\+5588|Souza/);
  });

  it('reembolso recusado: quem pede não aprova pela rota, quem aprova não paga nem vê a chave', async () => {
    const id = await openCase();
    const paid = { transactionCode: 'E12345678202601051031abcdefghijk' };
    for (const [uid, path, body] of [
      ['support', 'pix-requests', {}],
      ['support', 'refund-retries', {}],
      ['analyst', 'pix-decisions', { approve: true }],
      ['approver', 'pix-key-readings', {}],
      ['approver', 'pix-payments', paid],
      ['approver', 'pix-key-problems', { reason: 'other_name' }],
    ] as const) {
      const denied = await call(uid, 'POST', `/cases/${id}/${path}`, body);
      expect(denied, path).toMatchObject({ status: 403, body: { error: { code: 'FORBIDDEN' } } });
    }
    // Com a permissão, o caso ainda precisa ser da pessoa (IDOR).
    expect(await call('analyst', 'POST', `/cases/${id}/pix-key-readings`, {})).toMatchObject({
      status: 403,
      body: { error: { code: 'CASE_FORBIDDEN' } },
    });
  });

  it('reembolso recusado: código do Pix, motivo e campos conferidos no servidor', async () => {
    for (const [uid, path, body] of [
      ['analyst', 'pix-payments', { transactionCode: '12345' }],
      [
        'analyst',
        'pix-payments',
        { transactionCode: 'E12345678202601051031abcdefghijk', paidBy: 'x' },
      ],
      ['analyst', 'pix-key-problems', { reason: 'porque sim' }],
      ['approver', 'pix-decisions', { approve: false }],
      ['approver', 'pix-decisions', { approve: true, amountMinor: 1 }],
      ['approver', 'pix-decisions', { approve: 'true' }],
    ] as const) {
      const refused = await call(uid, 'POST', `/cases/case-1/${path}`, body);
      expect(refused, JSON.stringify(body)).toMatchObject({
        status: 400,
        body: { error: { code: 'VALIDATION_ERROR' } },
      });
    }
  });

  it('contestação: só quem cuida do caso no Financeiro defende, aceita ou conclui', async () => {
    const id = await openCase();
    const routes = [
      ['dispute-defenses', { addition: '' }],
      ['dispute-acceptances', { reason: 'no_evidence', note: '' }],
      ['dispute-conclusions', { reason: 'no_proof', note: '' }],
    ] as const;
    for (const [path, body] of routes) {
      const denied = await call('support', 'POST', `/cases/${id}/${path}`, body);
      expect(denied, path).toMatchObject({ status: 403, body: { error: { code: 'FORBIDDEN' } } });
      // Com a permissão, o caso ainda precisa ser da pessoa (IDOR).
      const other = await call('analyst', 'POST', `/cases/${id}/${path}`, body);
      expect(other, path).toMatchObject({
        status: 403,
        body: { error: { code: 'CASE_FORBIDDEN' } },
      });
    }
  });

  it('contestação: motivo fora da lista e campo a mais param no servidor', async () => {
    for (const [path, body] of [
      ['dispute-defenses', { addition: '', amountMinor: 1 }],
      ['dispute-acceptances', { reason: 'porque sim', note: '' }],
      ['dispute-conclusions', { reason: 'no_proof', note: '', outcome: 'won' }],
      ['dispute-conclusions', { reason: 'porque sim', note: '' }],
    ] as const) {
      const refused = await call('analyst', 'POST', `/cases/case-1/${path}`, body);
      expect(refused, JSON.stringify(body)).toMatchObject({
        status: 400,
        body: { error: { code: 'VALIDATION_ERROR' } },
      });
    }
  });

  async function outsideRefund(): Promise<string> {
    const { supportCase } = await openPaymentCheckCaseUseCase({
      topic: 'refund_outside_app',
      subject: {
        type: 'ticket_order',
        id: 'order1',
        code: 'UG-7K4M-9XWR',
        title: 'Forró na Duna',
        startsAt: STARTS,
        timeZone: null,
        city: null,
      },
      linkId: 'pi_1',
      cause: { code: 'refund_outside_app', facts: { amountMinor: 36_900, paidMinor: 36_900 } },
      relatedUids: ['buyer', 'seller'],
      locale: 'pt-BR',
    });
    return supportCase.id;
  }

  it('conferência com o Stripe: só o Financeiro lê, e a resposta leva só o que a tela mostra', async () => {
    const id = await outsideRefund();
    world.checks = [
      {
        day: '2026-12-23',
        finishedAt: '2026-12-23T09:12:00.000Z',
        coveredUntil: '2026-12-23T08:55:00.000Z',
        payments: 198,
        corrected: 0,
        casesOpened: 0,
      },
    ];
    await expect(call('support', 'GET', '/payment-checks')).resolves.toMatchObject({ status: 403 });
    const { status, body } = await call('analyst', 'GET', '/payment-checks');
    expect(status).toBe(200);
    expect(body.data).toEqual({
      today: null,
      days: [
        {
          day: '2026-12-23',
          finishedAt: '2026-12-23T09:12:00.000Z',
          payments: 198,
          corrected: 0,
          casesOpened: 0,
        },
      ],
      cases: [{ id, topic: 'refund_outside_app', code: 'UG-7K4M-9XWR', amountMinor: 36_900 }],
    });
  });

  it('compras por etapa: só o Financeiro, num dos três períodos, e só quantidades (D57)', async () => {
    await expect(call('support', 'GET', '/purchase-steps?days=7')).resolves.toMatchObject({
      status: 403,
    });
    const { status, body } = await call('analyst', 'GET', '/purchase-steps?days=30');
    expect(status).toBe(200);
    expect(body.data).toEqual({ tickets: STEPS, bookings: STEPS });
    for (const query of ['', '?days=365', '?days=7&days=30']) {
      await expect(call('analyst', 'GET', `/purchase-steps${query}`), query).resolves.toMatchObject(
        {
          status: 400,
          body: { error: { code: 'VALIDATION_ERROR' } },
        }
      );
    }
  });

  it('vigia dos avisos: da Operação técnica, não do Atendimento nem do Financeiro', async () => {
    await expect(call('ops', 'GET', '/stripe-watch')).resolves.toMatchObject({ status: 200 });
    for (const uid of ['support', 'analyst']) {
      await expect(call(uid, 'GET', '/stripe-watch'), uid).resolves.toMatchObject({ status: 403 });
    }
  });

  it('reembolso fora do app: a ficha traz a decisão, e só quem assumiu decide', async () => {
    const id = await outsideRefund();
    const { body } = await call('analyst', 'GET', `/cases/${id}`);
    expect(body.data.outsideRefund).toEqual({
      refundedMinor: 36_900,
      paidMinor: 36_900,
      cancelBlock: null,
      canDecide: true,
      keepBlock: 'limit',
      partnerPix: null,
    });
    const decision = { reason: 'buyer_asked', note: '' };
    for (const [path, sent] of [
      ['outside-refund-cancellations', decision],
      ['outside-refund-coverages', decision],
      ['partner-pix-payments', decision],
      ['payment-returns', { note: '' }],
    ] as const) {
      const denied = await call('support', 'POST', `/cases/${id}/${path}`, sent);
      expect(denied, path).toMatchObject({ status: 403, body: { error: { code: 'FORBIDDEN' } } });
      const other = await call('analyst', 'POST', `/cases/${id}/${path}`, sent);
      expect(other, path).toMatchObject({
        status: 409,
        body: { error: { code: 'CASE_NOT_YOURS' } },
      });
    }
  });

  it('conferência: motivo fora da lista, valor e campo a mais param no servidor', async () => {
    for (const [path, sent] of [
      ['outside-refund-cancellations', { reason: 'porque sim', note: '' }],
      ['outside-refund-cancellations', { reason: 'buyer_asked', note: '', amountMinor: 1 }],
      ['outside-refund-coverages', { note: '' }],
      ['partner-pix-payments', { reason: 'porque sim', note: '' }],
      ['partner-pix-payments', { reason: 'buyer_asked', note: '', pixKey: 'x@exemplo.com' }],
      ['payment-returns', { note: '', amountMinor: 1 }],
    ] as const) {
      const refused = await call('analyst', 'POST', `/cases/case-1/${path}`, sent);
      expect(refused, JSON.stringify(sent)).toMatchObject({
        status: 400,
        body: { error: { code: 'VALIDATION_ERROR' } },
      });
    }
  });
});
