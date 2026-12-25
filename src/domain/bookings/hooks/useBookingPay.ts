import { useCallback, useState } from 'react';
import { usePromoCode } from '../../../shared/hooks/usePromoCode';
import { createPurchaseAttempt } from '../../../shared/utils/purchaseAttempt';
import { afterSheetsClose } from '../../../ui/components/sheet/useSheetHistory';
import type { LoginReason } from '../../../ui/hooks/useLoginToPay';
import { quoteBookingUseCase } from '../application/usecases/quoteBookingUseCase';
import type { BookingQuotePayload } from '../types/bookings';

/**
 * O fim de uma reserva, igual nos dois fluxos: conferir o cupom, abrir "Pagar" e recomeçar. `requireLogin`
 * vem quando ninguém entrou: o servidor só confere cupom de quem tem conta.
 */
export function useBookingPay(
  selection: Omit<BookingQuotePayload, 'promoCode'>,
  requireLogin?: (reason: LoginReason) => void
) {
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
    promo: requireLogin
      ? {
          ...promo,
          apply: async () => {
            requireLogin('promo');
            return false;
          },
        }
      : promo,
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
    /** O tempo de pagar acabou: volta aos dados com a mesma escolha, para guardar a vaga de novo (D56). */
    again: () => {
      setPaying(false);
      attempt.renew();
    },
    /**
     * Compra encerrada: fecha a página, espera ela e os passos saírem do histórico e limpa a escolha;
     * só então segue para onde a pessoa pediu (`next`).
     */
    restart: (clearChoice: () => Promise<void>, next: () => void) => {
      setPaying(false);
      attempt.renew();
      afterSheetsClose(() => {
        promo.remove();
        void clearChoice().then(next);
      });
    },
  };
}
