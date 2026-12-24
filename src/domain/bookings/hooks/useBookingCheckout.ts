import { useCallback, useState } from 'react';
import { useTranslation } from 'react-i18next';
import { DEFAULT_LOCALE, normalizeLocale } from '../../../shared/i18n';
import { type PurchaseAttempt, releaseLeftBehind } from '../../../shared/utils/purchaseAttempt';
import { stableErrorCode } from '../../../shared/utils/stableErrorCode';
import { openEmailVerificationPromptUseCase } from '../../auth';
import { createBookingUseCase } from '../application/usecases/createBookingUseCase';
import { releaseBookingUseCase } from '../application/usecases/releaseBookingUseCase';
import type { CreateBookingPayload, CreateBookingResponse } from '../types/bookings';
import { getBookingErrorMessage } from '../utils/bookingErrorMessage';

export type BookingCheckoutStatus = 'idle' | 'starting' | 'ready' | 'failed';

/**
 * Cria a reserva; o pagamento dela fica com `BookingPaymentOutcome`. A chave da tentativa é de quem
 * monta os passos: voltar e seguir com a mesma escolha reabre a mesma reserva, sem criar outra.
 */
export function useBookingCheckout(attempt: PurchaseAttempt) {
  const { i18n } = useTranslation();
  const [status, setStatus] = useState<BookingCheckoutStatus>('idle');
  const [error, setError] = useState<{ code: string; text: string } | null>(null);
  const [checkout, setCheckout] = useState<CreateBookingResponse | null>(null);

  const start = useCallback(
    async (payload: Omit<CreateBookingPayload, 'idempotencyKey' | 'locale'>) => {
      setStatus('starting');
      setError(null);
      try {
        const idempotencyKey = attempt.keyFor(payload);
        await releaseLeftBehind(attempt, idempotencyKey, releaseBookingUseCase);
        const created = await createBookingUseCase({
          ...payload,
          idempotencyKey,
          locale: normalizeLocale(i18n.language) ?? DEFAULT_LOCALE,
        });
        attempt.opened(idempotencyKey, created.bookingId);
        setCheckout(created);
        setStatus('ready');
      } catch (err: unknown) {
        const code = stableErrorCode(err);
        if (code === 'EMAIL_NOT_VERIFIED') openEmailVerificationPromptUseCase();
        setError({ code, text: getBookingErrorMessage(err) });
        setStatus('failed');
      }
    },
    [attempt, i18n.language]
  );

  const reset = useCallback(() => {
    attempt.renew();
    setCheckout(null);
    setError(null);
    setStatus('idle');
  }, [attempt]);

  return { status, error, checkout, start, reset };
}
