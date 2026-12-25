import {
  type Booking,
  getBookingUseCase,
  type TeamCancellationReason,
} from '../../../domain/bookings';
import type { CasePurchaseSubject, CasePurchaseType, CaseSubject } from '../../../domain/casework';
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
  type: CasePurchaseType;
  id: string;
}

interface PurchaseBase {
  subject: CasePurchaseSubject;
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

/** Ingressos do pedido ou pessoas da reserva. */
export function unitsOf(purchase: SupportPurchase): number {
  return purchase.type === 'ticket_order'
    ? purchase.order.ticketCount
    : purchase.booking.participantsCount;
}

/** `null`: não é compra (ex.: plano) ou não existe mais. */
export async function findSupportPurchase(
  type: string,
  id: string
): Promise<SupportPurchase | null> {
  if (type === 'ticket_order') return ticketPurchase(id);
  return type === 'booking' ? bookingPurchase(id) : null;
}

/** O caso de uma conta de recebimento não tem compra: responde como compra que não existe. */
export async function loadSupportPurchase(
  ref: Pick<CaseSubject, 'type' | 'id'>
): Promise<SupportPurchase> {
  const purchase = await findSupportPurchase(ref.type, ref.id);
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

/** Paga por inteiro, sem uso e sem reembolso anterior: a que a equipe pode cancelar de uma vez. */
export function isWholeAndUnused(purchase: SupportPurchase): boolean {
  if (purchase.type === 'ticket_order') {
    const used = purchase.tickets.some((ticket) => ticket.status === 'checked_in');
    return purchase.order.status === 'paid' && !used;
  }
  const { booking } = purchase;
  return booking.status === 'confirmed' && (booking.checkIns ?? []).length === 0;
}

/** Reserva que a equipe já cancelou por este motivo, numa tentativa que não terminou. */
export function wasCanceledFor(purchase: SupportPurchase, reason: TeamCancellationReason): boolean {
  if (purchase.type !== 'booking') return false;
  return purchase.booking.status === 'canceled' && purchase.booking.cancellation?.reason === reason;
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
