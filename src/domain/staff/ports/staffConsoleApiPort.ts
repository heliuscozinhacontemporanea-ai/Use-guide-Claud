import type {
  ConsoleMe,
  OnboardingStep,
  StaffMemberView,
  StaffRoleView,
} from '../types/staffConsole';

/** API do console (`/api/console`) para a própria pessoa e para a Equipe. */
export interface StaffConsoleApiPort {
  getMe(): Promise<ConsoleMe>;
  acceptInvite(token: string, displayName: string): Promise<{ signInToken: string }>;
  completeOnboardingStep(step: OnboardingStep): Promise<StaffMemberView>;
  declareAccounts(usernames: string[]): Promise<StaffMemberView>;
  revokeOwnSessions(): Promise<void>;
  listRoles(): Promise<StaffRoleView[]>;
}
