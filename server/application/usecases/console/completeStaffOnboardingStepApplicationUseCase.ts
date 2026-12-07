import {
  completeStaffOnboardingStepUseCase,
  type StaffActor,
  type StaffMember,
  type StaffOnboardingStep,
} from '../../../domain/staff';
import { recordConsoleAudit } from './consoleAudit';

/** Termo aceito e treinamentos feitos ficam na Auditoria, com a versão no código da ação. */
export async function completeStaffOnboardingStepApplicationUseCase(
  actor: StaffActor,
  input: StaffOnboardingStep
): Promise<StaffMember> {
  const member = await completeStaffOnboardingStepUseCase(actor, input);
  await recordConsoleAudit({
    actor: member,
    action: `staff.onboarding.${input.step}.v${input.version}`,
    target: {
      type: 'staffMember',
      id: input.step === 'roleTraining' ? `${member.uid}:${input.roleId}` : member.uid,
    },
  });
  if (actor.member.status === 'onboarding' && member.status === 'active') {
    await recordConsoleAudit({
      actor: member,
      action: 'staff.member.activate',
      target: { type: 'staffMember', id: member.uid },
    });
  }
  return member;
}
