import type { Booking, LocalizedText } from '../../../domain/bookings';
import type { TicketOrder, TicketOrderItem } from '../../../domain/ticketing';
import {
  type CancellationPolicyFamily,
  type CancellationTerms,
  cancellationTermsOf,
} from '../../../shared/kernel/cancellationPolicy';
import type { PurchaseSeller } from './describePurchaseSeller';

/** O que se conta na compra: ingressos, pessoas, grupos ou veículos. */
export type PurchaseUnit = 'ticket' | 'person' | 'group' | 'vehicle';

export interface PurchaseCheckoutLine {
  /** Nome da opção escolhida; sem ele, a tela diz só a quantidade ("2 ingressos"). */
  label: LocalizedText | null;
  quantity: number;
  unitAmountMinor: number;
}

/** Resumo da tela de pagar (D56): o que é, quando, quanto custa, até quando cancela e quem vende. */
export interface PurchaseCheckout {
  title: string;
  startsAt: string;
  endsAt: string | null;
  timeZone: string | null;
  city: string | null;
  unit: PurchaseUnit;
  quantity: number;
  /** Só na reserva; o ingresso mostra um valor só, já com o cupom. */
  lines: PurchaseCheckoutLine[];
  subtotalMinor: number;
  discountMinor: number;
  serviceFeeMinor: number;
  totalMinor: number;
  cancellation: CancellationTerms;
  seller: PurchaseSeller | null;
}

export function ticketCheckoutOf(
  order: TicketOrder,
  items: TicketOrderItem[],
  seller: PurchaseSeller | null
): PurchaseCheckout {
  const event = order.eventSnapshot;
  return {
    title: event?.title ?? '',
    startsAt: event?.startsAt ?? order.createdAt,
    endsAt: event?.endsAt ?? null,
    timeZone: event?.timeZone ?? null,
    city: event?.city ?? null,
    unit: 'ticket',
    quantity: items.reduce((sum, item) => sum + item.quantity, 0),
    lines: [],
    subtotalMinor: order.subtotalMinor,
    discountMinor: order.discountMinor,
    serviceFeeMinor: order.serviceFeeMinor,
    totalMinor: order.totalMinor,
    cancellation: cancellationTermsOf({
      family: 'event',
      policy: order.salesPolicySnapshot.cancellationPolicy,
      purchasedAt: order.createdAt,
      startsAt: event?.startsAt ?? order.createdAt,
    }),
    seller,
  };
}

function bookingUnit(booking: Booking): PurchaseUnit {
  if (booking.fleet) return 'vehicle';
  return booking.offerSnapshot.sellingUnit === 'group' ? 'group' : 'person';
}

const familyOf = (booking: Booking): CancellationPolicyFamily =>
  booking.kind === 'transfer' ? 'transfer' : 'booking';

export function bookingCheckoutOf(
  booking: Booking,
  seller: PurchaseSeller | null
): PurchaseCheckout {
  const { startsAt, durationMinutes, timeZone, city, title, cancellationPolicy } =
    booking.offerSnapshot;
  return {
    title,
    startsAt,
    endsAt: durationMinutes
      ? new Date(new Date(startsAt).getTime() + durationMinutes * 60_000).toISOString()
      : null,
    timeZone: timeZone ?? null,
    city: city ?? null,
    unit: bookingUnit(booking),
    quantity: booking.participantsCount,
    lines: booking.lines.map((line) => ({
      label: line.label ?? null,
      quantity: line.quantity,
      unitAmountMinor: line.unitAmountMinor,
    })),
    subtotalMinor: booking.subtotalMinor,
    discountMinor: booking.discountMinor ?? 0,
    serviceFeeMinor: 0,
    totalMinor: booking.totalMinor,
    cancellation: cancellationTermsOf({
      family: familyOf(booking),
      policy: cancellationPolicy,
      purchasedAt: booking.createdAt,
      startsAt,
    }),
    seller,
  };
}
