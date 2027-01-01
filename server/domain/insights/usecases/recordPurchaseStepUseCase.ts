import { insightsService } from '../factory';
import type { PurchaseStepInput } from '../types/interaction';

/** Soma a etapa da compra no dia do anúncio, uma vez por compra; não guarda quem comprou. */
export function recordPurchaseStepUseCase(input: PurchaseStepInput): Promise<boolean> {
  return insightsService.recordPurchaseStep(input);
}
