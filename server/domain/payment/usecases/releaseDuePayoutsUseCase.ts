import { payoutReleaseService, payoutService, saleClaimService } from '../factory';
import type { ReleaseSummary } from '../services/payoutReleaseService';

/**
 * Job de hora em hora (D14): encerra as reclamações sem decisão em 5 dias, transfere os repasses vencidos e
 * completa o dia do dinheiro das vendas que o Stripe fechou depois da confirmação (D56).
 */
export async function releaseDuePayoutsUseCase(): Promise<
  ReleaseSummary & { expiredClaims: number; settled: number }
> {
  const expiredClaims = await saleClaimService.expireDue();
  const released = await payoutReleaseService.releaseDue();
  return { ...released, expiredClaims, settled: await payoutService.fillSettlements() };
}
