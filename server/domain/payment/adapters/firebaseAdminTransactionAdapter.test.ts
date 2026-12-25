import { beforeEach, describe, expect, it, vi } from 'vitest';

const { mockCollection, mockRunTransaction } = vi.hoisted(() => ({
  mockCollection: vi.fn(),
  mockRunTransaction: vi.fn(),
}));

vi.mock('../../../infrastructure/firebase/adminClient', () => ({
  adminDb: { collection: mockCollection, runTransaction: mockRunTransaction },
}));

import { FirebaseAdminTransactionAdapter } from './firebaseAdminTransactionAdapter';

describe('situação gravada do pagamento', () => {
  const update = vi.fn();
  const stored = (status: string | null) =>
    mockRunTransaction.mockImplementation((run: (tx: unknown) => unknown) =>
      run({
        update,
        get: async () => ({
          exists: status !== null,
          data: () => (status ? { status } : undefined),
        }),
      })
    );

  beforeEach(() => {
    vi.clearAllMocks();
    mockCollection.mockImplementation((name: string) => ({ doc: () => name }));
  });

  it('a regra lê a situação na mesma transação: contestado não volta a pago', async () => {
    stored('disputed');
    const canReplace = vi.fn().mockReturnValue(false);
    await expect(
      new FirebaseAdminTransactionAdapter().updateTransactionStatus('pi_1', 'succeeded', canReplace)
    ).resolves.toBe(true);
    expect(canReplace).toHaveBeenCalledWith('disputed');
    expect(update).not.toHaveBeenCalled();
  });

  it('grava nas duas coleções; pagamento desconhecido devolve falso', async () => {
    stored('pending');
    const adapter = new FirebaseAdminTransactionAdapter();
    await adapter.updateTransactionStatus('pi_1', 'succeeded', () => true);
    expect(update.mock.calls.map(([ref]) => ref).sort()).toEqual([
      'paymentTransactions',
      'transactions',
    ]);
    stored(null);
    await expect(adapter.updateTransactionStatus('pi_2', 'succeeded', () => true)).resolves.toBe(
      false
    );
  });
});
