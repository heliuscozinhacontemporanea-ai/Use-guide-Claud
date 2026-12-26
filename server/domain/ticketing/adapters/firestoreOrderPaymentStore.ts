import type { DocumentReference, Transaction } from 'firebase-admin/firestore';
import { adminDb } from '../../../infrastructure/firebase/adminClient';
import {
  InventoryReservationPersistenceMapper,
  TicketOrderPersistenceMapper,
  TicketPersistenceMapper,
  TicketTypePersistenceMapper,
} from '../dtos/ticketingPersistenceMappers';
import { OrderNotFoundError, TicketingDomainError } from '../errors/ticketingDomainError';
import type { ConfirmOrderPaymentInput } from '../ports/ticketingPort';
import {
  isOpenOrderStatus,
  type Ticket,
  type TicketOrder,
  type TicketType,
} from '../types/ticketingTypes';

interface StockEntry {
  ref: DocumentReference;
  type: TicketType;
  quantity: number;
}

const doc = (snap: { data(): unknown }) => (snap.data() ?? {}) as Record<string, unknown>;

function latePaymentRejected(): TicketingDomainError {
  return new TicketingDomainError(
    'LATE_PAYMENT_REJECTED',
    'Pagamento recebido para um pedido que não pode mais ser confirmado.'
  );
}

/** Confirmação do pagamento (emite os ingressos) e expiração do pedido (libera o estoque), em transação. Coleções só de backend; o cliente lê pela API (§6.2). */
export class FirestoreOrderPaymentStore {
  async confirmOrderPaymentAndIssueTicketsAtomic(params: ConfirmOrderPaymentInput): Promise<{
    order: TicketOrder;
    tickets: Ticket[];
    alreadyPaid: boolean;
  }> {
    return adminDb.runTransaction(async (tx) => {
      const orderRef = adminDb.collection('ticketOrders').doc(params.orderId);
      const order = await this.readOrder(tx, orderRef);
      if (!order) throw new OrderNotFoundError();

      // `paidAt` fica no pedido depois de reembolso, cancelamento e contestação: nada disso vende de novo.
      if (order.paidAt) {
        const existing = await tx.get(
          adminDb.collection('tickets').where('orderId', '==', params.orderId)
        );
        return {
          order,
          tickets: existing.docs.map((snap) =>
            TicketPersistenceMapper.toDomain(snap.id, doc(snap))
          ),
          alreadyPaid: true,
        };
      }

      const nowIso = new Date().toISOString();
      if (isOpenOrderStatus(order.status)) {
        const { stock, reservations } = await this.readReservedStock(tx, order.id);
        for (const { ref, type, quantity } of stock) {
          tx.update(ref, {
            reservedCount: Math.max(0, type.reservedCount - quantity),
            soldCount: type.soldCount + quantity,
            updatedAt: nowIso,
          });
        }
        for (const ref of reservations) tx.update(ref, { status: 'consumed', releasedAt: nowIso });
      } else if (order.status === 'expired') {
        // Os ingressos já voltaram para a venda: só vale se ainda houver lugar (D52).
        const stock = await this.readStockForLatePayment(tx, order.occurrenceId, params);
        for (const { ref, type, quantity } of stock) {
          tx.update(ref, { soldCount: type.soldCount + quantity, updatedAt: nowIso });
        }
      } else {
        throw latePaymentRejected();
      }

      const paid = {
        status: 'paid' as const,
        paidAt: nowIso,
        updatedAt: nowIso,
        ...(params.paymentId ? { paymentId: params.paymentId } : {}),
        ...(params.paymentIntentId ? { paymentIntentId: params.paymentIntentId } : {}),
        ...(params.paymentMethod ? { paymentMethod: params.paymentMethod } : {}),
        ...(params.amountMinor !== undefined
          ? {
              paymentFeeMinor: Math.max(0, params.amountMinor - order.totalMinor),
              totalMinor: params.amountMinor,
            }
          : {}),
      };
      tx.update(orderRef, paid);

      const tickets = params.ticketsToIssue.map((input, index) => {
        const ticketRef = adminDb.collection('tickets').doc();
        const ticketDoc: Record<string, unknown> = {
          orderId: order.id,
          eventListingId: order.eventListingId,
          occurrenceId: order.occurrenceId,
          ticketTypeId: input.ticketTypeId,
          purchaseCode: order.code,
          position: index + 1,
          purchaseSize: params.ticketsToIssue.length,
          ownerUserId: order.buyerId,
          holderName: input.holderName,
          qrTokenHash: input.qrTokenHash,
          qrVersion: 1,
          status: 'issued',
          issuedAt: nowIso,
          updatedAt: nowIso,
          ticketTypeSnapshot: input.ticketTypeSnapshot,
          ...(order.eventSnapshot ? { eventSnapshot: order.eventSnapshot } : {}),
        };
        tx.set(ticketRef, ticketDoc);
        return TicketPersistenceMapper.toDomain(ticketRef.id, ticketDoc);
      });

      return { order: { ...order, ...paid }, tickets, alreadyPaid: false };
    });
  }

  async expireOrderAndReleaseInventoryAtomic(orderId: string): Promise<{
    order: TicketOrder | null;
    releasedQuantity: number;
    alreadyReleased: boolean;
  }> {
    return adminDb.runTransaction(async (tx) => {
      const orderRef = adminDb.collection('ticketOrders').doc(orderId);
      const order = await this.readOrder(tx, orderRef);
      if (!order || !isOpenOrderStatus(order.status)) {
        return { order, releasedQuantity: 0, alreadyReleased: true };
      }

      const { stock, reservations } = await this.readReservedStock(tx, orderId);
      const nowIso = new Date().toISOString();
      for (const { ref, type, quantity } of stock) {
        tx.update(ref, {
          reservedCount: Math.max(0, type.reservedCount - quantity),
          updatedAt: nowIso,
        });
      }
      for (const ref of reservations) tx.update(ref, { status: 'released', releasedAt: nowIso });
      tx.update(orderRef, { status: 'expired', expiredAt: nowIso, updatedAt: nowIso });

      return {
        order: { ...order, status: 'expired', expiredAt: nowIso },
        releasedQuantity: stock.reduce((sum, entry) => sum + entry.quantity, 0),
        alreadyReleased: false,
      };
    });
  }

  private async readOrder(tx: Transaction, ref: DocumentReference): Promise<TicketOrder | null> {
    const snap = await tx.get(ref);
    return snap.exists ? TicketOrderPersistenceMapper.toDomain(snap.id, doc(snap)) : null;
  }

  /**
   * Lugares guardados pelo pedido, somados por lote. O Firestore exige todas as leituras antes da
   * primeira escrita, por isso os lotes são lidos juntos.
   */
  private async readReservedStock(
    tx: Transaction,
    orderId: string
  ): Promise<{ stock: StockEntry[]; reservations: DocumentReference[] }> {
    const reservations = await tx.get(
      adminDb
        .collection('inventoryReservations')
        .where('orderId', '==', orderId)
        .where('status', '==', 'active')
    );
    const quantities = new Map<string, number>();
    for (const snap of reservations.docs) {
      const { ticketTypeId, quantity } = InventoryReservationPersistenceMapper.toDomain(
        snap.id,
        doc(snap)
      );
      quantities.set(ticketTypeId, (quantities.get(ticketTypeId) ?? 0) + quantity);
    }
    const snaps = await Promise.all(
      [...quantities.keys()].map((id) => tx.get(adminDb.collection('ticketTypes').doc(id)))
    );
    return {
      stock: snaps
        .filter((snap) => snap.exists)
        .map((snap) => ({
          ref: snap.ref,
          type: TicketTypePersistenceMapper.toDomain(snap.id, doc(snap)),
          quantity: quantities.get(snap.id) ?? 0,
        })),
      reservations: reservations.docs.map((snap) => snap.ref),
    };
  }

  private async readStockForLatePayment(
    tx: Transaction,
    occurrenceId: string,
    params: ConfirmOrderPaymentInput
  ): Promise<StockEntry[]> {
    if (params.occurrenceCapacity === null) throw latePaymentRejected();
    const quantities = new Map<string, number>();
    for (const { ticketTypeId } of params.ticketsToIssue) {
      quantities.set(ticketTypeId, (quantities.get(ticketTypeId) ?? 0) + 1);
    }
    const snaps = await tx.get(
      adminDb.collection('ticketTypes').where('occurrenceId', '==', occurrenceId)
    );
    const types = snaps.docs.map((snap) => ({
      ref: snap.ref,
      type: TicketTypePersistenceMapper.toDomain(snap.id, doc(snap)),
      quantity: quantities.get(snap.id) ?? 0,
    }));
    const committed = types.reduce(
      (sum, { type }) => sum + type.soldCount + type.reservedCount,
      params.ticketsToIssue.length
    );
    const wanted = types.filter((entry) => entry.quantity > 0);
    const fits =
      wanted.length === quantities.size &&
      committed <= params.occurrenceCapacity &&
      wanted.every(
        ({ type, quantity }) => type.soldCount + type.reservedCount + quantity <= type.quantity
      );
    if (!fits) throw latePaymentRejected();
    return wanted;
  }
}
