import { adminDb } from '../../../infrastructure/firebase/adminClient';
import { drawPublicCode } from '../../../infrastructure/firebase/publicCodes';
import {
  InventoryReservationPersistenceMapper,
  TicketOrderItemPersistenceMapper,
  TicketOrderPersistenceMapper,
  TicketPersistenceMapper,
  TicketTypePersistenceMapper,
} from '../dtos/ticketingPersistenceMappers';
import { TicketingDomainError } from '../errors/ticketingDomainError';
import type {
  ReserveOrderTransactionInput,
  ReserveOrderTransactionResult,
} from '../ports/ticketingPort';
import type {
  InventoryReservation,
  Ticket,
  TicketOrderItem,
  TicketOrderStatus,
  TicketType,
} from '../types/ticketingTypes';
import { buildTicketOrderId } from '../utils/buildTicketOrderId';
import { listOrderItemsByOrderId, listTicketsByOrderId } from './firestoreTicketingQueries';

/** Criação do pedido com reserva de estoque, em transação. Coleções só de backend; o cliente lê pela API (§6.2). */
export class FirestoreOrderReservationStore {
  async reserveInventoryAndCreateOrderAtomic(
    input: ReserveOrderTransactionInput
  ): Promise<ReserveOrderTransactionResult> {
    const orderRef = adminDb
      .collection('ticketOrders')
      .doc(buildTicketOrderId(input.buyerId, input.idempotencyKey));

    const created = await adminDb.runTransaction(async (tx) => {
      // Lido dentro da transação: dois toques ao mesmo tempo disputam o mesmo documento, e o segundo
      // encontra o pedido do primeiro em vez de reservar outra vez.
      if ((await tx.get(orderRef)).exists) return null;

      const allTypeSnap = await tx.get(
        adminDb.collection('ticketTypes').where('occurrenceId', '==', input.occurrenceId)
      );

      const typeMap = new Map<string, TicketType>();
      let globalCommitted = 0;

      for (const doc of allTypeSnap.docs) {
        const domainType = TicketTypePersistenceMapper.toDomain(
          doc.id,
          (doc.data() || {}) as Record<string, unknown>
        );
        typeMap.set(doc.id, domainType);
        globalCommitted += domainType.soldCount + domainType.reservedCount;
      }

      const requestedTotalQty = input.items.reduce((acc, item) => acc + item.quantity, 0);
      if (globalCommitted + requestedTotalQty > input.occurrenceCapacity) {
        throw new TicketingDomainError(
          'NOT_ENOUGH_TICKETS',
          'Não há ingressos suficientes nesta data.'
        );
      }

      for (const item of input.items) {
        const ticketType = typeMap.get(item.ticketTypeId);
        if (!ticketType) {
          throw new TicketingDomainError('LOT_NOT_FOUND', 'Lote de ingresso não encontrado.');
        }
        const remaining = ticketType.quantity - (ticketType.soldCount + ticketType.reservedCount);
        if (remaining < item.quantity) {
          throw new TicketingDomainError(
            'NOT_ENOUGH_TICKETS',
            'Os últimos ingressos acabaram de esgotar.'
          );
        }
      }

      const number = await drawPublicCode(tx);
      const nowIso = new Date().toISOString();
      const orderStatus: TicketOrderStatus = input.issueImmediately ? 'paid' : 'pending_payment';

      number.claim('ticket_order', orderRef.id, nowIso);
      const orderDoc: Record<string, unknown> = {
        code: number.code,
        ticketCount: requestedTotalQty,
        buyerId: input.buyerId,
        eventListingId: input.eventListingId,
        occurrenceId: input.occurrenceId,
        status: orderStatus,
        currency: 'BRL',
        subtotalMinor: input.subtotalMinor,
        discountMinor: input.discountMinor,
        platformFeeMinor: input.platformFeeMinor,
        paymentFeeMinor: input.paymentFeeMinor,
        serviceFeeMinor: input.serviceFeeMinor,
        totalMinor: input.totalMinor,
        ...(input.promoCodeId ? { promoCodeId: input.promoCodeId } : {}),
        ...(input.promoRedemptionId ? { promoRedemptionId: input.promoRedemptionId } : {}),
        ...(input.promoterId ? { promoterId: input.promoterId } : {}),
        buyerSnapshot: input.buyerSnapshot,
        eventSnapshot: input.eventSnapshot,
        salesPolicySnapshot: input.salesPolicySnapshot,
        termsAcceptance: input.termsAcceptance,
        locale: input.locale,
        idempotencyKey: input.idempotencyKey,
        expiresAt: input.expiresAt,
        createdAt: nowIso,
        updatedAt: nowIso,
        ...(input.issueImmediately ? { paidAt: nowIso } : {}),
      };
      tx.set(orderRef, orderDoc);

      const createdItems: TicketOrderItem[] = [];
      const createdReservations: InventoryReservation[] = [];
      const issuedTickets: Array<{ ticket: Ticket; rawQrToken?: string }> = [];

      for (const item of input.items) {
        const currentType = typeMap.get(item.ticketTypeId)!;
        const typeRef = adminDb.collection('ticketTypes').doc(item.ticketTypeId);

        if (input.issueImmediately) {
          tx.update(typeRef, {
            soldCount: currentType.soldCount + item.quantity,
            updatedAt: nowIso,
          });
        } else {
          tx.update(typeRef, {
            reservedCount: currentType.reservedCount + item.quantity,
            updatedAt: nowIso,
          });

          const resRef = adminDb.collection('inventoryReservations').doc();
          const resPayload: Record<string, unknown> = {
            occurrenceId: input.occurrenceId,
            ticketTypeId: item.ticketTypeId,
            orderId: orderRef.id,
            quantity: item.quantity,
            status: 'active',
            expiresAt: input.expiresAt,
            createdAt: nowIso,
          };
          tx.set(resRef, resPayload);
          createdReservations.push(
            InventoryReservationPersistenceMapper.toDomain(resRef.id, resPayload)
          );
        }

        const itemRef = adminDb.collection('ticketOrderItems').doc();
        const itemPayload: Record<string, unknown> = {
          orderId: orderRef.id,
          ticketTypeId: item.ticketTypeId,
          quantity: item.quantity,
          unitPriceMinor: item.unitPriceMinor,
          discountMinor: item.discountMinor,
          allocatedPlatformFeeMinor: item.allocatedPlatformFeeMinor,
          allocatedPaymentFeeMinor: item.allocatedPaymentFeeMinor,
          allocatedServiceFeeMinor: item.allocatedServiceFeeMinor,
          totalMinor: item.totalMinor,
          ticketTypeSnapshot: item.ticketTypeSnapshot,
          holders: item.holders.map((h) => ({
            name: h.name,
            qrTokenHash: h.qrTokenHash,
          })),
        };
        tx.set(itemRef, itemPayload);
        createdItems.push(TicketOrderItemPersistenceMapper.toDomain(itemRef.id, itemPayload));

        if (input.issueImmediately) {
          const perTicketEffectiveMinor =
            item.quantity > 0 ? Math.floor(item.totalMinor / item.quantity) : 0;
          for (const holder of item.holders) {
            const ticketRef = adminDb.collection('tickets').doc();
            const ticketPayload: Record<string, unknown> = {
              orderId: orderRef.id,
              eventListingId: input.eventListingId,
              occurrenceId: input.occurrenceId,
              ticketTypeId: item.ticketTypeId,
              purchaseCode: number.code,
              position: issuedTickets.length + 1,
              purchaseSize: requestedTotalQty,
              ownerUserId: input.buyerId,
              holderName: holder.name,
              qrTokenHash: holder.qrTokenHash,
              qrVersion: 1,
              status: 'issued',
              issuedAt: nowIso,
              updatedAt: nowIso,
              ticketTypeSnapshot: {
                name: item.ticketTypeSnapshot.name,
                kind: item.ticketTypeSnapshot.kind,
                unitPriceMinor: item.unitPriceMinor,
                effectivePaidMinor: perTicketEffectiveMinor,
              },
              eventSnapshot: input.eventSnapshot,
            };
            tx.set(ticketRef, ticketPayload);
            issuedTickets.push({
              ticket: TicketPersistenceMapper.toDomain(ticketRef.id, ticketPayload),
              rawQrToken: holder.rawQrToken,
            });
          }
        }
      }

      return {
        order: TicketOrderPersistenceMapper.toDomain(orderRef.id, orderDoc),
        items: createdItems,
        reservations: createdReservations,
        issuedTickets,
        isIdempotentReplay: false,
      };
    });
    return created ?? this.replay(orderRef.id);
  }

  private async replay(orderId: string): Promise<ReserveOrderTransactionResult> {
    const [snap, items, tickets] = await Promise.all([
      adminDb.collection('ticketOrders').doc(orderId).get(),
      listOrderItemsByOrderId(orderId),
      listTicketsByOrderId(orderId),
    ]);
    return {
      order: TicketOrderPersistenceMapper.toDomain(
        snap.id,
        (snap.data() || {}) as Record<string, unknown>
      ),
      items,
      reservations: [],
      issuedTickets: tickets.map((ticket) => ({ ticket })),
      isIdempotentReplay: true,
    };
  }
}
