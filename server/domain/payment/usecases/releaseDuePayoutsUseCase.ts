import { payoutService, saleClaimService } from '../factory';
import type { ReleaseSummary } from '../services/payoutService';

/**
 * Job de hora em hora (D14): encerra as reclamações sem decisão em 5 dias, transfere os repasses vencidos e
 * completa o dia do dinheiro das vendas que o Stripe fechou depois da confirmação (D56).
 */
export async function releaseDuePayoutsUseCase(
  limit = 200
): Promise<ReleaseSummary & { expiredClaims: number; settled: number }> {
  const expiredClaims = await saleClaimService.expireDue();
  const released = await payoutService.releaseDue(limit);
  return { ...released, expiredClaims, settled: await payoutService.fillSettlements() };
}
