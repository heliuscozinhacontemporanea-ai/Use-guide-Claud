import { adminDb } from '../../../infrastructure/firebase/adminClient';
import {
  TicketOrderPersistenceMapper,
  TicketPersistenceMapper,
} from '../dtos/ticketingPersistenceMappers';
import { OrderNotFoundError } from '../errors/ticketingDomainError';
import type { TicketOrder, TicketStatus } from '../types/ticketingTypes';

/** Contestação no banco: o pedido e os ingressos mudam juntos, para a portaria nunca ver só um deles. */
export class FirestoreOrderDisputeStore {
  async markOrderDisputed(orderId: string): Promise<TicketOrder> {
    return this.change(orderId, 'issued', 'disputed', (order) =>
      order.status === 'paid' || order.status === 'partially_refunded'
        ? { ...order, status: 'chargeback', disputedFrom: order.status }
        : null
    );
  }

  async restoreDisputedOrder(orderId: string): Promise<TicketOrder> {
    return this.change(orderId, 'disputed', 'issued', (order) =>
      order.status === 'chargeback'
        ? { ...order, status: order.disputedFrom ?? 'paid', disputedFrom: undefined }
        : null
    );
  }

  async endDisputedOrder(orderId: string): Promise<TicketOrder> {
    return this.change(orderId, 'disputed', 'refunded', (order) =>
      order.status === 'chargeback'
        ? { ...order, status: 'refunded', disputedFrom: undefined }
        : null
    );
  }

  private async change(
    orderId: string,
    from: TicketStatus,
    to: TicketStatus,
    next: (order: TicketOrder) => TicketOrder | null
  ): Promise<TicketOrder> {
    const orderRef = adminDb.collection('ticketOrders').doc(orderId);
    return adminDb.runTransaction(async (tx) => {
      const [orderSnap, ticketsSnap] = await Promise.all([
        tx.get(orderRef),
        tx.get(adminDb.collection('tickets').where('orderId', '==', orderId)),
      ]);
      if (!orderSnap.exists) throw new OrderNotFoundError();
      const order = TicketOrderPersistenceMapper.toDomain(
        orderSnap.id,
        (orderSnap.data() || {}) as Record<string, unknown>
      );
      const changed = next(order);
      if (!changed) return order;
      const updatedAt = new Date().toISOString();
      tx.update(orderRef, {
        status: changed.status,
        disputedFrom: changed.disputedFrom ?? null,
        updatedAt,
      });
      for (const doc of ticketsSnap.docs) {
        const ticket = TicketPersistenceMapper.toDomain(doc.id, doc.data());
        // `updatedAt` leva a mudança para a lista sem internet da portaria (D21).
        if (ticket.status === from) tx.update(doc.ref, { status: to, updatedAt });
      }
      return { ...changed, updatedAt };
    });
  }
}
