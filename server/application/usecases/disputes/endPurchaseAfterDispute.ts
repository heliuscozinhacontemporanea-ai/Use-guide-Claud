import { endDisputedBookingUseCase } from '../../../domain/bookings';
import type { PaymentDispute } from '../../../domain/payment';
import { endDisputedTicketOrderUseCase } from '../../../domain/ticketing';

/** Contestação perdida: a compra deixa de estar "em disputa", porque o banco já devolveu o dinheiro. */
export async function endPurchaseAfterDispute({
  referenceType,
  referenceId,
}: PaymentDispute): Promise<void> {
  if (referenceType === 'ticket_order') await endDisputedTicketOrderUseCase(referenceId);
  if (referenceType === 'booking') await endDisputedBookingUseCase(referenceId);
}
