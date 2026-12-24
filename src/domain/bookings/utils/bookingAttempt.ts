import { type AttemptKey, createAttemptKey } from '../../../shared/utils/attemptKey';

export interface BookingAttempt extends AttemptKey {
  /** Reserva aberta com outra escolha, que ainda segura uma vaga; `null` quando não há. */
  leftBehind: (key: string) => string | null;
  opened: (key: string, bookingId: string) => void;
  released: () => void;
}

/** Tentativa de reserva que lembra da vaga guardada, para soltá-la quando a escolha muda (B137). */
export function createBookingAttempt(newKey?: () => string): BookingAttempt {
  const keys = createAttemptKey(newKey);
  let held: { key: string; bookingId: string } | null = null;
  return {
    keyFor: keys.keyFor,
    renew() {
      keys.renew();
      held = null;
    },
    leftBehind: (key) => (held && held.key !== key ? held.bookingId : null),
    opened(key, bookingId) {
      held = { key, bookingId };
    },
    released() {
      held = null;
    },
  };
}
