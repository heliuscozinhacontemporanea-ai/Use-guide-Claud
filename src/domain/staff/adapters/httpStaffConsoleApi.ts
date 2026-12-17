import { jsonBody, staffApiRequest } from '../../../shared/infrastructure/firebase/staffApiFetch';
import type { StaffConsoleApiPort } from '../ports/staffConsoleApiPort';
import type {
  ConsoleMe,
  GrantDecisionInput,
  GrantProposalInput,
  GrantRevocationReason,
  InviteRevocationReason,
  OffboardingReason,
  OnboardingStep,
  StaffDecision,
  StaffGrantFilter,
  StaffGrantView,
  StaffGroupInput,
  StaffGroupPatch,
  StaffGroupView,
  StaffHandoverDecision,
  StaffHandoverSubject,
  StaffHandoverView,
  StaffInviteInput,
  StaffInviteView,
  StaffIssuedInvite,
  StaffMemberStatus,
  StaffMemberView,
  StaffPage,
  StaffReviewView,
  StaffRoleView,
} from '../types/staffConsole';

type Params = Record<string, string | undefined>;

/** Ids vão na rota codificados: o servidor valida, mas `/` ou `?` num id mudariam o caminho. */
const at = (path: string, id: string, rest = '') => `${path}/${encodeURIComponent(id)}${rest}`;

function withQuery(path: string, params: Params): string {
  const query = new URLSearchParams();
  for (const [key, value] of Object.entries(params)) if (value) query.set(key, value);
  const text = query.toString();
  return text ? `${path}?${text}` : path;
}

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

  listMembers(query: {
    status: StaffMemberStatus;
    cursor?: string;
    limit?: number;
  }): Promise<StaffPage<StaffMemberView>> {
    const { limit, ...rest } = query;
    return staffApiRequest(
      withQuery('/members', { ...rest, limit: limit ? String(limit) : undefined })
    );
  }

  getMember(uid: string): Promise<StaffMemberView> {
    return staffApiRequest(at('/members', uid));
  }

  offboardMember(
    uid: string,
    decision: StaffHandoverDecision<OffboardingReason>
  ): Promise<StaffMemberView> {
    return staffApiRequest(at('/members', uid, '/offboard'), jsonBody('POST', decision));
  }

  listInvites(status: 'pending' | 'accepted' | 'revoked'): Promise<StaffInviteView[]> {
    return staffApiRequest(withQuery('/invites', { status }));
  }

  createInvite(input: StaffInviteInput): Promise<StaffIssuedInvite> {
    return staffApiRequest('/invites', jsonBody('POST', input));
  }

  revokeInvite(
    id: string,
    decision: StaffDecision<InviteRevocationReason>
  ): Promise<StaffInviteView> {
    return staffApiRequest(at('/invites', id, '/revoke'), jsonBody('POST', decision));
  }

  listGroups(): Promise<StaffGroupView[]> {
    return staffApiRequest('/groups');
  }

  getGroup(id: string): Promise<StaffGroupView> {
    return staffApiRequest(at('/groups', id));
  }

  createGroup(input: StaffGroupInput): Promise<StaffGroupView> {
    return staffApiRequest('/groups', jsonBody('POST', input));
  }

  updateGroup(id: string, patch: StaffGroupPatch): Promise<StaffGroupView> {
    return staffApiRequest(at('/groups', id), jsonBody('PATCH', patch));
  }

  getGroupOwners(subject: StaffHandoverSubject): Promise<StaffHandoverView> {
    return staffApiRequest(withQuery('/group-owners', subject));
  }

  listGrants(filter: StaffGrantFilter): Promise<StaffGrantView[]> {
    return staffApiRequest(withQuery('/grants', filter));
  }

  proposeGrant(input: GrantProposalInput): Promise<StaffGrantView> {
    return staffApiRequest('/grants', jsonBody('POST', input));
  }

  decideGrant(id: string, decision: GrantDecisionInput): Promise<StaffGrantView> {
    return staffApiRequest(at('/grants', id, '/decision'), jsonBody('POST', decision));
  }

  revokeGrant(
    id: string,
    decision: StaffHandoverDecision<GrantRevocationReason> & { inReview?: boolean }
  ): Promise<StaffGrantView> {
    return staffApiRequest(at('/grants', id, '/revoke'), jsonBody('POST', decision));
  }

  getReview(): Promise<StaffReviewView> {
    return staffApiRequest('/review');
  }

  keepGrant(grantId: string): Promise<StaffGrantView> {
    return staffApiRequest(at('/review', grantId, '/keep'), { method: 'POST' });
  }
}
