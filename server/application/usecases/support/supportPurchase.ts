import { type Booking, getBookingUseCase } from '../../../domain/bookings';
import type { CaseSubject } from '../../../domain/casework';
import { CaseworkError } from '../../../domain/casework';
import { getEventListingByIdUseCase } from '../../../domain/events';
import {
  getTicketOrderUseCase,
  OrderNotFoundError,
  type Ticket,
  type TicketOrder,
} from '../../../domain/ticketing';

/** Leitura interna do atendimento; a posse ou a permissão é conferida por quem chama. */
const SUPPORT_READER = { uid: 'system:support', admin: true };

export interface SupportPurchaseRef {
  type: CaseSubject['type'];
  id: string;
}

interface PurchaseBase {
  subject: CaseSubject;
  buyerUid: string;
  sellerUid: string | null;
  totalMinor: number;
}

export type SupportPurchase =
  | (PurchaseBase & {
      type: 'ticket_order';
      order: TicketOrder;
      /** Os que valem hoje: o documento de um ingresso transferido fica só como histórico. */
      tickets: Ticket[];
    })
  | (PurchaseBase & { type: 'booking'; booking: Booking });

export function purchaseNotFound(): CaseworkError {
  return new CaseworkError('SUBJECT_NOT_FOUND', 'Compra não encontrada.');
}

export async function loadSupportPurchase(ref: SupportPurchaseRef): Promise<SupportPurchase> {
  const purchase =
    ref.type === 'ticket_order' ? await ticketPurchase(ref.id) : await bookingPurchase(ref.id);
  if (!purchase) throw purchaseNotFound();
  return purchase;
}

async function ticketPurchase(id: string): Promise<SupportPurchase | null> {
  const found = await getTicketOrderUseCase(SUPPORT_READER, id).catch((error: unknown) => {
    if (error instanceof OrderNotFoundError) return null;
    throw error;
  });
  if (!found) return null;
  const { order, tickets } = found;
  const listing = await getEventListingByIdUseCase(order.eventListingId);
  return {
    type: 'ticket_order',
    order,
    tickets: tickets
      .filter((ticket) => ticket.status !== 'transferred')
      .sort((a, b) => a.position - b.position),
    buyerUid: order.buyerId,
    sellerUid: listing?.ownerId ?? null,
    totalMinor: order.totalMinor,
    subject: {
      type: 'ticket_order',
      id: order.id,
      code: order.code,
      title: order.eventSnapshot?.title ?? listing?.title ?? '',
      startsAt: order.eventSnapshot?.startsAt ?? null,
      timeZone: order.eventSnapshot?.timeZone ?? null,
      city: order.eventSnapshot?.city ?? null,
    },
  };
}

async function bookingPurchase(id: string): Promise<SupportPurchase | null> {
  const booking = await getBookingUseCase(id);
  if (!booking) return null;
  const { offerSnapshot } = booking;
  return {
    type: 'booking',
    booking,
    buyerUid: booking.buyerId,
    sellerUid: booking.sellerPartnerId,
    totalMinor: booking.totalMinor,
    subject: {
      type: 'booking',
      id: booking.id,
      code: booking.code,
      title: offerSnapshot.title,
      startsAt: offerSnapshot.startsAt,
      timeZone: offerSnapshot.timeZone ?? null,
      city: offerSnapshot.city ?? null,
    },
  };
}

export type SupportRequesterRole = 'buyer' | 'seller';

/**
 * Compra de quem está pedindo ajuda: quem comprou ou quem vendeu. A de outra pessoa responde como se
 * não existisse (AGENTS.md §7.10, §9.6).
 */
export async function loadOwnSupportPurchase(
  uid: string,
  ref: SupportPurchaseRef
): Promise<{ purchase: SupportPurchase; role: SupportRequesterRole }> {
  const purchase = await loadSupportPurchase(ref);
  if (purchase.buyerUid === uid) return { purchase, role: 'buyer' };
  if (purchase.sellerUid === uid) return { purchase, role: 'seller' };
  throw purchaseNotFound();
}
