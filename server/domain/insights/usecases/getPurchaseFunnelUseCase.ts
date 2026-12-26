import { insightsService } from '../factory';
import type { PurchaseFunnel } from '../types/interaction';

/** Quantas compras chegaram a cada etapa nos últimos `days` dias (D57); a permissão é de quem chama. */
export function getPurchaseFunnelUseCase(days: number): Promise<PurchaseFunnel> {
  return insightsService.getPurchaseFunnel(days);
}
