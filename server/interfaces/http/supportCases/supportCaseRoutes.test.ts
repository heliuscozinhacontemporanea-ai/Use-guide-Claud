import type { Server } from 'node:http';
import type { AddressInfo } from 'node:net';
import express from 'express';
import { afterAll, beforeAll, beforeEach, describe, expect, it, vi } from 'vitest';
import type { InMemoryCaseStore } from '../../../domain/casework/adapters/inMemoryCaseStore';
import type { Ticket, TicketOrder } from '../../../domain/ticketing';

const STARTS = '2099-12-07T01:00:00.000Z';

const world = vi.hoisted(() => ({
  store: null as unknown as InMemoryCaseStore,
  order: null as unknown as TicketOrder,
  tickets: [] as Ticket[],
  returned: [] as unknown[],
  notices: [] as { type: string; recipientUid: string }[],
}));

vi.mock('../../../infrastructure/auth/authMiddleware', () => ({
  verifyAuthToken: (
    req: { headers: Record<string, string>; user?: unknown },
    res: { status: (n: number) => { json: (b: unknown) => unknown } },
    next: () => void
  ) => {
    const uid = req.headers['x-uid'];
    if (!uid) return res.status(401).json({ error: { code: 'UNAUTHENTICATED' } });
    req.user = { uid };
    return next();
  },
}));
vi.mock('../../../infrastructure/firebase/firestoreRateLimiter', () => ({
  consumeRateLimit: async () => true,
}));
vi.mock('../../../domain/casework/factory', async () => {
  const { CaseService } = await import('../../../domain/casework/services/caseService');
  const { CaseDeskService } = await import('../../../domain/casework/services/caseDeskService');
  const { CaseReturnService } = await import('../../../domain/casework/services/caseReturnService');
  const { CaseRefundService } = await import('../../../domain/casework/services/caseRefundService');
  return {
    getCaseService: () => new CaseService(world.store),
    getCaseDeskService: () => new CaseDeskService(world.store),
    getCaseReturnService: () => new CaseReturnService(world.store),
    getCaseRefundService: () => new CaseRefundService(world.store),
  };
});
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
    returnRequestedTicketUseCase: async (input: unknown) => {
      world.returned.push(input);
      return { newTicket: { ownerUserId: 'buyer' }, previousOwnerUid: 'receiver' };
    },
  };
});
vi.mock('../../../domain/events', () => ({
  getEventListingByIdUseCase: async () => ({ ownerId: 'seller', title: 'Forró na Duna' }),
}));
vi.mock('../../../domain/users', () => ({
  getUserProfileUseCase: async () => ({ preferredLocale: undefined }),
  getUserProfilesBatchUseCase: async (uids: string[]) =>
    Object.fromEntries(uids.map((uid) => [uid, { username: `${uid}.arroba` }])),
}));
vi.mock('../../../domain/payment', () => ({
  PaymentDomainError: class extends Error {},
  getPayoutEntryForReferenceUseCase: async () => ({
    status: 'on_hold',
    holdReasons: ['claim'],
    partnerAmountMinor: 32_400,
    releaseAt: STARTS,
  }),
  listOwnerPaymentAccountsUseCase: async () => [],
  payoutExpectedAt: (entry: { releaseAt: string }) => entry.releaseAt,
}));
vi.mock('../../../domain/bookings', () => ({
  BookingDomainError: class extends Error {},
  getBookingUseCase: async () => null,
}));
vi.mock('../../../domain/notifications', () => ({
  createNotificationUseCase: async (notice: { type: string; recipientUid: string }) => {
    world.notices.push(notice);
  },
}));
vi.mock(
  '../../../application/usecases/purchases/getTicketOrderPaymentStatusApplicationUseCase',
  () => ({
    getTicketOrderPaymentStatusApplicationUseCase: async () => ({ outcome: 'confirmed' }),
  })
);
vi.mock(
  '../../../application/usecases/purchases/getBookingPaymentStatusApplicationUseCase',
  () => ({
    getBookingPaymentStatusApplicationUseCase: async () => ({ outcome: 'confirmed' }),
  })
);

import { InMemoryCaseStore as Store } from '../../../domain/casework/adapters/inMemoryCaseStore';
import { supportCaseRouter } from './supportCaseRoutes';

let server: Server;
let base = '';

beforeAll(async () => {
  const app = express();
  app.use(express.json());
  app.use('/api/support-cases', supportCaseRouter);
  server = app.listen(0);
  await new Promise((resolve) => server.once('listening', resolve));
  base = `http://127.0.0.1:${(server.address() as AddressInfo).port}/api/support-cases`;
});
afterAll(() => new Promise((resolve) => server.close(resolve)));

beforeEach(() => {
  world.store = new Store();
  world.returned = [];
  world.notices = [];
  world.order = {
    id: 'order1',
    code: 'UG-7K4M-9XWR',
    buyerId: 'buyer',
    buyerSnapshot: { name: 'Ana Souza', email: 'segredo@example.com' },
    eventListingId: 'e1',
    eventSnapshot: { title: 'Forró na Duna', startsAt: STARTS, timeZone: 'America/Fortaleza' },
    status: 'paid',
    totalMinor: 36_900,
    ticketCount: 2,
    createdAt: '2026-12-01T00:00:00.000Z',
  } as unknown as TicketOrder;
  world.tickets = [
    { id: 't1', position: 1, status: 'issued', ownerUserId: 'buyer', holderName: 'Ana Souza' },
    { id: 't2', position: 2, status: 'issued', ownerUserId: 'buyer', holderName: 'Bia Souza' },
  ].map((item) => ({ ...item, issuedAt: '2026-12-01T00:00:00.000Z' })) as Ticket[];
});

async function call(uid: string | null, method: string, path: string, body?: unknown) {
  const response = await fetch(`${base}${path}`, {
    method,
    headers: {
      'Content-Type': 'application/json',
      'Accept-Language': 'fr-CA,fr;q=0.9',
      ...(uid ? { 'x-uid': uid } : {}),
    },
    ...(body === undefined ? {} : { body: JSON.stringify(body) }),
  });
  const json = (await response.json()) as {
    data: Record<string, never> & { id: string };
    error?: { code: string };
  };
  return { status: response.status, ...json };
}

const PURCHASE = { type: 'ticket_order', id: 'order1' };
const MISSING = { ...PURCHASE, topic: 'ticket_missing' };

async function openCase(message = 'Minha amiga não recebeu') {
  return (await call('buyer', 'POST', '/', { ...MISSING, message })).data;
}

describe('atendimento no app (D54)', () => {
  it('sem login, 401; campo extra, assunto da equipe ou caminho no id, 400', async () => {
    expect((await call(null, 'GET', '/')).status).toBe(401);
    for (const body of [
      { ...MISSING, uid: 'outra' },
      { ...PURCHASE, topic: 'app_failure' },
      { ...PURCHASE, topic: 'refund_rejected' },
      { ...PURCHASE, topic: 'dispute' },
      { ...MISSING, id: 'a/b' },
    ]) {
      const answer = await call('buyer', 'POST', '/diagnoses', body);
      expect(answer.status).toBe(400);
      expect(answer.error?.code).toBe('VALIDATION_ERROR');
    }
  });

  it('encontra o ingresso que ainda está com quem comprou', async () => {
    const { data } = await call('buyer', 'POST', '/diagnoses', MISSING);
    expect(data).toEqual({
      role: 'buyer',
      cause: { code: 'ticket_with_you', facts: { position: 2, date: STARTS } },
      choices: [],
      ticket: { id: 't2', position: 2, holderName: 'Bia Souza' },
    });
  });

  it('compra paga com ingresso faltando é falha nossa: abre o atendimento e o incidente', async () => {
    world.tickets = world.tickets.slice(0, 1);
    const opened = await openCase('Só veio um');
    expect(opened.cause).toEqual({ code: 'data_mismatch', facts: {} });
    const all = await world.store.listBySubject('ticket_order', 'order1', 10);
    expect(all.map((item) => [item.topic, item.queue]).sort()).toEqual([
      ['app_failure', 'ops'],
      ['ticket_missing', 'support1'],
    ]);
  });

  it('o parceiro vê o motivo do repasse da própria venda, e não os assuntos de quem comprou', async () => {
    const payout = await call('seller', 'POST', '/diagnoses', { ...PURCHASE, topic: 'payout' });
    expect(payout.data.cause).toMatchObject({ code: 'payout_claim' });
    expect((await call('seller', 'POST', '/diagnoses', MISSING)).status).toBe(422);
    expect(
      (await call('buyer', 'POST', '/diagnoses', { ...PURCHASE, topic: 'payout' })).status
    ).toBe(422);
  });

  it('compra de outra pessoa responde igual a compra que não existe', async () => {
    const other = await call('stranger', 'POST', '/diagnoses', MISSING);
    const none = await call('stranger', 'POST', '/diagnoses', { ...MISSING, id: 'nada' });
    expect(other.status).toBe(404);
    expect(other.error).toEqual(none.error);
    expect((await call('stranger', 'POST', '/', { ...MISSING, message: 'oi' })).status).toBe(404);
  });

  it('abre com protocolo, no idioma do aparelho, e a resposta não traz dado interno', async () => {
    const opened = await openCase();
    expect(opened.code).toMatch(/^AT-/);
    const stored = await world.store.get(opened.id);
    expect(stored?.locale).toBe('fr');
    const conversation = await call('buyer', 'GET', `/${opened.id}`);
    const text = JSON.stringify(conversation.data);
    for (const secret of ['seller', 'segredo@', 'support1', 'dueAt', 'relatedUids', 'authorUid']) {
      expect(text).not.toContain(secret);
    }
    expect(conversation.data.messages).toMatchObject([{ from: 'person', teamName: null }]);
  });

  it('IDOR: atendimento de outra pessoa não abre, não recebe mensagem e não devolve ingresso', async () => {
    const { id } = await openCase();
    const none = await call('stranger', 'GET', '/nada');
    for (const [method, path, body] of [
      ['GET', `/${id}`, undefined],
      ['POST', `/${id}/messages`, { message: 'oi' }],
      ['POST', `/${id}/return`, undefined],
    ] as const) {
      const answer = await call('stranger', method, path, body);
      expect(answer.status).toBe(404);
      expect(answer.error).toEqual(none.error);
    }
    expect((await call('stranger', 'GET', '/')).data).toEqual([]);
    expect(world.returned).toEqual([]);
  });

  it('quem recebeu vê só o pedido, sem a compra nem o relato, e devolve pelo atendimento', async () => {
    const { id } = await openCase('Mandei para a pessoa errada');
    const { CaseReturnService } = await import(
      '../../../domain/casework/services/caseReturnService'
    );
    const { CaseDeskService } = await import('../../../domain/casework/services/caseDeskService');
    const agent = {
      uid: 'staff1',
      name: 'Marina',
      queues: ['support1' as const],
      readQueues: [],
      declaredUids: [],
    };
    await new CaseDeskService(world.store).claim(agent, id);
    await new CaseReturnService(world.store).ask(agent, id, {
      ticketId: 't2',
      position: 2,
      receiverUid: 'receiver',
      receiverLocale: 'pt-BR',
      hours: 24,
      reason: 'wrong_person',
    });

    const seen = await call('receiver', 'GET', `/${id}`);
    expect(seen.data).toMatchObject({
      role: 'receiver',
      cause: null,
      subject: { id: null, code: 'UG-7K4M-9XWR-2' },
      returnRequest: { open: true },
    });
    expect(JSON.stringify(seen.data)).not.toContain('Mandei para a pessoa errada');

    // Quem comprou não usa a devolução de quem recebeu.
    expect((await call('buyer', 'POST', `/${id}/return`)).status).toBe(409);
    const done = await call('receiver', 'POST', `/${id}/return`);
    expect(done.status).toBe(200);
    expect(world.returned).toEqual([{ ticketId: 't2', actorUid: 'receiver', actorType: 'user' }]);
    expect(world.notices).toMatchObject([{ type: 'ticket_returned', recipientUid: 'buyer' }]);
    expect((await call('receiver', 'POST', `/${id}/return`)).status).toBe(409);
  });
});
