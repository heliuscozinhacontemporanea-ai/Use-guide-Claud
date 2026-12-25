import type { SupportCase } from '../../../../../domain/casework';
import type { StaffActor } from '../../../../../domain/staff';
import type { SupportPurchase } from '../../supportPurchase';
import { coverLimitOf } from '../caseAccess';
import { type CancelBlock, outsideRefundLimitsOf } from './outsideRefundRules';

/** O que a tela mostra e libera no caso de um reembolso feito fora do app (D56). */
export interface OutsideRefundDeskView {
  refundedMinor: number;
  paidMinor: number;
  cancelBlock: CancelBlock;
  /** Quem lê é do Financeiro. */
  canDecide: boolean;
  /**
   * Por que a compra não pode ser mantida; `null`: pode. `transfer`: o que sobrou da cobrança não paga a parte
   * do parceiro. `limit`: o valor devolvido passa da alçada de quem lê e é com o Aprovador.
   */
  keepBlock: 'transfer' | 'limit' | null;
}

export async function toOutsideRefundDeskView(
  actor: StaffActor,
  { topic, cause }: SupportCase,
  purchase: SupportPurchase | null
): Promise<OutsideRefundDeskView | null> {
  if (topic !== 'refund_outside_app' || !purchase) return null;
  const refundedMinor = Number(cause?.facts.amountMinor ?? 0);
  const paidMinor = Number(cause?.facts.paidMinor ?? purchase.totalMinor);
  const limit = coverLimitOf(actor);
  const { cancelBlock, partnerPayable } = await outsideRefundLimitsOf(purchase, {
    refundedMinor,
    paidMinor,
  });
  const aboveLimit = typeof limit === 'number' && refundedMinor > limit;
  return {
    refundedMinor,
    paidMinor,
    cancelBlock,
    canDecide: limit !== undefined,
    keepBlock: partnerPayable ? (aboveLimit ? 'limit' : null) : 'transfer',
  };
}
