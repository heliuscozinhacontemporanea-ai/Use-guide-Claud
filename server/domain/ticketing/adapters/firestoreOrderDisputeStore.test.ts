import { beforeEach, describe, expect, it, vi } from 'vitest';

type Row = Record<string, unknown>;
const { rows, adminDb } = vi.hoisted(() => {
  const rows = new Map<string, Record<string, unknown>>();
  const snap = (path: string) => ({
    id: path.split('/')[1] ?? '',
    exists: rows.has(path),
    ref: { path },
    data: () => rows.get(path),
  });
  const adminDb = {
    collection: (name: string) => ({
      doc: (id: string) => ({ path: `${name}/${id}` }),
      where: (field: string, _op: string, value: unknown) => ({ name, field, value }),
    }),
    runTransaction: async (run: (tx: unknown) => unknown) =>
      run({
        get: async (target: { path?: string; name?: string; field?: string; value?: unknown }) =>
          target.path
            ? snap(target.path)
            : {
                docs: [...rows]
                  .filter(
                    ([path, row]) =>
                      path.startsWith(`${target.name}/`) && row[target.field ?? ''] === target.value
                  )
                  .map(([path]) => snap(path)),
              },
        update: (ref: { path: string }, patch: Record<string, unknown>) =>
          rows.set(ref.path, { ...rows.get(ref.path), ...patch }),
      }),
  };
  return { rows, adminDb };
});
vi.mock('../../../infrastructure/firebase/adminClient', () => ({ adminDb }));

import { FirestoreOrderDisputeStore } from './firestoreOrderDisputeStore';

const store = new FirestoreOrderDisputeStore();
const status = (path: string) => (rows.get(path) as Row).status;

describe('contestação no pedido de ingressos (AGENTS.md §8.7, B136)', () => {
  beforeEach(() => {
    rows.clear();
    rows.set('ticketOrders/ord-1', { status: 'paid' });
    rows.set('tickets/novo', { orderId: 'ord-1', status: 'issued', updatedAt: 'antes' });
    rows.set('tickets/usado', { orderId: 'ord-1', status: 'checked_in' });
    rows.set('tickets/devolvido', { orderId: 'ord-1', status: 'refunded' });
    rows.set('tickets/de-outro', { orderId: 'ord-2', status: 'issued' });
  });

  it('trava o pedido e só os ingressos dele que ainda não foram usados', async () => {
    expect(await store.markOrderDisputed('ord-1')).toMatchObject({ status: 'chargeback' });
    expect(status('ticketOrders/ord-1')).toBe('chargeback');
    expect(status('tickets/novo')).toBe('disputed');
    // A lista sem internet da portaria só baixa o que mudou depois da última vez.
    expect(rows.get('tickets/novo')?.updatedAt).not.toBe('antes');
    expect(status('tickets/usado')).toBe('checked_in');
    expect(status('tickets/devolvido')).toBe('refunded');
    expect(status('tickets/de-outro')).toBe('issued');
  });

  it.each(['paid', 'partially_refunded'])(
    'ganha: volta a %s e o ingresso vale de novo',
    async (before) => {
      rows.set('ticketOrders/ord-1', { status: before });
      await store.markOrderDisputed('ord-1');
      // O aviso repetido não apaga a situação de antes.
      await store.markOrderDisputed('ord-1');
      expect(await store.restoreDisputedOrder('ord-1')).toMatchObject({ status: before });
      expect(status('ticketOrders/ord-1')).toBe(before);
      expect(rows.get('ticketOrders/ord-1')?.disputedFrom).toBeNull();
      expect(status('tickets/novo')).toBe('issued');
      expect(status('tickets/devolvido')).toBe('refunded');
    }
  );

  it('perdida: o pedido e os ingressos não usados terminam como reembolsados', async () => {
    await store.markOrderDisputed('ord-1');
    expect(await store.endDisputedOrder('ord-1')).toMatchObject({ status: 'refunded' });
    expect(status('ticketOrders/ord-1')).toBe('refunded');
    expect(status('tickets/novo')).toBe('refunded');
    expect(status('tickets/usado')).toBe('checked_in');
    // Repetida, ou sem contestação, não encerra uma compra que vale.
    rows.set('ticketOrders/ord-1', { status: 'paid' });
    expect(await store.endDisputedOrder('ord-1')).toMatchObject({ status: 'paid' });
  });

  it.each(['pending_payment', 'refunded', 'canceled'])('pedido %s não muda', async (current) => {
    rows.set('ticketOrders/ord-1', { status: current });
    await store.markOrderDisputed('ord-1');
    await store.restoreDisputedOrder('ord-1');
    expect(status('ticketOrders/ord-1')).toBe(current);
    expect(status('tickets/novo')).toBe('issued');
  });
});
