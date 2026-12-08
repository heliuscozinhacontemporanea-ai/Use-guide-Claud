import { getStaffConsoleApi } from '../../factory';
import type { OnboardingStep, StaffMemberView } from '../../types/staffConsole';

/** EN4a, EN4b e o treinamento do papel: grava a versão lida e a hora. */
export function completeStaffOnboardingStepUseCase(step: OnboardingStep): Promise<StaffMemberView> {
  return getStaffConsoleApi().completeOnboardingStep(step);
}
