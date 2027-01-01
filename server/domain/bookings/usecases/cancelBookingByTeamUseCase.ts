import { getBookingService } from '../factory';
import type { TeamCancellationReason } from '../services/bookingService';
import type { Booking } from '../types/bookingTypes';

/** Só a aplicação do atendimento chama, depois da permissão, da alçada e do motivo (D54, D56). */
export function cancelBookingByTeamUseCase(
  bookingId: string,
  actorUid: string,
  reason: TeamCancellationReason
): Promise<Booking> {
  return getBookingService().cancelBookingByTeam(bookingId, actorUid, reason);
}
