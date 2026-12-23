import { BookingDomainError, markBookingDisputedUseCase } from '../../../domain/bookings';
import {
  getPaymentReferenceUseCase,
  holdPayoutForDisputeUseCase,
  updatePaymentTransactionStatusUseCase,
} from '../../../domain/payment';
import { markTicketOrderDisputedUseCase } from '../../../domain/ticketing';

/** Contestação aberta: segura o repasse e trava o uso da compra (D14). Repetir não muda nada. */
export async function openDisputeApplicationUseCase(paymentIntentId: string): Promise<void> {
  // A situação vem primeiro: se a compra estiver sendo confirmada agora, quem confirma a lê no fim.
  await updatePaymentTransactionStatusUseCase(paymentIntentId, 'disputed');
  await holdPayoutForDisputeUseCase(paymentIntentId);
  // O objeto Dispute não traz a metadata do pagamento; a referência vem da transação gravada (B126).
  const reference = await getPaymentReferenceUseCase(paymentIntentId);
  if (reference?.referenceType === 'ticket_order') {
    await markTicketOrderDisputedUseCase(reference.referenceId);
  }
  if (reference?.referenceType === 'booking') {
    await markBookingDisputedUseCase(reference.referenceId).catch((error: unknown) => {
      if (!(error instanceof BookingDomainError)) throw error;
    });
  }
}

/**
 * O Stripe não garante a ordem dos avisos: a contestação pode chegar antes do pagamento, quando ainda não
 * há repasse a segurar nem compra paga a travar. Depois de confirmar a compra, ela é aplicada de novo.
 * Referência: https://docs.stripe.com/webhooks#event-ordering
 */
export async function reapplyOpenDisputeApplicationUseCase(paymentIntentId: string): Promise<void> {
  const reference = await getPaymentReferenceUseCase(paymentIntentId);
  if (reference?.status === 'disputed') await openDisputeApplicationUseCase(paymentIntentId);
}
