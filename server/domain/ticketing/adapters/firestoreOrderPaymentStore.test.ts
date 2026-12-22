import { beforeEach, describe, expect, it, vi } from 'vitest';

const { mockCollection, mockRunTransaction } = vi.hoisted(() => ({
  mockCollection: vi.fn(),
  mockRunTransaction: vi.fn(),
}));

vi.mock('../../../infrastructure/firebase/adminClient', () => ({
  adminDb: { collection: mockCollection, runTransaction: mockRunTransaction },
}));

import { FirestoreOrderPaymentStore } from './firestoreOrderPaymentStore';

type Row = Record<string, unknown>;
let data: Record<string, Map<string, Row>>;

/** Firestore em memória que recusa leitura depois da primeira escrita, como o de verdade. */
function useFakeFirestore() {
  let nextId = 0;
  const snap = (collection: string, id: string) => ({
    id,
    exists: data[collection]?.has(id) ?? false,
    ref: { collection, id },
    data: () => data[collection]?.get(id),
  });
  const query = (collection: string, filters: Array<[string, unknown]>) => ({
    collection,
    filters,
    where: (field: string, _op: string, value: unknown) =>
      query(collection, [...filters, [field, value]]),
  });
  mockCollection.mockImplementation((collection: string) => ({
    ...query(collection, []),
    doc: (id?: string) => {
      nextId += 1;
      return { collection, id: id ?? `novo-${nextId}` };
    },
  }));
  mockRunTransaction.mockImplementation(async (run: (tx: unknown) => unknown) => {
    const writes: Array<() => void> = [];
    const result = await run({
      get: async (target: {
        collection: string;
        id?: string;
        filters?: Array<[string, unknown]>;
      }) => {
        if (writes.length > 0) throw new Error('leitura depois de escrita');
        const { collection, id, filters } = target;
        if (id) return snap(collection, id);
        const rows = [...(data[collection] ?? new Map<string, Row>())];
        const docs = rows
          .filter(([, row]) => (filters ?? []).every(([field, value]) => row[field] === value))
          .map(([rowId]) => snap(collection, rowId));
        return { docs };
      },
      update: (ref: { collection: string; id: string }, patch: Row) =>
        writes.push(() => {
          data[ref.collection]?.set(ref.id, { ...data[ref.collection]?.get(ref.id), ...patch });
        }),
      set: (ref: { collection: string; id: string }, row: Row) =>
        writes.push(() => {
          data[ref.collection] ??= new Map();
          data[ref.collection]?.set(ref.id, row);
        }),
    });
    for (const write of writes) write();
    return result;
  });
}

const type = (over: Row = {}): Row => ({
  occurrenceId: 'occ-1',
  eventListingId: 'ev-1',
  name: 'Pista',
  kind: 'paid',
  priceMinor: 5000,
  quantity: 10,
  soldCount: 0,
  reservedCount: 1,
  status: 'on_sale',
  ...over,
});
const ticket = (ticketTypeId: string) => ({
  orderItemId: `it-${ticketTypeId}`,
  ticketTypeId,
  holderName: 'Quem vai',
  holderEmail: 'vai@exemplo.test',
  qrTokenHash: 'hash',
  ticketTypeSnapshot: {
    name: 'Pista',
    kind: 'paid' as const,
    unitPriceMinor: 5000,
    effectivePaidMinor: 5000,
  },
});
const CONFIRM = {
  orderId: 'ord-1',
  paymentIntentId: 'pi_1',
  paymentMethod: 'pix' as const,
  occurrenceCapacity: 100,
  ticketsToIssue: [ticket('tt-1'), ticket('tt-2')],
};

describe('FirestoreOrderPaymentStore (D52)', () => {
  const store = new FirestoreOrderPaymentStore();
  const order = () => data.ticketOrders?.get('ord-1');
  const stockOf = (id: string) => {
    const row = data.ticketTypes?.get(id);
    return [row?.soldCount, row?.reservedCount];
  };

  beforeEach(() => {
    data = {
      ticketOrders: new Map([
        [
          'ord-1',
          {
            buyerId: 'b1',
            occurrenceId: 'occ-1',
            eventListingId: 'ev-1',
            status: 'pending_payment',
          },
        ],
      ]),
      ticketTypes: new Map([
        ['tt-1', type()],
        ['tt-2', type({ name: 'Camarote' })],
      ]),
      inventoryReservations: new Map([
        ['r1', { orderId: 'ord-1', ticketTypeId: 'tt-1', quantity: 1, status: 'active' }],
        ['r2', { orderId: 'ord-1', ticketTypeId: 'tt-2', quantity: 1, status: 'active' }],
      ]),
      tickets: new Map(),
    };
    useFakeFirestore();
  });

  it('confirma um pedido com dois lotes e grava o meio de pagamento', async () => {
    const result = await store.confirmOrderPaymentAndIssueTicketsAtomic(CONFIRM);
    expect(result).toMatchObject({ alreadyPaid: false, order: { status: 'paid' } });
    expect(order()).toMatchObject({
      status: 'paid',
      paymentMethod: 'pix',
      paymentIntentId: 'pi_1',
    });
    expect(stockOf('tt-1')).toEqual([1, 0]);
    expect(stockOf('tt-2')).toEqual([1, 0]);
    expect(data.tickets?.size).toBe(2);
  });

  it('expira um pedido com dois lotes, e só uma vez', async () => {
    const first = await store.expireOrderAndReleaseInventoryAtomic('ord-1');
    expect(first).toMatchObject({ releasedQuantity: 2, alreadyReleased: false });
    expect(stockOf('tt-1')).toEqual([0, 0]);
    const again = await store.expireOrderAndReleaseInventoryAtomic('ord-1');
    expect(again).toMatchObject({ releasedQuantity: 0, alreadyReleased: true });
  });

  it('o pedido recusado pelo banco também expira (B121)', async () => {
    data.ticketOrders?.set('ord-1', { ...order(), status: 'payment_failed' });
    await expect(store.expireOrderAndReleaseInventoryAtomic('ord-1')).resolves.toMatchObject({
      releasedQuantity: 2,
    });
    expect(order()?.status).toBe('expired');
  });

  it('pagamento atrasado confirma se ainda houver lugar', async () => {
    await store.expireOrderAndReleaseInventoryAtomic('ord-1');
    await store.confirmOrderPaymentAndIssueTicketsAtomic(CONFIRM);
    expect(order()?.status).toBe('paid');
    expect(stockOf('tt-1')).toEqual([1, 0]);
    expect(stockOf('tt-2')).toEqual([1, 0]);
  });

  it.each([
    ['um dos lotes esgotou', { stock: { soldCount: 10 }, capacity: 100 }],
    ['a data lotou', { stock: {}, capacity: 1 }],
    ['a data não vende mais', { stock: {}, capacity: null }],
  ])('pagamento atrasado é recusado quando %s, sem mexer em nada', async (_name, input) => {
    await store.expireOrderAndReleaseInventoryAtomic('ord-1');
    data.ticketTypes?.set('tt-2', { ...data.ticketTypes.get('tt-2'), ...input.stock });
    await expect(
      store.confirmOrderPaymentAndIssueTicketsAtomic({
        ...CONFIRM,
        occurrenceCapacity: input.capacity,
      })
    ).rejects.toMatchObject({ code: 'LATE_PAYMENT_REJECTED' });
    expect(order()?.status).toBe('expired');
    expect(data.tickets?.size).toBe(0);
  });

  it('pedido cancelado antes de pagar não volta à vida (B122)', async () => {
    data.ticketOrders?.set('ord-1', { ...order(), status: 'canceled' });
    await expect(store.confirmOrderPaymentAndIssueTicketsAtomic(CONFIRM)).rejects.toMatchObject({
      code: 'LATE_PAYMENT_REJECTED',
    });
  });

  it('pedido pago e depois reembolsado devolve o que já existe, sem emitir de novo', async () => {
    await store.confirmOrderPaymentAndIssueTicketsAtomic(CONFIRM);
    data.ticketOrders?.set('ord-1', { ...order(), status: 'refunded' });
    const again = await store.confirmOrderPaymentAndIssueTicketsAtomic(CONFIRM);
    expect(again).toMatchObject({ alreadyPaid: true, order: { status: 'refunded' } });
    expect(again.tickets).toHaveLength(2);
    expect(data.tickets?.size).toBe(2);
  });
});
