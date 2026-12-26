import { getBookingUseCase, markBookingRefundedUseCase } from '../../../domain/bookings';
import {
  applyPayoutRefundUseCase,
  completeSaleClaimRefundUseCase,
  type RefundSource,
  updatePaymentTransactionStatusUseCase,
} from '../../../domain/payment';
import { finalizeTicketRefundStatusUseCase } from '../../../domain/ticketing';
import { applyTicketRefundToPayoutApplicationUseCase } from '../payouts/applyTicketRefundToPayoutApplicationUseCase';

/**
 * O dinheiro chegou ao comprador, pelo Stripe ou por Pix: a compra passa a reembolsada e o repasse desce.
 * `reference`: o reembolso no Stripe ou o código do Pix. Repetir não desconta duas vezes.
 */
export async function completeRefundApplicationUseCase(
  source: RefundSource,
  refund: { reference: string; amountMinor: number }
): Promise<void> {
  switch (source.kind) {
    case 'ticket':
      await applyTicketRefundToPayoutApplicationUseCase(
        await finalizeTicketRefundStatusUseCase(source.id, 'approved', refund.reference)
      );
      return;
    case 'booking':
      await discountBookingRefund(source.id, refund.amountMinor);
      // Contestada ou já reembolsada, a reserva segue como está.
      if ((await getBookingUseCase(source.id))?.status === 'canceled') {
        await markBookingRefundedUseCase(source.id);
      }
      return;
    case 'claim':
      await completeSaleClaimRefundUseCase(source.id, refund.reference);
      return;
    case 'late_payment':
      await updatePaymentTransactionStatusUseCase(source.id, 'refunded');
  }
}

/** A parte das taxas do comprador sai da plataforma; o resto, do valor do proprietário (D57). */
export async function discountBookingRefund(bookingId: string, amountMinor: number): Promise<void> {
  const cancellation = (await getBookingUseCase(bookingId))?.cancellation;
  await applyPayoutRefundUseCase({
    referenceType: 'booking',
    referenceId: bookingId,
    // Uma reserva tem um reembolso só; a nova tentativa e o Pix levam outro número.
    refundKey: `booking_${bookingId}`,
    amountMinor,
    buyerFeesMinor: Math.min(amountMinor, cancellation?.refundFeesMinor ?? 0),
  });
}
