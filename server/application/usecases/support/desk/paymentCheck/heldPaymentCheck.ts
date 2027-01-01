import {
  type CaseAgent,
  getHeldPaymentCheckCaseUseCase,
  type PaymentCheckTopic,
  type SupportCase,
} from '../../../../../domain/casework';
import { type StaffActor, StaffError } from '../../../../../domain/staff';
import { loadSupportPurchase, type SupportPurchase } from '../../supportPurchase';
import { caseAgentOf, coverLimitOf } from '../caseAccess';
import { assertMoneyStepUp } from '../moneyStep';

export interface HeldPaymentCheck {
  agent: CaseAgent;
  supportCase: SupportCase;
  paymentIntentId: string;
  purchase: SupportPurchase;
  /** Até quanto a pessoa decide que o Use Guide arca; `null` é sem teto. */
  coverLimitMinor: number | null;
}

/** Caso assumido por quem é do Financeiro, com a segunda etapa recente: vem antes de qualquer decisão (§7.3). */
export async function heldPaymentCheck(
  actor: StaffActor,
  caseId: string,
  topic: Exclude<PaymentCheckTopic, 'stripe_events' | 'stripe_fees' | 'payout_refused'>
): Promise<HeldPaymentCheck> {
  const coverLimitMinor = coverLimitOf(actor);
  if (coverLimitMinor === undefined) {
    throw new StaffError('FORBIDDEN', 'O seu papel não decide sobre este dinheiro.');
  }
  assertMoneyStepUp(actor);
  const agent = caseAgentOf(actor);
  const { supportCase, linkId } = await getHeldPaymentCheckCaseUseCase(agent, caseId, topic);
  return {
    agent,
    supportCase,
    paymentIntentId: linkId,
    purchase: await loadSupportPurchase(supportCase.subject),
    coverLimitMinor,
  };
}
