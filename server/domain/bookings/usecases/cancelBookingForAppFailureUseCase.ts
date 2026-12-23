import { getBookingService } from '../factory';
import type { Booking } from '../types/bookingTypes';

/** Só a aplicação do atendimento chama, depois da permissão, da alçada e do motivo (D54). */
export function cancelBookingForAppFailureUseCase(
  bookingId: string,
  actorUid: string
): Promise<Booking> {
  return getBookingService().cancelBookingForAppFailure(bookingId, actorUid);
}
