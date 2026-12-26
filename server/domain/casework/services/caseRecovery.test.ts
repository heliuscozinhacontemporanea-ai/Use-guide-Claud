import { beforeEach, describe, expect, it } from 'vitest';
import { InMemoryCaseStore } from '../adapters/inMemoryCaseStore';
import type { CaseAgent } from '../types/caseAgent';
import { CaseDeskService } from './caseDeskService';
import { CaseRecoveryService, type RefundRefusal } from './caseRecoveryService';

// Quinta-feira, 24/12/2026, meio-dia em Brasília.
const NOW = new Date('2026-12-24T15:00:00.000Z');

const agent = (overrides: Partial<CaseAgent> = {}): CaseAgent => ({
  uid: 'bia',
  name: 'Bia',
  queues: ['finance'],
  readQueues: [],
  declaredUids: [],
  ...overrides,
});
const approver = agent({ uid: 'rui', name: 'Rui', queues: ['financeApprover'] });

const REFUSAL: RefundRefusal = {
  topic: 'refund_rejected',
  linked: { type: 'refund_recovery', id: 'rr_booking_bk_1' },
  subject: {
    type: 'booking',
    id: 'bk_1',
    code: 'UG-7K4M-9XWR',
    title: 'Passeio ao pôr do sol',
    startsAt: '2026-12-24T18:00:00.000Z',
    timeZone: 'America/Fortaleza',
    city: 'Jijoca de Jericoacoara',
  },
  relatedUids: ['ana', 'partner'],
  locale: 'pt-BR',
  cause: 'bank',
  needsKey: true,
};

describe('caso do reembolso recusado (D56)', () => {
  let store: InMemoryCaseStore;
  let cases: CaseRecoveryService;
  let desk: CaseDeskService;
  let clock = NOW;

  beforeEach(() => {
    clock = NOW;
    store = new InMemoryCaseStore();
    cases = new CaseRecoveryService(store, () => clock);
    desk = new CaseDeskService(store, () => clock);
  });

  it('nasce no Financeiro, sem conversa, esperando a chave, com 2 dias úteis de prazo', async () => {
    const item = await cases.open(REFUSAL);
    expect(item).toMatchObject({
      topic: 'refund_rejected',
      queue: 'finance',
      state: 'waiting',
      waitingFor: 'pix_key',
      requesterUid: null,
      participantUids: [],
      relatedUids: ['ana', 'partner'],
      // Sexta e segunda: sábado e domingo não contam, e o início do serviço não encurta o prazo.
      dueAt: '2026-12-28T15:00:00.000Z',
    });
  });

  it('o mesmo reembolso continua o caso aberto; resolvido, nasce outro', async () => {
    const first = await cases.open(REFUSAL);
    expect((await cases.open({ ...REFUSAL, needsKey: false })).id).toBe(first.id);
    expect(await store.get(first.id)).toMatchObject({ state: 'queued', waitingFor: null });
    await cases.finish(first.id, 'refund_sent');
    expect((await cases.open(REFUSAL)).id).not.toBe(first.id);
  });

  it('a chave chega e o prazo recomeça', async () => {
    const { id } = await cases.open(REFUSAL);
    clock = new Date('2026-12-26T15:00:00.000Z');
    expect(await cases.keyReceived(id)).toMatchObject({
      state: 'queued',
      waitingFor: null,
      dueAt: '2026-12-29T15:00:00.000Z',
    });
  });

  it('pedido vai para quem aprova e volta para quem pediu', async () => {
    const { id } = await cases.open({ ...REFUSAL, needsKey: false });
    await desk.claim(agent(), id);
    expect(await cases.pixRequested(agent(), id, 15_000)).toMatchObject({
      queue: 'financeApprover',
      state: 'queued',
      assigneeUid: null,
    });
    await desk.claim(approver, id);
    expect(
      await cases.pixDecided(approver, id, { approved: true, requestedBy: 'bia' })
    ).toMatchObject({ queue: 'finance', state: 'claimed', assigneeUid: 'bia' });
    expect(await cases.paidByPix(agent(), id, 15_000)).toMatchObject({
      state: 'resolved',
      outcome: 'paid_by_pix',
      reopenUntil: null,
    });
    const events = (await store.listEvents(id, 20)).map((event) => event.type);
    expect(events).toEqual([
      'opened',
      'refund_refused',
      'claimed',
      'pix_requested',
      'claimed',
      'pix_approved',
      'pix_paid',
      'resolved',
    ]);
  });

  it('recusa que chega com o caso na aprovação volta ao Financeiro sem ninguém', async () => {
    const { id } = await cases.open({ ...REFUSAL, needsKey: false });
    await desk.claim(agent(), id);
    await cases.pixRequested(agent(), id, 15_000);
    await desk.claim(approver, id);
    expect(await cases.open({ ...REFUSAL, needsKey: false })).toMatchObject({
      queue: 'finance',
      state: 'queued',
      assigneeUid: null,
    });
  });

  it('só age quem está com o caso, e só no assunto certo', async () => {
    const { id } = await cases.open({ ...REFUSAL, needsKey: false });
    await expect(cases.held(agent(), id)).rejects.toMatchObject({ code: 'CASE_NOT_YOURS' });
    await desk.claim(agent(), id);
    expect(await cases.held(agent(), id)).toMatchObject({ linkId: 'rr_booking_bk_1' });
    await expect(cases.held(agent({ declaredUids: ['ana'] }), id)).rejects.toMatchObject({
      code: 'CONFLICT_OF_INTEREST',
    });
    await store.update(id, (current) => ({ next: { ...current, linked: null } }));
    await expect(cases.held(agent(), id)).rejects.toMatchObject({ code: 'CASE_QUEUE_INVALID' });
  });

  it('termina com a decisão do dinheiro: responder não resolve, e o texto não é gravado', async () => {
    const { id } = await cases.open({ ...REFUSAL, needsKey: false });
    await desk.claim(agent(), id);
    const reply = { text: 'Resolvido.', thread: 'requester' } as const;
    await expect(desk.reply(agent(), id, { ...reply, after: 'resolve' })).rejects.toMatchObject({
      code: 'CASE_QUEUE_INVALID',
    });
    expect(await store.get(id)).toMatchObject({ state: 'claimed', assigneeUid: 'bia' });
    expect((await store.listEvents(id, 50)).map((event) => event.type)).not.toContain('replied');
  });
});
