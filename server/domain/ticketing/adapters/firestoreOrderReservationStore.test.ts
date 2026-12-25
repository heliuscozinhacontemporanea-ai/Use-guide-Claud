import { beforeEach, describe, expect, it, vi } from 'vitest';

const { mockCollection, mockRunTransaction } = vi.hoisted(() => ({
  mockCollection: vi.fn(),
  mockRunTransaction: vi.fn(),
}));

vi.mock('../../../infrastructure/firebase/adminClient', () => ({
  adminDb: { collection: mockCollection, runTransaction: mockRunTransaction },
}));

import type { ReserveOrderTransactionInput } from '../ports/ticketingPort';
import { buildTicketOrderId } from '../utils/buildTicketOrderId';
import { FirestoreOrderReservationStore } from './firestoreOrderReservationStore';

describe('FirestoreOrderReservationStore', () => {
  beforeEach(() => vi.clearAllMocks());

  it('o segundo toque encontra o pedido do primeiro dentro da transação e não reserva outra vez', async () => {
    const id = buildTicketOrderId('comprador', 'tentativa');
    const stored = { exists: true, id, data: () => ({ status: 'pending_payment' }) };
    mockCollection.mockImplementation(() => ({
      doc: (docId: string) => ({ id: docId, get: async () => stored }),
      where: () => ({ get: async () => ({ docs: [] }) }),
    }));
    const writes = { set: vi.fn(), update: vi.fn() };
    mockRunTransaction.mockImplementation((run: (tx: unknown) => unknown) =>
      run({ get: async () => stored, ...writes })
    );

    const result = await new FirestoreOrderReservationStore().reserveInventoryAndCreateOrderAtomic({
      buyerId: 'comprador',
      idempotencyKey: 'tentativa',
    } as ReserveOrderTransactionInput);

    expect(result).toMatchObject({ order: { id }, isIdempotentReplay: true });
    expect(writes.set).not.toHaveBeenCalled();
    expect(writes.update).not.toHaveBeenCalled();
  });

  it('o ID do pedido muda com a pessoa e com a tentativa', () => {
    const ids = [
      buildTicketOrderId('a', '1'),
      buildTicketOrderId('a', '2'),
      buildTicketOrderId('b', '1'),
    ];
    expect(new Set(ids).size).toBe(3);
  });
});
