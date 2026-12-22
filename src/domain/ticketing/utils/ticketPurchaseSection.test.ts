import { describe, expect, it } from 'vitest';
import type { TicketOrder } from '../types/ticketing';
import { ticketPurchaseSection } from './ticketPurchaseSection';

const NOW = new Date('2026-12-22T12:00:00.000Z');
const order = (patch: Partial<TicketOrder>) => ({ id: 'o1', ...patch }) as TicketOrder;

describe('ticketPurchaseSection', () => {
  // O servidor grava `chargeback`; o app esperava `disputed` e a compra caía em "canceladas".
  it('compra contestada no cartão continua entre as pagas', () => {
    expect(ticketPurchaseSection(order({ status: 'chargeback' }), NOW)).toBe('done');
  });

  it('pagamento pendente só fica em aberto dentro da reserva', () => {
    const pending = { status: 'pending_payment' as const };
    expect(
      ticketPurchaseSection(order({ ...pending, expiresAt: '2026-12-22T12:10:00.000Z' }), NOW)
    ).toBe('pending');
    expect(
      ticketPurchaseSection(order({ ...pending, expiresAt: '2026-12-22T11:50:00.000Z' }), NOW)
    ).toBe('canceled');
  });
});
