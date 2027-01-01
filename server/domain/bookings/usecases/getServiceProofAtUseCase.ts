import { getBookingCheckInService } from '../factory';

/** Quando o serviço ficou provado (D16, D20); `null` sem prova. */
export function getServiceProofAtUseCase(bookingId: string): Promise<string | null> {
  return getBookingCheckInService().serviceProofAt(bookingId);
}
