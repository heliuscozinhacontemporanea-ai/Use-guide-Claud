import { type BuyerRefund, calculateBuyerRefund } from '../../../shared/utils/cancellationPolicy';
import {
  type CancellationStep,
  cancellationStepsOf,
} from '../../../shared/utils/cancellationSteps';
import type { Ticket, TicketOrder } from '../types/ticketing';

/** Transferência e devolução até o prazo que o servidor mandou (D54); o backend confere de novo. */
export function canTransferTicket(ticket: Ticket, order: TicketOrder | undefined, now: Date) {
  if (ticket.status !== 'issued') return false;
  // Cortesia é nominal (D27): não passa para outra pessoa.
  if (ticket.courtesyId) return false;
  const policy = order?.salesPolicySnapshot;
  if (policy && !policy.allowTicketTransfer) return false;
  return !!ticket.transferUntil && now.getTime() < Date.parse(ticket.transferUntil);
}

/** Os dados do pedido para a conta do reembolso; `null` quando não dá para cancelar. */
function refundInputOf(order: TicketOrder, now: Date) {
  if (order.status !== 'paid' || !order.eventSnapshot?.startsAt || !order.salesPolicySnapshot) {
    return null;
  }
  const feesMinor = order.serviceFeeMinor + order.paymentFeeMinor;
  return {
    family: 'event' as const,
    policy: order.salesPolicySnapshot.cancellationPolicy,
    purchasedAt: order.paidAt ?? order.createdAt,
    startsAt: order.eventSnapshot.startsAt,
    now,
    paidMinor: order.totalMinor - feesMinor,
    feesMinor,
    rescheduledAt: order.rescheduledAt,
  };
}

/**
 * Mesma conta do backend (arrependimento, reagendamento ou política do pedido), só para mostrar antes de
 * pedir. As taxas de serviço e de transação só voltam no arrependimento (D14) e no reagendamento (D16).
 */
export function previewOrderRefund(order: TicketOrder, now: Date): BuyerRefund | null {
  const input = refundInputOf(order, now);
  return input && calculateBuyerRefund(input);
}

/** O que volta em cada prazo, para a folha da compra (D57). */
export function orderCancellationSteps(order: TicketOrder, now: Date): CancellationStep[] {
  const input = refundInputOf(order, now);
  return input ? cancellationStepsOf(input) : [];
}

export function previewOrderRefundMinor(order: TicketOrder, now: Date): number {
  const refund = previewOrderRefund(order, now);
  return refund ? refund.refundMinor + refund.feesRefundMinor : 0;
}

export function canRequestRefund(order: TicketOrder, tickets: Ticket[], now: Date) {
  const orderTickets = tickets.filter((ticket) => ticket.orderId === order.id);
  if (orderTickets.some((ticket) => ticket.status === 'checked_in')) return false;
  return previewOrderRefundMinor(order, now) > 0;
}
