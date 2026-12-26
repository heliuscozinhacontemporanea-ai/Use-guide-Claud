import type { ServiceFeeMode } from '../../../shared/kernel/platformFees';
import { ticketTypeService } from '../factory';

/** Recusa a troca de quem paga a taxa quando um lote pago custa menos que o mínimo (D57). */
export async function assertEventLotsAcceptFeeModeUseCase(
  eventListingId: string,
  mode: ServiceFeeMode
): Promise<void> {
  await ticketTypeService.assertEventLotsAccept(eventListingId, mode);
}
