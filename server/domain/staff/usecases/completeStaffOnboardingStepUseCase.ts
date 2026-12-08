import { getStaffMemberService } from '../factory';
import type { StaffOnboardingStep } from '../services/staffMemberService';
import type { StaffActor, StaffMember } from '../types/staffTypes';

/** Termo, LGPD ou treinamento do papel feitos na versão vigente (EN4). */
export function completeStaffOnboardingStepUseCase(
  actor: StaffActor,
  input: StaffOnboardingStep
): Promise<StaffMember> {
  return getStaffMemberService().completeStep(actor, input);
}
