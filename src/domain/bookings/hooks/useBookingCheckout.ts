import { useCallback, useState } from 'react';
import { useTranslation } from 'react-i18next';
import { DEFAULT_LOCALE, normalizeLocale } from '../../../shared/i18n';
import { openEmailVerificationPromptUseCase } from '../../auth';
import { createBookingUseCase } from '../application/usecases/createBookingUseCase';
import { releaseBookingUseCase } from '../application/usecases/releaseBookingUseCase';
import type { CreateBookingPayload, CreateBookingResponse } from '../types/bookings';
import type { BookingAttempt } from '../utils/bookingAttempt';
import { getBookingErrorMessage } from '../utils/bookingErrorMessage';

export type BookingCheckoutStatus = 'idle' | 'starting' | 'ready' | 'failed';

/**
 * A escolha mudou: solta a vaga da reserva anterior antes de guardar a nova. Só interrompe quando a
 * anterior já está paga ou em análise; se a rede falhar, ela vence sozinha no prazo.
 */
async function releaseLeftBehind(attempt: BookingAttempt, key: string): Promise<void> {
  const bookingId = attempt.leftBehind(key);
  if (!bookingId) return;
  try {
    await releaseBookingUseCase(bookingId);
  } catch (err: unknown) {
    if (err instanceof Error && err.message === 'PAYMENT_ALREADY_STARTED') throw err;
  }
  attempt.released();
}

/**
 * Cria a reserva; o pagamento dela fica com `BookingPaymentOutcome`. A chave da tentativa é de quem
 * monta os passos: voltar e seguir com a mesma escolha reabre a mesma reserva, sem criar outra.
 */
export function useBookingCheckout(attempt: BookingAttempt) {
  const { i18n } = useTranslation();
  const [status, setStatus] = useState<BookingCheckoutStatus>('idle');
  const [error, setError] = useState<string | null>(null);
  const [checkout, setCheckout] = useState<CreateBookingResponse | null>(null);

  const start = useCallback(
    async (payload: Omit<CreateBookingPayload, 'idempotencyKey' | 'locale'>) => {
      setStatus('starting');
      setError(null);
      try {
        const idempotencyKey = attempt.keyFor(payload);
        await releaseLeftBehind(attempt, idempotencyKey);
        const created = await createBookingUseCase({
          ...payload,
          idempotencyKey,
          locale: normalizeLocale(i18n.language) ?? DEFAULT_LOCALE,
        });
        attempt.opened(idempotencyKey, created.bookingId);
        setCheckout(created);
        setStatus('ready');
      } catch (err: unknown) {
        if (err instanceof Error && err.message === 'EMAIL_NOT_VERIFIED') {
          openEmailVerificationPromptUseCase();
        }
        setError(getBookingErrorMessage(err));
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
