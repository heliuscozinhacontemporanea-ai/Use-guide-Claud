import { type Booking, getBookingUseCase, type LocalizedText } from '../../../domain/bookings';
import type { PurchaseEmailData, PurchaseEmailEntry } from '../../../domain/notifications';
import {
  getPayoutEntryForReferenceUseCase,
  retrievePaymentIntentUseCase,
} from '../../../domain/payment';
import { getPromoCodeTextUseCase } from '../../../domain/promotions';
import {
  getTicketOrderUseCase,
  listOrderRefundsUseCase,
  type TicketOrder,
} from '../../../domain/ticketing';
import { RESCHEDULE_REFUND_DAYS } from '../../../shared/kernel/cancellationPolicy';
import type { Locale } from '../../../shared/kernel/locale';
import { describePurchaseSeller } from '../purchases/describePurchaseSeller';
import { toPurchasePaymentMethod } from '../purchases/paymentIntentFacts';
import { bookingCheckoutOf, ticketCheckoutOf } from '../purchases/purchaseCheckout';

const SYSTEM_ACTOR = { uid: 'system:emails', admin: true };
const DAY_MS = 24 * 60 * 60_000;

/** A compra como está agora e os dados do e-mail, que dependem do idioma de quem recebe. */
export interface PurchaseForEmail {
  buyerUid: string;
  locale: Locale;
  status: TicketOrder['status'] | Booking['status'];
  dataFor: (locale: Locale) => PurchaseEmailData;
}

/** Quem vendeu, pela conta que recebe o repasse: vale o CNPJ da venda, mesmo que o anúncio mude de dono. */
async function sellerOf(entry: PurchaseEmailEntry, fallbackName: string) {
  const payout = await getPayoutEntryForReferenceUseCase(entry.purchase.type, entry.purchase.id);
  return payout ? describePurchaseSeller(payout.accountKey, fallbackName) : null;
}

/** Só informativo: sem resposta do Stripe, o e-mail sai sem dizer o meio de pagamento. */
async function paymentMethodOf(paymentIntentId: string | undefined) {
  if (!paymentIntentId) return null;
  const live = await retrievePaymentIntentUseCase(paymentIntentId).catch(() => null);
  return toPurchasePaymentMethod(live?.paymentMethodType) ?? null;
}

const promoTextOf = (promoCodeId: string | undefined) =>
  promoCodeId ? getPromoCodeTextUseCase(promoCodeId).catch(() => null) : Promise.resolve(null);

/** Mudou a data: 7 dias para cancelar com tudo de volta, sem passar do início do serviço. */
function rescheduleRefundUntil(rescheduledAt: string | undefined, startsAt: string) {
  if (!rescheduledAt) return {};
  const until = Math.min(
    new Date(rescheduledAt).getTime() + RESCHEDULE_REFUND_DAYS * DAY_MS,
    new Date(startsAt).getTime()
  );
  return { rescheduleRefundUntil: new Date(until).toISOString() };
}

async function ticketRefundOf(entry: PurchaseEmailEntry) {
  if (!entry.refundId) return {};
  const refund = (await listOrderRefundsUseCase(entry.purchase.id)).find(
    ({ id }) => id === entry.refundId
  );
  if (!refund) return {};
  return {
    refund: {
      at: refund.createdAt,
      amountMinor: refund.amountMinor,
      partial: Boolean(refund.ticketId),
      dateCanceled: entry.dateCanceled === true,
    },
  };
}

async function loadTicketOrder(entry: PurchaseEmailEntry): Promise<PurchaseForEmail> {
  const { order, items } = await getTicketOrderUseCase(SYSTEM_ACTOR, entry.purchase.id);
  const [seller, promoCode, refund] = await Promise.all([
    order.totalMinor > 0 ? sellerOf(entry, order.eventSnapshot?.title ?? '') : null,
    promoTextOf(order.promoCodeId),
    ticketRefundOf(entry),
  ]);
  const paymentMethod =
    order.paymentMethod ??
    (order.totalMinor > 0 ? await paymentMethodOf(order.paymentIntentId) : null);
  const checkout = ticketCheckoutOf(order, items, seller);
  const { locationName, city } = order.eventSnapshot ?? {};
  const data: PurchaseEmailData = {
    ...checkout,
    code: order.code,
    type: 'ticket_order',
    place: [locationName, city].filter(Boolean).join(', ') || null,
    lines: [],
    promoCode,
    paymentMethod: paymentMethod ?? null,
    ...refund,
    ...rescheduleRefundUntil(order.rescheduledAt, checkout.startsAt),
  };
  return {
    buyerUid: order.buyerId,
    locale: order.locale,
    status: order.status,
    dataFor: () => data,
  };
}

const textIn = (text: LocalizedText | null, locale: Locale) =>
  text ? (text[locale] ?? text['pt-BR']) : null;

async function loadBooking(entry: PurchaseEmailEntry): Promise<PurchaseForEmail | null> {
  const booking = await getBookingUseCase(entry.purchase.id);
  if (!booking) return null;
  const [seller, promoCode, paidWith] = await Promise.all([
    sellerOf(entry, booking.offerSnapshot.businessName ?? booking.offerSnapshot.title),
    promoTextOf(booking.promoCodeId),
    booking.paymentMethod ?? paymentMethodOf(booking.paymentIntentId),
  ]);
  const checkout = bookingCheckoutOf(booking, seller);
  const { meetingPoint, city } = booking.offerSnapshot;
  const { cancellation } = booking;
  const dataFor = (locale: Locale): PurchaseEmailData => ({
    ...checkout,
    code: booking.code,
    type: 'booking',
    place: meetingPoint ?? city ?? null,
    lines: checkout.lines.map(({ label, quantity, unitAmountMinor }) => ({
      label: textIn(label, locale),
      quantity,
      amountMinor: quantity * unitAmountMinor,
    })),
    promoCode,
    paymentMethod: paidWith,
    ...(cancellation
      ? {
          refund: {
            at: cancellation.at,
            amountMinor: cancellation.refundAmountMinor,
            partial: false,
            dateCanceled: entry.dateCanceled === true,
          },
        }
      : {}),
    ...rescheduleRefundUntil(booking.rescheduledAt, checkout.startsAt),
  });
  return { buyerUid: booking.buyerId, locale: booking.locale, status: booking.status, dataFor };
}

export function loadPurchaseForEmail(entry: PurchaseEmailEntry): Promise<PurchaseForEmail | null> {
  return entry.purchase.type === 'booking' ? loadBooking(entry) : loadTicketOrder(entry);
}
