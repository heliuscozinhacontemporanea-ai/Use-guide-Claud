import { adminDb } from '../../../infrastructure/firebase/adminClient';
import {
  TicketOrderItemPersistenceMapper,
  TicketPersistenceMapper,
} from '../dtos/ticketingPersistenceMappers';
import type { Ticket, TicketOrderItem } from '../types/ticketingTypes';

/** Consultas usadas por mais de um store do ticketing. */
export async function listOrderItemsByOrderId(orderId: string): Promise<TicketOrderItem[]> {
  const snap = await adminDb.collection('ticketOrderItems').where('orderId', '==', orderId).get();
  return snap.docs.map((doc) =>
    TicketOrderItemPersistenceMapper.toDomain(doc.id, (doc.data() || {}) as Record<string, unknown>)
  );
}

export async function listTicketsByOrderId(orderId: string): Promise<Ticket[]> {
  const snap = await adminDb.collection('tickets').where('orderId', '==', orderId).get();
  return snap.docs.map((doc) =>
    TicketPersistenceMapper.toDomain(doc.id, (doc.data() || {}) as Record<string, unknown>)
  );
}
