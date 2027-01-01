import { getCaseDisputeService } from '../factory';

/** Quando o parceiro contou o que aconteceu; `null` se ele não escreveu. */
export function getPartnerRepliedAtUseCase(caseId: string): Promise<string | null> {
  return getCaseDisputeService().partnerRepliedAt(caseId);
}
