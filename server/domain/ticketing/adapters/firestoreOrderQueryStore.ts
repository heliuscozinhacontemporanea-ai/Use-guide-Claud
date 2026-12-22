import { adminDb } from '../../../infrastructure/firebase/adminClient';
import {
  TicketOrderItemPersistenceMapper,
  TicketOrderPersistenceMapper,
} from '../dtos/ticketingPersistenceMappers';
import { OrderNotFoundError } from '../errors/ticketingDomainError';
import {
  canTransitionOrderStatus,
  OPEN_ORDER_STATUSES,
  type TicketOrder,
  type TicketOrderItem,
  type TicketOrderStatus,
} from '../types/ticketingTypes';

/** Leitura e status dos pedidos. Coleções só de backend; o cliente lê pela API (§6.2). */
export class FirestoreOrderQueryStore {
  async getOrderById(orderId: string): Promise<TicketOrder | null> {
    const snap = await adminDb.collection('ticketOrders').doc(orderId).get();
    if (!snap.exists) return null;
    return TicketOrderPersistenceMapper.toDomain(
      snap.id,
      (snap.data() || {}) as Record<string, unknown>
    );
  }

  async getOrderByIdempotencyKey(
    buyerId: string,
    idempotencyKey: string
  ): Promise<TicketOrder | null> {
    const snap = await adminDb
      .collection('ticketOrders')
      .where('buyerId', '==', buyerId)
      .where('idempotencyKey', '==', idempotencyKey)
      .limit(1)
      .get();
    const doc = snap.docs[0];
    if (!doc) return null;
    return TicketOrderPersistenceMapper.toDomain(
      doc.id,
      (doc.data() || {}) as Record<string, unknown>
    );
  }

  async listOrderItemsByOrderId(orderId: string): Promise<TicketOrderItem[]> {
    const snap = await adminDb.collection('ticketOrderItems').where('orderId', '==', orderId).get();
    return snap.docs.map((doc) =>
      TicketOrderItemPersistenceMapper.toDomain(
        doc.id,
        (doc.data() || {}) as Record<string, unknown>
      )
    );
  }

  async listOrdersByBuyerId(buyerId: string): Promise<TicketOrder[]> {
    const snap = await adminDb.collection('ticketOrders').where('buyerId', '==', buyerId).get();
    return snap.docs
      .map((doc) =>
        TicketOrderPersistenceMapper.toDomain(doc.id, (doc.data() || {}) as Record<string, unknown>)
      )
      .sort((a, b) => new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime());
  }

  async listOrdersByOccurrenceId(occurrenceId: string): Promise<TicketOrder[]> {
    const snap = await adminDb
      .collection('ticketOrders')
      .where('occurrenceId', '==', occurrenceId)
      .get();
    return snap.docs
      .map((doc) =>
        TicketOrderPersistenceMapper.toDomain(doc.id, (doc.data() || {}) as Record<string, unknown>)
      )
      .sort((a, b) => new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime());
  }

  async listOrdersByEventListingId(eventListingId: string): Promise<TicketOrder[]> {
    const snap = await adminDb
      .collection('ticketOrders')
      .where('eventListingId', '==', eventListingId)
      .get();
    return snap.docs
      .map((doc) =>
        TicketOrderPersistenceMapper.toDomain(doc.id, (doc.data() || {}) as Record<string, unknown>)
      )
      .sort((a, b) => new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime());
  }

  async listExpiredPendingOrders(nowIso: string): Promise<TicketOrder[]> {
    const snap = await adminDb
      .collection('ticketOrders')
      .where('status', 'in', [...OPEN_ORDER_STATUSES])
      .get();
    const nowMs = new Date(nowIso).getTime();
    return snap.docs
      .map((doc) =>
        TicketOrderPersistenceMapper.toDomain(doc.id, (doc.data() || {}) as Record<string, unknown>)
      )
      .filter((o) => o.expiresAt && new Date(o.expiresAt).getTime() <= nowMs);
  }

  async setOrderPaymentIntent(orderId: string, paymentIntentId: string): Promise<void> {
    await adminDb
      .collection('ticketOrders')
      .doc(orderId)
      .update({ paymentIntentId, updatedAt: new Date().toISOString() });
  }

  async transitionOrderStatus(orderId: string, status: TicketOrderStatus): Promise<TicketOrder> {
    const ref = adminDb.collection('ticketOrders').doc(orderId);
    return adminDb.runTransaction(async (tx) => {
      const snap = await tx.get(ref);
      if (!snap.exists) throw new OrderNotFoundError();
      const order = TicketOrderPersistenceMapper.toDomain(
        snap.id,
        (snap.data() || {}) as Record<string, unknown>
      );
      if (order.status === status || !canTransitionOrderStatus(order.status, status)) return order;
      const updatedAt = new Date().toISOString();
      tx.update(ref, { status, updatedAt });
      return { ...order, status, updatedAt };
    });
  }
}
