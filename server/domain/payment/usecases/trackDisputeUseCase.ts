import { disputeService } from '../factory';
import type { DisputedSale } from '../services/disputeService';

/** Registra a contestação da venda como ela está no Stripe agora; repetir só atualiza. */
export function trackDisputeUseCase(disputeId: string, sale: DisputedSale) {
  return disputeService.track(disputeId, sale);
}
