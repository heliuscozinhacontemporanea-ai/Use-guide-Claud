import { jsonBody, staffApiRequest } from '../../../shared/infrastructure/firebase/staffApiFetch';
import type { StaffConsoleApiPort } from '../ports/staffConsoleApiPort';
import type {
  ConsoleMe,
  OnboardingStep,
  StaffMemberView,
  StaffRoleView,
} from '../types/staffConsole';

export class HttpStaffConsoleApi implements StaffConsoleApiPort {
  getMe(): Promise<ConsoleMe> {
    return staffApiRequest('/me');
  }

  acceptInvite(token: string, displayName: string): Promise<{ signInToken: string }> {
    return staffApiRequest('/invites/accept', jsonBody('POST', { token, displayName }));
  }

  completeOnboardingStep(step: OnboardingStep): Promise<StaffMemberView> {
    return staffApiRequest('/me/onboarding', jsonBody('POST', step));
  }

  declareAccounts(usernames: string[]): Promise<StaffMemberView> {
    return staffApiRequest('/me/declarations', jsonBody('POST', { usernames }));
  }

  revokeOwnSessions(): Promise<void> {
    return staffApiRequest('/me/sessions/revoke', { method: 'POST' });
  }

  listRoles(): Promise<StaffRoleView[]> {
    return staffApiRequest('/roles');
  }
}
