import { useCallback, useRef, useState } from 'react';
import { useTranslation } from 'react-i18next';
import { DEFAULT_LOCALE, normalizeLocale } from '../../../shared/i18n';
import { openEmailVerificationPromptUseCase } from '../../auth';
import { createBookingUseCase } from '../application/usecases/createBookingUseCase';
import type { CreateBookingPayload, CreateBookingResponse } from '../types/bookings';
import { getBookingErrorMessage } from '../utils/bookingErrorMessage';

export type BookingCheckoutStatus = 'idle' | 'starting' | 'ready' | 'failed';

/** Cria a reserva; o pagamento dela fica com `BookingPaymentOutcome`. */
export function useBookingCheckout() {
  const { i18n } = useTranslation();
  const [status, setStatus] = useState<BookingCheckoutStatus>('idle');
  const [error, setError] = useState<string | null>(null);
  const [checkout, setCheckout] = useState<CreateBookingResponse | null>(null);
  // Uma chave por tentativa: reenviar o mesmo pedido não cria outra reserva.
  const idempotencyKeyRef = useRef<string>(crypto.randomUUID());

  const start = useCallback(
    async (payload: Omit<CreateBookingPayload, 'idempotencyKey' | 'locale'>) => {
      setStatus('starting');
      setError(null);
      try {
        setCheckout(
          await createBookingUseCase({
            ...payload,
            idempotencyKey: idempotencyKeyRef.current,
            locale: normalizeLocale(i18n.language) ?? DEFAULT_LOCALE,
          })
        );
        setStatus('ready');
      } catch (err: unknown) {
        if (err instanceof Error && err.message === 'EMAIL_NOT_VERIFIED') {
          openEmailVerificationPromptUseCase();
        }
        setError(getBookingErrorMessage(err));
        setStatus('failed');
      }
    },
    [i18n.language]
  );

  const reset = useCallback(() => {
    idempotencyKeyRef.current = crypto.randomUUID();
    setCheckout(null);
    setError(null);
    setStatus('idle');
  }, []);

  return { status, error, checkout, start, reset };
}
