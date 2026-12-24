import { useCallback, useState } from 'react';
import { usePromoCode } from '../../../shared/hooks/usePromoCode';
import { createPurchaseAttempt } from '../../../shared/utils/purchaseAttempt';
import { afterSheetsClose } from '../../../ui/components/sheet/useSheetHistory';
import { quoteBookingUseCase } from '../application/usecases/quoteBookingUseCase';
import type { BookingQuotePayload } from '../types/bookings';

/** O fim de uma reserva, igual nos dois fluxos: conferir o cupom, abrir "Pagar" e recomeçar. */
export function useBookingPay(selection: Omit<BookingQuotePayload, 'promoCode'>) {
  const [attempt] = useState(() => createPurchaseAttempt());
  const [paying, setPaying] = useState(false);
  const [checking, setChecking] = useState(false);
  const promo = usePromoCode({
    choice: JSON.stringify(selection),
    quote: (promoCode) => quoteBookingUseCase({ ...selection, promoCode }),
  });

  const { refuse } = promo;
  const onPromoRefused = useCallback(
    (code: string) => {
      setPaying(false);
      refuse(code);
    },
    [refuse]
  );

  return {
    attempt,
    promo,
    paying,
    checking,
    onPromoRefused,
    open: () => setPaying(true),
    close: () => setPaying(false),
    /** Segue só se o cupom digitado valer. */
    settleThen: async (next: () => void) => {
      setChecking(true);
      const settled = await promo.settle();
      setChecking(false);
      if (settled) next();
    },
    /** Compra encerrada: fecha a página, espera ela sair do histórico e limpa a escolha. */
    restart: (clearChoice: () => void) => {
      setPaying(false);
      attempt.renew();
      afterSheetsClose(() => {
        promo.remove();
        clearChoice();
      });
    },
  };
}
