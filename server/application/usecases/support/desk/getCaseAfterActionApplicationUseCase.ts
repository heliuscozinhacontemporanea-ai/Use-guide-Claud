import { CaseworkError, getDeskCaseUseCase, type SupportCase } from '../../../../domain/casework';
import type { StaffActor } from '../../../../domain/staff';
import { caseAgentOf } from './caseAccess';
import { type CaseDeskView, toCaseDeskView } from './caseDeskView';

/**
 * O atendimento como ficou depois de uma ação, para a mesma tela. Não é outra leitura na Auditoria: a ação já
 * ficou registrada. `null` quando o caso foi para uma fila que a pessoa não vê.
 */
export async function getCaseAfterActionApplicationUseCase(
  actor: StaffActor,
  supportCase: SupportCase
): Promise<CaseDeskView | null> {
  try {
    return await toCaseDeskView(
      actor,
      await getDeskCaseUseCase(caseAgentOf(actor), supportCase.id)
    );
  } catch (error) {
    if (error instanceof CaseworkError && error.code === 'CASE_FORBIDDEN') return null;
    throw error;
  }
}
