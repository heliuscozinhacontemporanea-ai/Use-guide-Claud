import { beforeEach, describe, expect, it } from 'vitest';
import { InMemoryCaseStore } from '../adapters/inMemoryCaseStore';
import { CaseDepositService, type DepositRefusal } from './caseDepositService';

// Quinta-feira, 24/12/2026, meio-dia em Brasília.
const NOW = new Date('2026-12-24T15:00:00.000Z');

const REFUSAL: DepositRefusal = {
  subject: {
    type: 'payment_account',
    id: 'key-1',
    code: '',
    title: 'Duna Eventos Ltda.',
    startsAt: null,
    timeZone: null,
    city: null,
  },
  ownerUid: 'partner',
  locale: 'fr',
  amountMinor: 124000,
  totalMinor: 124000,
  reason: 'account_closed',
};

describe('caso do depósito recusado (D56)', () => {
  let store: InMemoryCaseStore;
  let cases: CaseDepositService;

  beforeEach(() => {
    store = new InMemoryCaseStore();
    cases = new CaseDepositService(store, () => NOW);
  });

  it('nasce na fila do Financeiro, em nome do parceiro, com 2 dias úteis', async () => {
    const item = await cases.open(REFUSAL);
    expect(item).toMatchObject({
      topic: 'deposit_refused',
      queue: 'finance',
      state: 'queued',
      requesterUid: 'partner',
      participantUids: ['partner'],
      locale: 'fr',
      cause: { code: 'deposit_refused', facts: { amountMinor: 124000 } },
      dueAt: '2026-12-28T15:00:00.000Z',
    });
    const events = await store.listEvents(item.id, 10);
    expect(events.map((event) => event.type).sort()).toEqual(['deposit_refused', 'opened']);
  });

  it('outro depósito continua o mesmo caso; o aviso repetido não muda nada', async () => {
    const { id } = await cases.open(REFUSAL);
    await cases.open(REFUSAL);
    expect(await store.listEvents(id, 10)).toHaveLength(2);
    const second = await cases.open({ ...REFUSAL, amountMinor: 6000, totalMinor: 130000 });
    expect(second).toMatchObject({ id, cause: { facts: { amountMinor: 130000 } } });
    const events = await store.listEvents(id, 10);
    expect(events).toHaveLength(3);
    expect(events.some((event) => event.params.amountMinor === 6000)).toBe(true);
  });

  it('corrigida a conta bancária, o caso termina; o depósito seguinte abre outro', async () => {
    const { id } = await cases.open(REFUSAL);
    await cases.settle('outra-conta');
    expect((await store.get(id))?.state).toBe('queued');
    await cases.settle('key-1');
    await cases.settle('key-1');
    expect(await store.get(id)).toMatchObject({
      state: 'resolved',
      outcome: 'bank_account_fixed',
    });
    expect((await cases.open(REFUSAL)).id).not.toBe(id);
  });
});
