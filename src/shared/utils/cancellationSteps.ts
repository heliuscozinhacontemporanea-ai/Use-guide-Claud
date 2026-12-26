import { type BuyerRefund, calculateBuyerRefund } from './cancellationPolicy';

export interface CancellationStep {
  /** Até quando vale (ISO). */
  until: string;
  refundMinor: number;
  /** `all`: tudo que foi pago; `price`: o preço inteiro, sem as taxas; `part`: um percentual dele. */
  returns: 'all' | 'price' | 'part';
  percent: number;
}

/**
 * O que volta se a pessoa cancelar agora e o que passa a voltar em cada prazo seguinte, do primeiro ao
 * último. Vazio quando já não volta nada.
 */
export function cancellationStepsOf(
  purchase: Parameters<typeof calculateBuyerRefund>[0]
): CancellationStep[] {
  const paidMinor = purchase.paidMinor + purchase.feesMinor;
  const steps: CancellationStep[] = [];
  let now = purchase.now;
  for (;;) {
    const refund: BuyerRefund = calculateBuyerRefund({ ...purchase, now });
    const refundMinor = refund.refundMinor + refund.feesRefundMinor;
    if (!refund.until || refundMinor <= 0) return steps;
    const step: CancellationStep = {
      until: refund.until,
      refundMinor,
      returns:
        refundMinor === paidMinor
          ? 'all'
          : refund.refundMinor === purchase.paidMinor
            ? 'price'
            : 'part',
      percent: refund.percent,
    };
    // Dois motivos seguidos com o mesmo valor (arrependimento e depois a política) são um prazo só.
    if (steps.at(-1)?.refundMinor === refundMinor) steps.pop();
    steps.push(step);
    now = new Date(Date.parse(refund.until) + 1);
  }
}
