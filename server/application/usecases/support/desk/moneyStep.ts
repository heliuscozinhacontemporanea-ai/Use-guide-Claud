import type { AuditFlag } from '../../../../domain/audit';
import { hasOtherStaffInRoleUseCase, type StaffActor, StaffError } from '../../../../domain/staff';

/** Dinheiro pede a segunda etapa da última hora (AGENTS.md §7.10 A07). */
export function assertMoneyStepUp(actor: StaffActor): void {
  if (actor.secondFactorForMoney) return;
  throw new StaffError('STEP_UP_REQUIRED', 'Confirme a segunda etapa para decidir sobre dinheiro.');
}

/**
 * Segunda pessoa que falta (§7.11): enquanto só uma tem o papel que aprova, ela mesma confirma, com nova
 * segunda etapa e marca na Auditoria. `otherwise` diz o que falta quando existe outra pessoa.
 */
export async function assertCanDecideAlone(
  actor: StaffActor,
  otherwise: () => Error
): Promise<AuditFlag> {
  if (await hasOtherStaffInRoleUseCase('financeApprover', [actor.member.uid])) throw otherwise();
  if (!actor.recentSecondFactor) {
    throw new StaffError(
      'STEP_UP_REQUIRED',
      'Confirme a segunda etapa para aprovar sem outra pessoa.'
    );
  }
  return 'noSecondPerson';
}
