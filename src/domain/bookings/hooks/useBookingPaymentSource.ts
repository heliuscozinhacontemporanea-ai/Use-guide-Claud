import { useMemo } from 'react';
import type { PurchasePaymentSource } from '../../../ui/components/purchases/PurchaseOutcomeView';
import { expireBookingUseCase } from '../application/usecases/expireBookingUseCase';
import { getBookingPaymentStatusUseCase } from '../application/usecases/getBookingPaymentStatusUseCase';
import { resumeBookingPaymentUseCase } from '../application/usecases/resumeBookingPaymentUseCase';

/** Consulta e retomada do pagamento de uma reserva; quem confirma é o webhook (AGENTS.md §8.4). */
export function useBookingPaymentSource(bookingId: string): PurchasePaymentSource {
  return useMemo(
    () => ({
      load: () => getBookingPaymentStatusUseCase(bookingId),
      resume: async () => {
        const { clientSecret, checkout } = await resumeBookingPaymentUseCase(bookingId);
        return { clientSecret, checkout };
      },
      expire: () => expireBookingUseCase(bookingId),
    }),
    [bookingId]
  );
}
