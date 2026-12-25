import { beforeEach, describe, expect, it } from 'vitest';
import { InMemoryCaseStore } from '../adapters/inMemoryCaseStore';
import type { CaseAgent } from '../types/caseAgent';
import { CasePaymentCheckService, type PaymentCheckFinding } from './casePaymentCheckService';

const NOW = new Date('2026-12-24T09:10:00.000Z');
const SUBJECT = {
  type: 'ticket_order',
  id: 'ord_1',
  code: 'UG-4HQP-2C9T',
  title: 'Forró na Duna',
  startsAt: null,
  timeZone: null,
  city: null,
} as const;

let store: InMemoryCaseStore;
let service: CasePaymentCheckService;

const refund = (amountMinor = 8_300, over: Partial<PaymentCheckFinding> = {}) =>
  service.open({
    topic: 'refund_outside_app',
    subject: SUBJECT,
    linkId: 'pi_1',
    cause: { code: 'refund_outside_app', facts: { amountMinor, paidMinor: 8_300 } },
    relatedUids: ['ana', 'seller'],
    locale: 'pt-BR',
    ...over,
  });
const agent = (over: Partial<CaseAgent> = {}): CaseAgent => ({
  uid: 'nina',
  name: 'Nina',
  queues: ['finance'],
  readQueues: [],
  declaredUids: [],
  ...over,
});
const TOPICS = ['refund_outside_app', 'payment_unmatched'] as const;

beforeEach(() => {
  store = new InMemoryCaseStore();
  service = new CasePaymentCheckService(store, () => NOW);
});

describe('casos que a conferência com o Stripe abre (D56)', () => {
  it('nasce no Financeiro, sem quem pediu, e conferir de novo não abre outro', async () => {
    const first = await refund();
    expect(first).toMatchObject({
      opened: true,
      supportCase: { queue: 'finance', requesterUid: null, state: 'queued', subject: SUBJECT },
    });
    await expect(refund()).resolves.toMatchObject({
      opened: false,
      supportCase: { id: first.supportCase.id },
    });
    expect(store.cases.size).toBe(1);
  });

  it('mais uma parte devolvida atualiza o caso aberto e entra no histórico', async () => {
    const { supportCase } = await refund(3_000);
    await expect(refund(8_300)).resolves.toMatchObject({
      opened: false,
      supportCase: { id: supportCase.id, cause: { facts: { amountMinor: 8_300 } } },
    });
    const events = await store.listEvents(supportCase.id, 10);
    expect(events.filter(({ type }) => type === 'outside_refund_found')).toHaveLength(2);
  });

  it('depois de resolvido: o mesmo valor não reabre, um valor novo abre outro caso', async () => {
    const { supportCase } = await refund(3_000);
    await service.finish(supportCase.id, 'purchase_kept', {
      staffUid: 'nina',
      reason: 'agreement',
      note: 'Combinado por telefone',
    });
    const events = await store.listEvents(supportCase.id, 10);
    expect(events.at(-1)).toMatchObject({
      type: 'resolved',
      staffUid: 'nina',
      params: {
        outcome: 'purchase_kept',
        reason: 'agreement',
        note: 'Combinado por telefone',
      },
    });
    await expect(refund(3_000)).resolves.toMatchObject({ opened: false });
    const again = await refund(8_300);
    expect(again.opened).toBe(true);
    expect(again.supportCase.id).not.toBe(supportCase.id);
  });

  it('dois pagamentos da mesma compra são dois casos', async () => {
    await refund();
    await expect(refund(8_300, { linkId: 'pi_2' })).resolves.toMatchObject({ opened: true });
    await service.settle('refund_outside_app', SUBJECT, 'pi_1', 'purchase_canceled');
    const states = [...store.cases.values()].map(({ linked, state }) => [linked?.id, state]);
    expect(states).toEqual(
      expect.arrayContaining([
        ['pi_1', 'resolved'],
        ['pi_2', 'queued'],
      ])
    );
  });

  it('a lista de Financeiro não mostra caso de outra fila nem ligado a uma conta da pessoa', async () => {
    const { supportCase } = await refund();
    const ids = async (who: CaseAgent) => (await service.listOpen(who, TOPICS)).map(({ id }) => id);
    await expect(ids(agent())).resolves.toEqual([supportCase.id]);
    await expect(ids(agent({ queues: [], readQueues: ['finance'] }))).resolves.toEqual([
      supportCase.id,
    ]);
    await expect(ids(agent({ queues: ['ops'] }))).resolves.toEqual([]);
    await expect(ids(agent({ declaredUids: ['seller'] }))).resolves.toEqual([]);
    await service.finish(supportCase.id, 'purchase_kept');
    await expect(ids(agent())).resolves.toEqual([]);
  });

  it('o alerta dos avisos vence em 1 hora e pode abrir de novo no próximo incidente', async () => {
    const alert = () =>
      service.open({
        topic: 'stripe_events',
        subject: { ...SUBJECT, type: 'system', id: 'stripe_events', code: '', title: 'Stripe' },
        linkId: 'stripe_events',
        cause: { code: 'stripe_silent', facts: { since: NOW.toISOString() } },
        relatedUids: [],
        locale: 'pt-BR',
      });
    const { supportCase } = await alert();
    expect(supportCase).toMatchObject({ queue: 'ops', dueAt: '2026-12-24T10:10:00.000Z' });
    await service.finish(supportCase.id, 'stripe_back');
    await expect(alert()).resolves.toMatchObject({ opened: true });
  });
});
